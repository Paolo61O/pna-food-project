// Comportements communs à toutes les pages : année, menu mobile et liens de contact.
(function () {
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var config = window.PNA_CONFIG;
  if (config) {
    document.querySelectorAll('a[data-email-link]').forEach(function (link) {
      link.href = 'mailto:' + config.email;
    });

    document.querySelectorAll('[data-email-text]').forEach(function (el) {
      el.textContent = config.email;
    });

    if (config.telephone) {
      document.querySelectorAll('a[data-phone-link]').forEach(function (link) {
        link.href = 'tel:' + String(config.telephone).replace(/[^0-9+]/g, '');
      });
      document.querySelectorAll('[data-phone-text]').forEach(function (el) {
        el.textContent = config.telephone;
      });
    }

    document.querySelectorAll('a[data-insta-link]').forEach(function (link) {
      link.href = 'https://www.instagram.com/' + config.instagram + '/';
      link.target = '_blank';
      link.rel = 'noopener';
    });

    document.querySelectorAll('[data-insta-handle]').forEach(function (el) {
      el.textContent = '@' + config.instagram;
    });

    document.querySelectorAll('[data-site-name]').forEach(function (el) {
      el.textContent = config.nom;
    });

    document.querySelectorAll('a[data-google-link]').forEach(function (link) {
      if (config.google) {
        link.href = config.google;
        link.target = '_blank';
        link.rel = 'noopener';
      }
    });
  }

  // ---------- Newsletter (présente dans le pied de page) ----------
  var newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var status = document.getElementById('newsletter-status');
      var emailInput = newsletterForm.querySelector('input[name="email"]');
      var honey = newsletterForm.querySelector('input[name="_honey"]');
      if (status) {
        status.className = 'form-status';
        status.textContent = '';
      }
      if (!emailInput || !emailInput.value.trim() || !emailInput.checkValidity()) {
        if (emailInput) emailInput.reportValidity();
        return;
      }

      var button = newsletterForm.querySelector('button[type="submit"]');
      var originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Inscription…';

      fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          website: honey ? String(honey.value || '') : '',
        }),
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
          newsletterForm.reset();
          if (status) {
            status.className = 'form-status is-visible is-success';
            status.textContent = 'Merci ! Votre inscription à la newsletter est bien enregistrée.';
          }
        })
        .catch(function (error) {
          if (status) {
            status.className = 'form-status is-visible is-error';
            status.textContent =
              (error && error.userMessage ? error.userMessage + ' ' : '') +
              'Inscription impossible pour le moment. Réessayez plus tard ou écrivez-nous à ' +
              (config ? config.email : 'notre email') + '.';
          }
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = originalLabel;
        });
    });
  }

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  });

  nav.addEventListener('click', function (event) {
    if (event.target.tagName === 'A' && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Ouvrir le menu');
    }
  });
})();
