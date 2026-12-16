// Éléments dynamiques : galerie, avis clients et infos pratiques.
(function () {
  var config = window.PNA_CONFIG;
  if (!config) return;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- Galerie ----------
  var galerie = document.getElementById('galerie-grid');
  if (galerie && Array.isArray(config.galerie)) {
    config.galerie.forEach(function (item) {
      var fig = document.createElement('figure');
      fig.className = 'galerie-item';
      fig.innerHTML =
        '<img src="' + escapeHtml(item.src) + '" alt="' + escapeHtml(item.alt) + '" loading="lazy">';
      galerie.appendChild(fig);
    });
  }

  // ---------- Avis clients ----------
  var avisGrid = document.getElementById('avis-grid');
  if (avisGrid) {
    var avis = Array.isArray(config.avis) ? config.avis : [];
    if (avis.length > 0) {
      avis.forEach(function (a) {
        var note = Math.max(1, Math.min(5, Number(a.note) || 5));
        var card = document.createElement('article');
        card.className = 'avis-card';
        card.innerHTML =
          '<div class="avis-stars" aria-label="Note : ' + note + ' sur 5">' + '★'.repeat(note) + '</div>' +
          '<p>« ' + escapeHtml(a.texte) + ' »</p>' +
          '<footer><strong>' + escapeHtml(a.auteur) + '</strong>' +
          (a.contexte ? '<span>' + escapeHtml(a.contexte) + '</span>' : '') +
          '</footer>';
        avisGrid.appendChild(card);
      });
    } else {
      avisGrid.innerHTML =
        '<div class="avis-cta">' +
          '<span class="avis-cta-ic" aria-hidden="true">⭐</span>' +
          '<h3>Partagez votre expérience</h3>' +
          '<p>Vous avez goûté nos plats ? Laissez un avis sur Google ou envoyez-nous un message : vos retours nous aident à progresser.</p>' +
          '<div class="avis-cta-actions">' +
            '<a class="btn btn-primary btn-small" href="#" data-google-link target="_blank" rel="noopener">Laisser un avis sur Google</a>' +
            '<a class="btn btn-outline btn-small" href="#" data-insta-link>Nous écrire sur Instagram</a>' +
          '</div>' +
        '</div>';

      avisGrid.querySelectorAll('a[data-google-link]').forEach(function (link) {
        if (config.google) link.href = config.google;
      });
      avisGrid.querySelectorAll('a[data-insta-link]').forEach(function (link) {
        link.href = 'https://www.instagram.com/' + config.instagram + '/';
        link.target = '_blank';
        link.rel = 'noopener';
      });
    }
  }

  // ---------- Infos pratiques ----------
  var infosList = document.getElementById('infos-list');
  if (infosList) {
    var infos = config.infos || {};
    var items = [
      { ic: '📍', label: 'Lieu', value: infos.lieu || 'Au sein de notre IUT' },
      { ic: '🏫', label: 'Adresse', value: infos.adresse },
      { ic: '🕒', label: 'Horaires', value: infos.horaires },
      { ic: '📞', label: 'Téléphone', value: infos.telephone, tel: true },
      { ic: '🛵', label: 'Zone de livraison', value: infos.zoneLivraison },
    ];

    infosList.innerHTML = items
      .map(function (item) {
        var value;
        if (item.value) {
          value = escapeHtml(item.value);
          if (item.tel) {
            var digits = String(item.value).replace(/[^0-9+]/g, '');
            value = '<a href="tel:' + escapeHtml(digits) + '">' + value + '</a>';
          }
        } else {
          value = '<span class="infos-todo">À confirmer</span>';
        }
        return (
          '<li class="infos-item">' +
            '<span class="infos-ic" aria-hidden="true">' + item.ic + '</span>' +
            '<div>' +
              '<span class="infos-label">' + item.label + '</span>' +
              '<div class="infos-value">' + value + '</div>' +
            '</div>' +
          '</li>'
        );
      })
      .join('');
  }

  var mapEl = document.getElementById('infos-map');
  if (mapEl) {
    var query = (config.infos && config.infos.mapsQuery) || '';
    if (query) {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(query) + '&output=embed';
      iframe.loading = 'lazy';
      iframe.title = 'Carte Google Maps – ' + (config.nom || 'PNA Food Project');
      iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      iframe.setAttribute('allowfullscreen', '');
      mapEl.appendChild(iframe);
    } else {
      mapEl.innerHTML =
        '<div class="map-placeholder">' +
          '<span aria-hidden="true">🗺️</span>' +
          '<p>La carte Google Maps s’affichera ici dès que l’adresse exacte de l’IUT sera ajoutée.</p>' +
        '</div>';
    }
  }
})();
