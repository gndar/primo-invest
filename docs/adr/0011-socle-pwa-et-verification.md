# Socle PWA et commande unique de vérification

Le service worker, le manifest et les icônes sont produits par de petits plugins Vite du dépôt (`app/tooling/`), sans bibliothèque PWA : le service worker met en cache, à l'installation, la liste exacte des fichiers du build et sert la page d'accueil hors connexion. Les icônes PNG sont rendues par Chromium (Playwright) à chaque build depuis le tracé du logo, jamais déposées à la main.

`npm run verify` enchaîne typecheck, lint, Vitest, build (budget de taille compris) et Playwright, et s'arrête au premier échec. C'est la seule porte de livraison ; une étape s'ajoute en l'ajoutant à cette chaîne.

## Options écartées

- **vite-plugin-pwa / Workbox** : dépendances lourdes pour un précache de quelques fichiers.
- **Icônes PNG versionnées dans le dépôt** : elles divergeraient du logo défini dans le code.
