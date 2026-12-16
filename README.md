# PNA Food Project

Site vitrine de PNA Food Project (Mont-de-Marsan).

## Lancer le site

```bash
npm ci
npm start
```

Le site écoute sur http://localhost:3000.

## Exemple Browserless (navigateur distant)

Le script `scripts/browserless-example.mjs` se connecte aux navigateurs gérés par
Browserless et ouvre une page publique (`https://example.com/`).

1. Créez un compte sur https://browserless.io/ et copiez votre token API.
2. Copiez `.env.example` vers `.env` et renseignez `BROWSERLESS_TOKEN`.
3. Lancez :

```bash
node --env-file=.env scripts/browserless-example.mjs
# ou
npm run browserless:example
```

Variables :

- `BROWSERLESS_TOKEN` (obligatoire) : token API Browserless.
- `BROWSERLESS_ENDPOINT` (optionnel) : URL WebSocket, par défaut
  `wss://production-sfo.browserless.io`.

Ne commitez jamais le fichier `.env`.
