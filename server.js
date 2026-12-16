const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const SITE_NAME = 'PNA Food Project';
// Expéditeur utilisé par Resend tant qu'aucun nom de domaine n'est vérifié.
// Les emails arrivent quand même dans la boîte de l'entreprise.
const FROM_EMAIL = process.env.MAIL_FROM || 'PNA Food Project <onboarding@resend.dev>';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// ---------- Outils ----------

function loadConfig() {
  try {
    const source = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8');
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox, { timeout: 1000 });
    return sandbox.window.PNA_CONFIG || {};
  } catch (error) {
    console.error('Impossible de lire js/config.js :', error.message);
    return {};
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function clean(value, maxLength) {
  return String(value == null ? '' : value).replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function formatEuro(amount) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

function readJson(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > 64 * 1024) {
        reject(Object.assign(new Error('Requête trop volumineuse.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (error) {
        reject(Object.assign(new Error('Données invalides.'), { status: 400 }));
      }
    });
    req.on('error', function () {
      reject(Object.assign(new Error('Connexion interrompue.'), { status: 400 }));
    });
  });
}

// Limite simple : 20 envois par adresse IP toutes les 10 minutes.
const rateHits = new Map();
function isRateLimited(ip) {
  const windowMs = 10 * 60 * 1000;
  const maxHits = 20;
  const now = Date.now();
  const recent = (rateHits.get(ip) || []).filter(function (t) {
    return now - t < windowMs;
  });
  if (recent.length >= maxHits) {
    rateHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateHits.set(ip, recent);
  if (rateHits.size > 5000) rateHits.clear();
  return false;
}

// ---------- Email ----------

function emailLayout(title, intro, rows) {
  const rowsHtml = rows
    .map(function (row) {
      return (
        '<tr>' +
        '<td style="padding:9px 12px 9px 0;color:#5f6f66;width:180px;vertical-align:top;border-bottom:1px solid #f1e8d8;font-size:14px;">' +
        escapeHtml(row[0]) +
        '</td>' +
        '<td style="padding:9px 0;border-bottom:1px solid #f1e8d8;white-space:pre-line;line-height:1.55;font-size:15px;color:#22302a;">' +
        escapeHtml(row[1]) +
        '</td>' +
        '</tr>'
      );
    })
    .join('');

  return (
    '<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:24px;background:#f6f1e7;font-family:Arial,Helvetica,sans-serif;color:#22302a;">' +
    '<div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #eadfce;border-radius:14px;overflow:hidden;">' +
    '<div style="background:#14261c;padding:22px 28px;color:#ffffff;">' +
    '<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#f0b652;font-weight:bold;">' +
    escapeHtml(SITE_NAME) +
    '</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:6px;">' +
    escapeHtml(title) +
    '</div>' +
    '</div>' +
    '<div style="padding:24px 28px;">' +
    (intro ? '<p style="margin:0 0 18px;line-height:1.55;font-size:15px;">' + escapeHtml(intro) + '</p>' : '') +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">' +
    rowsHtml +
    '</table>' +
    '</div>' +
    '<div style="background:#fbf6ee;padding:14px 28px;font-size:12px;color:#5f6f66;">Email envoyé automatiquement depuis le site ' +
    escapeHtml(SITE_NAME) +
    '. Vous pouvez répondre directement à ce message pour recontacter le client.</div>' +
    '</div></body></html>'
  );
}

async function sendEmail(options) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, notConfigured: true };
  }

  const payload = {
    from: FROM_EMAIL,
    to: [options.to],
    subject: options.subject,
    html: options.html,
    text: options.text,
  };
  if (options.replyTo) payload.reply_to = options.replyTo;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(function () {
      return null;
    });
    if (!response.ok) {
      console.error('Erreur Resend', response.status, data && data.message);
      return { ok: false, error: (data && data.message) || 'send_failed' };
    }
    return { ok: true, id: data && data.id };
  } catch (error) {
    console.error('Erreur réseau Resend :', error.message);
    return { ok: false, error: 'network_error' };
  }
}

// ---------- Routes API ----------

async function processOrder(res, body, ownerEmail) {
  const config = loadConfig();
  const prenom = clean(body.prenom, 80);
  const nom = clean(body.nom, 80);
  const telephone = clean(body.telephone, 40);
  const email = clean(body.email, 160);
  // PNA Food Project fonctionne uniquement en livraison à domicile.
  const mode = 'livraison';
  const adresse = clean(body.adresse, 300);
  const note = clean(body.note, 1500);

  const problems = [];
  if (!prenom) problems.push('Le prénom est obligatoire.');
  if (!nom) problems.push('Le nom est obligatoire.');
  if (telephone.replace(/[^0-9+]/g, '').length < 6) problems.push('Le numéro de téléphone est invalide.');
  if (!isEmail(email)) problems.push('L’adresse email est invalide.');
  if (!adresse) problems.push('L’adresse de livraison est obligatoire.');

  const catalog = Array.isArray(config.produits) ? config.produits : [];
  const byId = new Map(catalog.map(function (produit) {
    return [produit.id, produit];
  }));

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  const lines = [];
  let total = 0;

  rawItems.forEach(function (item) {
    const produit = item && byId.get(String(item.id));
    const quantite = Math.floor(Number(item && item.quantite));
    if (!produit || !Number.isFinite(quantite) || quantite < 1) return;
    const qte = Math.min(quantite, 99);
    const prix = Number(produit.prix) || 0;
    const lineTotal = prix * qte;
    total += lineTotal;
    lines.push(qte + ' × ' + produit.nom + ' — ' + formatEuro(lineTotal));
  });

  if (lines.length === 0) problems.push('La commande ne contient aucun produit valide.');
  if (problems.length > 0) {
    return sendJson(res, 400, { ok: false, message: problems[0] });
  }

  const nomComplet = (prenom + ' ' + nom).trim();
  const modeLabel = 'Livraison à domicile';
  const rows = [
    ['Type de demande', 'Commande en ligne'],
    ['Nom du client', nomComplet],
    ['Téléphone', telephone],
    ['Email', email],
    ['Mode de réception', modeLabel],
    ['Adresse de livraison', adresse],
    ['Produits commandés', lines.join('\n')],
    ['Total à régler', formatEuro(total)],
    ['Message du client', note || '—'],
  ];

  const html = emailLayout('Nouvelle commande', 'Une nouvelle commande vient d’être passée sur le site.', rows);
  const text = 'NOUVELLE COMMANDE – ' + SITE_NAME + '\n\n' + rows.map(function (row) {
    return row[0] + ' : ' + row[1];
  }).join('\n');

  const result = await sendEmail({
    to: ownerEmail,
    subject: 'Nouvelle commande – ' + SITE_NAME + ' (' + nomComplet + ')',
    html: html,
    text: text,
    replyTo: email,
  });

  if (result.notConfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'email_not_configured',
      message: 'L’envoi d’email n’est pas encore activé sur le site.',
    });
  }
  if (!result.ok) {
    return sendJson(res, 502, { ok: false, message: 'L’email n’a pas pu être envoyé. Réessayez dans un instant.' });
  }
  return sendJson(res, 200, { ok: true, total: total, lignes: lines });
}

async function processContact(res, body, ownerEmail) {
  const nom = clean(body.nom, 120);
  const email = clean(body.email, 160);
  const sujet = clean(body.sujet, 160);
  const message = clean(body.message, 4000);

  const problems = [];
  if (!nom) problems.push('Le nom est obligatoire.');
  if (!isEmail(email)) problems.push('L’adresse email est invalide.');
  if (message.length < 2) problems.push('Le message est trop court.');
  if (problems.length > 0) {
    return sendJson(res, 400, { ok: false, message: problems[0] });
  }

  const rows = [
    ['Type de demande', 'Message de contact'],
    ['Nom', nom],
    ['Email', email],
    ['Sujet', sujet || '—'],
    ['Message', message],
  ];

  const html = emailLayout('Nouveau message', 'Un visiteur vous a écrit depuis la page Contact.', rows);
  const text = 'NOUVEAU MESSAGE – ' + SITE_NAME + '\n\n' + rows.map(function (row) {
    return row[0] + ' : ' + row[1];
  }).join('\n');

  const subject = 'Nouveau message – ' + SITE_NAME + (sujet ? ' : ' + sujet.slice(0, 90) : '');
  const result = await sendEmail({ to: ownerEmail, subject: subject, html: html, text: text, replyTo: email });

  if (result.notConfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'email_not_configured',
      message: 'L’envoi d’email n’est pas encore activé sur le site.',
    });
  }
  if (!result.ok) {
    return sendJson(res, 502, { ok: false, message: 'L’email n’a pas pu être envoyé. Réessayez dans un instant.' });
  }
  return sendJson(res, 200, { ok: true });
}

async function processNewsletter(res, body, ownerEmail) {
  const email = clean(body.email, 160);
  if (!isEmail(email)) {
    return sendJson(res, 400, { ok: false, message: 'L’adresse email est invalide.' });
  }

  const rows = [
    ['Type de demande', 'Inscription à la newsletter'],
    ['Email', email],
  ];

  const html = emailLayout('Nouvel inscrit à la newsletter', 'Un visiteur souhaite recevoir vos nouveautés et vos offres.', rows);
  const text = 'NOUVEL INSCRIT NEWSLETTER – ' + SITE_NAME + '\n\nEmail : ' + email;

  const result = await sendEmail({
    to: ownerEmail,
    subject: 'Nouvel inscrit à la newsletter – ' + SITE_NAME,
    html: html,
    text: text,
  });

  if (result.notConfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'email_not_configured',
      message: 'L’envoi d’email n’est pas encore activé sur le site.',
    });
  }
  if (!result.ok) {
    return sendJson(res, 502, { ok: false, message: 'L’inscription n’a pas pu être envoyée. Réessayez dans un instant.' });
  }
  return sendJson(res, 200, { ok: true });
}

async function processIdee(res, body, ownerEmail) {
  const prenom = clean(body.prenom, 80);
  const email = clean(body.email, 160);
  const idee = clean(body.idee, 1000);
  const categories = ['Boisson', 'Snack / confiserie', 'Produit alimentaire', 'Autre'];
  const categorieDemandee = clean(body.categorie, 60);
  const categorie = categories.indexOf(categorieDemandee) !== -1 ? categorieDemandee : 'Non précisée';

  const problems = [];
  if (!prenom) problems.push('Le prénom est obligatoire.');
  if (!isEmail(email)) problems.push('L’adresse email est invalide.');
  if (idee.length < 2) problems.push('Écrivez le nom du produit que vous aimeriez trouver.');
  if (problems.length > 0) {
    return sendJson(res, 400, { ok: false, message: problems[0] });
  }

  const rows = [
    ['Type de demande', 'Idée de produit – Service IUT'],
    ['Prénom', prenom],
    ['Email', email],
    ['Catégorie', categorie],
    ['Idée de produit', idee],
  ];

  const html = emailLayout('Nouvelle idée de produit', 'Un visiteur a proposé une idée de produit pour le service IUT.', rows);
  const text = 'NOUVELLE IDÉE DE PRODUIT – SERVICE IUT – ' + SITE_NAME + '\n\n' + rows.map(function (row) {
    return row[0] + ' : ' + row[1];
  }).join('\n');

  const result = await sendEmail({
    to: ownerEmail,
    subject: 'Nouvelle idée de produit – Service IUT (' + prenom + ')',
    html: html,
    text: text,
    replyTo: email,
  });

  if (result.notConfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'email_not_configured',
      message: 'L’envoi d’email n’est pas encore activé sur le site.',
    });
  }
  if (!result.ok) {
    return sendJson(res, 502, { ok: false, message: 'L’idée n’a pas pu être envoyée. Réessayez dans un instant.' });
  }
  return sendJson(res, 200, { ok: true });
}

async function handleApi(req, res, pathname) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, message: 'Méthode non autorisée.' });
  }

  const ip = req.socket.remoteAddress || 'inconnu';
  if (isRateLimited(ip)) {
    return sendJson(res, 429, { ok: false, message: 'Trop de demandes envoyées. Réessayez dans quelques minutes.' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    return sendJson(res, error.status || 400, { ok: false, message: error.message || 'Requête invalide.' });
  }

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { ok: false, message: 'Requête invalide.' });
  }

  // Piège anti-spam : un humain ne remplit jamais ce champ caché.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return sendJson(res, 200, { ok: true });
  }

  const config = loadConfig();
  const ownerEmail = config.email || 'pnafoodproject@gmail.com';

  if (pathname === '/api/commande') return processOrder(res, body, ownerEmail);
  if (pathname === '/api/contact') return processContact(res, body, ownerEmail);
  if (pathname === '/api/newsletter') return processNewsletter(res, body, ownerEmail);
  if (pathname === '/api/idee') return processIdee(res, body, ownerEmail);
  return sendJson(res, 404, { ok: false, message: 'Route inconnue.' });
}

// ---------- Serveur ----------

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Méthode non autorisée');
  }

  let filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
  const relative = path.relative(ROOT, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Accès refusé');
  }

  fs.stat(filePath, function (err, stat) {
    if (!err && stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    fs.readFile(filePath, function (readErr, data) {
      if (readErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Page introuvable');
      }
      const type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}

http
  .createServer(function (req, res) {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Requête invalide');
    }

    if (pathname.startsWith('/api/')) {
      handleApi(req, res, pathname).catch(function (error) {
        console.error('Erreur serveur :', error);
        if (!res.headersSent) sendJson(res, 500, { ok: false, message: 'Erreur interne du serveur.' });
      });
      return;
    }

    serveStatic(req, res, pathname);
  })
  .listen(PORT, '0.0.0.0', function () {
    console.log('PNA Food Project : http://localhost:' + PORT);
    if (!process.env.RESEND_API_KEY) {
      console.log('Info : RESEND_API_KEY est absent. Les formulaires répondront « envoi non activé » tant que la clé n’est pas ajoutée.');
    }
  });
