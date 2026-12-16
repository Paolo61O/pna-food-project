// Exemple minimal : ouvre une page publique avec un navigateur distant Browserless.
// Usage : BROWSERLESS_TOKEN=... npm run browserless:example
import puppeteer from 'puppeteer-core';

const TOKEN = process.env.BROWSERLESS_TOKEN;
const ENDPOINT = process.env.BROWSERLESS_ENDPOINT || 'wss://production-sfo.browserless.io';

if (!TOKEN) {
  console.error('BROWSERLESS_TOKEN manquant. Ajoutez-le dans .env (voir .env.example).');
  process.exit(1);
}

const browser = await puppeteer.connect({
  browserWSEndpoint: `${ENDPOINT}?token=${encodeURIComponent(TOKEN)}`,
});

try {
  const page = await browser.newPage();
  await page.goto('https://example.com/', { waitUntil: 'domcontentloaded' });
  console.log('Titre de la page :', await page.title());
} finally {
  await browser.close();
}
