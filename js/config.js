/*
 * Réglages du site PNA Food Project.
 * Modifiez ce fichier pour changer l'email, le téléphone, l'Instagram, les infos pratiques ou la liste des produits.
 * Les prix sont en euros.
 *
 * Pour activer l'envoi des formulaires vers l'email ci-dessous, ajoutez la clé
 * RESEND_API_KEY dans les secrets du projet (voir la configuration du serveur).
 */
window.PNA_CONFIG = {
  nom: 'PNA Food Project',
  slogan: 'Vos envies, livrées à toute heure !',
  email: 'pnafoodproject@gmail.com',
  telephone: '07 79 82 41 86',
  instagram: 'pna_foodproject',
  // Lien vers la fiche Google de l'entreprise (utilisé pour les avis).
  google: 'https://www.google.com/search?q=PnAFoodProject',

  // Informations pratiques affichées sur la page « Infos pratiques ».
  // Laissez une valeur vide pour afficher « À confirmer ».
  infos: {
    lieu: 'Mont-de-Marsan',
    adresse: '6 rue de l’Asile, 40000 Mont-de-Marsan',
    horaires: 'Ouvert 24 h/24, 7 jours sur 7',
    telephone: '07 79 82 41 86',
    zoneLivraison: 'Mont-de-Marsan, en livraison à domicile',
    mapsQuery: "6 Rue de l'Asile, 40000 Mont-de-Marsan",
  },

  // Avis clients affichés sur la page d'accueil (facultatif).
  // Exemple : { auteur: 'Léa', contexte: 'Cliente à Mont-de-Marsan', note: 5, texte: 'Livraison rapide et très sympa !' }
  avis: [],

  // Photos de la galerie (page d'accueil et page À propos).
  // Remplacez-les par vos propres photos.
  galerie: [
    { src: 'assets/galerie-1.png', alt: 'Boissons fraîches et glacées' },
    { src: 'assets/galerie-2.png', alt: 'Snacks à partager : chips, popcorn et friandises' },
    { src: 'assets/galerie-3.png', alt: 'Boissons et snacks pour une soirée' },
    { src: 'assets/hero.png', alt: 'Boissons fraîches et snacks disposés sur une table' },
  ],

  // Liste des produits affichés sur la page Commander.
  // Les produits et les prix ci-dessous sont des exemples : remplacez-les par votre vraie liste.
  produits: [
    {
      id: 'pack-boissons',
      nom: 'Pack Boissons Fraîches',
      prix: 9.9,
      unite: 'le pack',
      emoji: '🥤',
      description: 'Six boissons fraîches au choix, livrées bien fraîches chez vous.',
    },
    {
      id: 'panier-apero',
      nom: 'Panier Apéro',
      prix: 14.9,
      unite: 'le panier',
      emoji: '🥨',
      description: 'Chips, biscuits apéritifs, sauces et boissons pour un apéro improvisé.',
    },
    {
      id: 'pack-snacks',
      nom: 'Pack Snacks & Confiseries',
      prix: 7.9,
      unite: 'le pack',
      emoji: '🍫',
      description: 'Un assortiment de snacks sucrés et salés pour vos envies de dernière minute.',
    },
    {
      id: 'pack-soiree',
      nom: 'Pack Soirée',
      prix: 19.9,
      unite: 'le pack',
      emoji: '🎉',
      description: 'Boissons, snacks et produits pour vos soirées entre amis.',
    },
    {
      id: 'pack-depannage',
      nom: 'Pack Dépannage',
      prix: 6.9,
      unite: 'le pack',
      emoji: '🛒',
      description: 'Les produits essentiels quand les commerces sont fermés.',
    },
    {
      id: 'boisson-unite',
      nom: 'Boisson fraîche à l’unité',
      prix: 2.5,
      unite: 'l’unité',
      emoji: '🧊',
      description: 'Canette ou bouteille fraîche au choix.',
    },
  ],
};
