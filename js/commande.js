// Page Commander : sélection des produits, total et envoi de la commande par email.
(function () {
  var config = window.PNA_CONFIG;
  var grid = document.getElementById('product-grid');
  var form = document.getElementById('order-form');
  if (!config || !grid || !form) return;

  var euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  var cart = {};
  var productsById = {};

  config.produits.forEach(function (produit) {
    productsById[produit.id] = produit;
    cart[produit.id] = 0;
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatPrice(amount) {
    return euro.format(amount);
  }

  function renderProducts() {
    grid.innerHTML = '';
    config.produits.forEach(function (produit) {
      var card = document.createElement('article');
      card.className = 'product-card';
      card.dataset.card = produit.id;
      card.innerHTML =
        '<div class="product-emoji" aria-hidden="true">' + escapeHtml(produit.emoji) + '</div>' +
        '<div class="product-body">' +
          '<div class="product-head">' +
            '<h3>' + escapeHtml(produit.nom) + '</h3>' +
            '<span class="product-price">' + formatPrice(produit.prix) + '<small> / ' + escapeHtml(produit.unite) + '</small></span>' +
          '</div>' +
          '<p>' + escapeHtml(produit.description) + '</p>' +
          '<div class="qty-control">' +
            '<button type="button" class="qty-btn" data-action="minus" data-id="' + escapeHtml(produit.id) + '" aria-label="Retirer un ' + escapeHtml(produit.nom) + '">−</button>' +
            '<span class="qty-value" data-qty="' + escapeHtml(produit.id) + '" aria-live="polite">0</span>' +
            '<button type="button" class="qty-btn" data-action="plus" data-id="' + escapeHtml(produit.id) + '" aria-label="Ajouter un ' + escapeHtml(produit.nom) + '">+</button>' +
          '</div>' +
        '</div>';
      grid.appendChild(card);
    });
  }

  function getTotal() {
    var total = 0;
    Object.keys(cart).forEach(function (id) {
      if (cart[id] > 0) total += cart[id] * productsById[id].prix;
    });
    return total;
  }

  function updateSummary() {
    var list = document.getElementById('summary-items');
    var totalEl = document.getElementById('summary-total');
    if (!list || !totalEl) return;

    var lines = [];
    Object.keys(cart).forEach(function (id) {
      var produit = productsById[id];
      var card = grid.querySelector('[data-card="' + id + '"]');
      var qtyEl = grid.querySelector('[data-qty="' + id + '"]');
      if (cart[id] > 0) {
        lines.push(
          '<li><span>' + cart[id] + ' × ' + escapeHtml(produit.nom) + '</span><span>' + formatPrice(cart[id] * produit.prix) + '</span></li>'
        );
        if (card) card.classList.add('is-selected');
        if (qtyEl) qtyEl.textContent = String(cart[id]);
      } else {
        if (card) card.classList.remove('is-selected');
        if (qtyEl) qtyEl.textContent = '0';
      }
    });

    if (lines.length === 0) {
      list.innerHTML = '<li class="summary-empty">Aucun produit sélectionné pour le moment.</li>';
    } else {
      list.innerHTML = lines.join('');
    }
    totalEl.textContent = formatPrice(getTotal());
  }

  function setStatus(type, html) {
    var status = document.getElementById('order-status');
    if (!status) return;
    status.className = 'form-status is-visible ' + (type === 'success' ? 'is-success' : 'is-error');
    status.innerHTML = html;
  }

  function clearStatus() {
    var status = document.getElementById('order-status');
    if (!status) return;
    status.className = 'form-status';
    status.innerHTML = '';
  }

  grid.addEventListener('click', function (event) {
    var button = event.target.closest('.qty-btn');
    if (!button) return;
    var id = button.dataset.id;
    if (!(id in cart)) return;
    var delta = button.dataset.action === 'plus' ? 1 : -1;
    cart[id] = Math.max(0, Math.min(99, cart[id] + delta));
    updateSummary();
    clearStatus();
  });

  // Affiche le champ adresse seulement si la livraison est choisie.
  var modeInputs = form.querySelectorAll('input[name="mode"]');
  var adresseField = document.getElementById('adresse-field');
  var adresseInput = form.querySelector('#adresse');

  function syncMode() {
    var mode = form.querySelector('input[name="mode"]:checked');
    var isDelivery = mode && mode.value === 'livraison';
    if (adresseField) adresseField.hidden = !isDelivery;
    if (adresseInput) adresseInput.required = Boolean(isDelivery);
  }

  modeInputs.forEach(function (input) {
    input.addEventListener('change', syncMode);
  });
  syncMode();

  function buildOrderLines() {
    var lines = [];
    Object.keys(cart).forEach(function (id) {
      if (cart[id] > 0) {
        var produit = productsById[id];
        lines.push(cart[id] + ' × ' + produit.nom + ' — ' + formatPrice(cart[id] * produit.prix));
      }
    });
    return lines;
  }

  function validateOrder() {
    if (getTotal() <= 0) {
      setStatus('error', 'Choisissez au moins un produit avant d’envoyer votre commande.');
      var firstProduct = grid.querySelector('.product-card');
      if (firstProduct) firstProduct.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearStatus();
    if (!validateOrder()) return;

    var submitBtn = form.querySelector('button[type="submit"]');
    var data = new FormData(form);
    var modeValue = data.get('mode') === 'livraison' ? 'livraison' : 'retrait';
    var modeLabel = 'Livraison à domicile';
    var lignes = buildOrderLines();
    var total = getTotal();
    var nom = String(data.get('nom') || '').trim();
    var prenom = String(data.get('prenom') || '').trim();
    var telephone = String(data.get('telephone') || '').trim();
    var email = String(data.get('email') || '').trim();
    var adresse = String(data.get('adresse') || '').trim();
    var note = String(data.get('note') || '').trim();
    var nomComplet = (prenom + ' ' + nom).trim();

    var payload = {
      prenom: prenom,
      nom: nom,
      telephone: telephone,
      email: email,
      mode: modeValue,
      adresse: adresse,
      note: note,
      items: Object.keys(cart)
        .filter(function (id) {
          return cart[id] > 0;
        })
        .map(function (id) {
          return { id: id, quantite: cart[id] };
        }),
      website: String(data.get('_honey') || ''),
    };

    submitBtn.disabled = true;
    var originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Envoi en cours…';

    fetch('/api/commande', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return null;
          })
          .then(function (json) {
            return { ok: response.ok, data: json };
          });
      })
      .then(function (result) {
        if (!result.ok || !result.data || result.data.ok !== true) {
          var error = new Error('Envoi impossible');
          error.userMessage = result.data && result.data.message ? result.data.message : '';
          throw error;
        }
        showConfirmation({
          nom: nomComplet,
          mode: modeLabel,
          lignes: Array.isArray(result.data.lignes) ? result.data.lignes : lignes,
          total: typeof result.data.total === 'number' ? result.data.total : total,
        });
      })
      .catch(function (error) {
        var recap =
          'Bonjour, je souhaite passer commande :\n\n' +
          lignes.join('\n') +
          '\n\nTotal : ' + formatPrice(total) +
          '\nNom : ' + nomComplet +
          '\nTéléphone : ' + telephone +
          '\nEmail : ' + email +
          '\nMode : ' + modeLabel +
          (adresse ? '\nAdresse : ' + adresse : '') +
          (note ? '\nMessage : ' + note : '');
        var mailto =
          'mailto:' + config.email +
          '?subject=' + encodeURIComponent('Commande – ' + config.nom) +
          '&body=' + encodeURIComponent(recap);
        var reason = error && error.userMessage ? escapeHtml(error.userMessage) + ' ' : '';
        setStatus(
          'error',
          reason +
            'La commande n’a pas pu être envoyée. Vérifiez votre connexion et réessayez, ou ' +
            '<a href="' + escapeHtml(mailto) + '">envoyez-nous votre commande par email</a>.'
        );
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      });
  });

  function showConfirmation(order) {
    var panel = document.getElementById('order-success');
    var content = document.getElementById('order-success-details');
    var layout = document.getElementById('order-main');
    var summary = document.getElementById('order-aside');
    if (!panel || !content) return;

    content.innerHTML =
      '<p>Merci ' + escapeHtml(order.nom) + ' ! Votre demande de commande a bien été envoyée à ' + escapeHtml(config.nom) + '.</p>' +
      '<ul class="summary-items" style="text-align:left;max-width:420px;margin:0 auto 1rem;">' +
      order.lignes
        .map(function (ligne) {
          return '<li><span>' + escapeHtml(ligne) + '</span></li>';
        })
        .join('') +
      '<li style="border-top:1px dashed #d9cfbf;padding-top:.6rem;font-weight:700;"><span>Total à régler</span><span>' + formatPrice(order.total) + '</span></li>' +
      '</ul>' +
      '<p>Mode choisi : <strong>' + escapeHtml(order.mode) + '</strong>. Nous vous contactons rapidement par téléphone ou par email pour confirmer la livraison.</p>';

    if (layout) layout.hidden = true;
    if (summary) summary.hidden = true;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var restartBtn = document.getElementById('order-restart');
  if (restartBtn) {
    restartBtn.addEventListener('click', function () {
      var panel = document.getElementById('order-success');
      var layout = document.getElementById('order-main');
      var summary = document.getElementById('order-aside');
      Object.keys(cart).forEach(function (id) {
        cart[id] = 0;
      });
      form.reset();
      syncMode();
      updateSummary();
      clearStatus();
      if (panel) panel.hidden = true;
      if (layout) layout.hidden = false;
      if (summary) summary.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  renderProducts();
  updateSummary();
})();
