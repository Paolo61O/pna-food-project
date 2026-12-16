// Affiche les 3 premiers produits sur la page d'accueil.
(function () {
  var config = window.PNA_CONFIG;
  var grid = document.getElementById('teaser-grid');
  if (!config || !grid) return;

  var euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  config.produits.slice(0, 3).forEach(function (produit) {
    var card = document.createElement('a');
    card.className = 'teaser-card';
    card.href = 'commande.html';
    card.innerHTML =
      '<div class="teaser-emoji" aria-hidden="true">' + escapeHtml(produit.emoji) + '</div>' +
      '<h3>' + escapeHtml(produit.nom) + '</h3>' +
      '<p>' + escapeHtml(produit.description) + '</p>' +
      '<div class="teaser-foot">' +
        '<span class="product-price">' + euro.format(produit.prix) + '<small> / ' + escapeHtml(produit.unite) + '</small></span>' +
        '<span class="teaser-link">Commander →</span>' +
      '</div>';
    grid.appendChild(card);
  });
})();
