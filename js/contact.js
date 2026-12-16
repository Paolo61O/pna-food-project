// Page Contact : envoi du message par email vers la boîte de l'entreprise.
(function () {
  var config = window.PNA_CONFIG;
  var form = document.getElementById('contact-form');
  if (!config || !form) return;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setStatus(type, html) {
    var status = document.getElementById('contact-status');
    if (!status) return;
    status.className = 'form-status is-visible ' + (type === 'success' ? 'is-success' : 'is-error');
    status.innerHTML = html;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var status = document.getElementById('contact-status');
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
    var nom = String(data.get('nom') || '').trim();
    var email = String(data.get('email') || '').trim();
    var sujet = String(data.get('sujet') || '').trim();
    var message = String(data.get('message') || '').trim();

    var payload = {
      nom: nom,
      email: email,
      sujet: sujet,
      message: message,
      website: String(data.get('_honey') || ''),
    };

    submitBtn.disabled = true;
    var originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Envoi en cours…';

    fetch('/api/contact', {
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
          'Merci ' + escapeHtml(nom) + ', votre message a bien été envoyé. Nous vous répondons rapidement à l’adresse ' + escapeHtml(email) + '.'
        );
      })
      .catch(function (error) {
        var mailto =
          'mailto:' + config.email +
          '?subject=' + encodeURIComponent(sujet || 'Message depuis le site') +
          '&body=' + encodeURIComponent(message + '\n\n' + nom + '\n' + email);
        var reason = error && error.userMessage ? escapeHtml(error.userMessage) + ' ' : '';
        setStatus(
          'error',
          reason +
            'Le message n’a pas pu être envoyé. Vérifiez votre connexion et réessayez, ou ' +
            '<a href="' + escapeHtml(mailto) + '">écrivez-nous directement par email</a>.'
        );
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      });
  });
})();
