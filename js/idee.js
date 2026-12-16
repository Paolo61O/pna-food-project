// Page Service IUT : envoi des idées de produits par email.
(function () {
  var config = window.PNA_CONFIG;
  var form = document.getElementById('idee-form');
  if (!config || !form) return;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setStatus(type, html) {
    var status = document.getElementById('idee-status');
    if (!status) return;
    status.className = 'form-status is-visible ' + (type === 'success' ? 'is-success' : 'is-error');
    status.innerHTML = html;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var status = document.getElementById('idee-status');
    if (status) {
      status.className = 'form-status';
      status.innerHTML = '';
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"]');
    var data = new FormData(form);
    var prenom = String(data.get('prenom') || '').trim();
    var email = String(data.get('email') || '').trim();
    var categorie = String(data.get('categorie') || '').trim();
    var idee = String(data.get('idee') || '').trim();

    var payload = {
      prenom: prenom,
      email: email,
      categorie: categorie,
      idee: idee,
      website: String(data.get('_honey') || ''),
    };

    submitBtn.disabled = true;
    var originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Envoi en cours…';

    fetch('/api/idee', {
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
        form.reset();
        setStatus(
          'success',
          'Merci ' + escapeHtml(prenom) + ' ! Votre idée a bien été envoyée. Nous la lisons avec attention.'
        );
      })
      .catch(function (error) {
        var mailto =
          'mailto:' + config.email +
          '?subject=' + encodeURIComponent('Idée de produit – Service IUT') +
          '&body=' + encodeURIComponent(idee + '\n\n' + prenom + '\n' + email + (categorie ? '\nCatégorie : ' + categorie : ''));
        var reason = error && error.userMessage ? escapeHtml(error.userMessage) + ' ' : '';
        setStatus(
          'error',
          reason +
            'L’idée n’a pas pu être envoyée. Vérifiez votre connexion et réessayez, ou ' +
            '<a href="' + escapeHtml(mailto) + '">envoyez-nous votre idée par email</a>.'
        );
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      });
  });
})();
