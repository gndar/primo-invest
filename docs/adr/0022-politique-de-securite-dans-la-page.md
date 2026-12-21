# Politique de sécurité dans la page

Le build place une politique de sécurité (CSP) en première balise du `<head>`. Tout vient de l'origine du site, sans `unsafe-inline` ni `unsafe-eval` ; les formulaires ne peuvent rien envoyer. Un script en ligne ajouté par l'hébergeur ne s'exécute pas et l'application ne peut pas envoyer de requête vers un autre site (ADR 0001). La politique est dans le HTML, pas dans un en-tête, pour rester portable (ADR 0003).

Elle est absente du serveur de développement : Vite y injecte des scripts et des styles en ligne. Les tests Playwright portent sur le build, donc sur la politique.

La version du cache du service worker dépend du contenu de la page et du manifest, dont le nom de fichier ne porte pas d'empreinte. Sans cela, changer la seule politique laisserait l'ancienne page servie hors connexion.

## Limites

- Une balise insérée avant la politique y échappe, comme un script servi depuis l'origine du site (`/cdn-cgi/` chez Cloudflare). Les réglages de Cloudflare qui en ajoutent doivent rester coupés.
- Une politique dans la page ne peut pas interdire l'affichage du site dans un cadre (`frame-ancestors`), ni bloquer une navigation vers un autre site.

## Options écartées

- **Fichier `_headers`** : protégerait dès le premier octet, mais propre à l'hébergeur.
- **Politique assouplie en développement** : une seconde politique à maintenir, qui ne prouverait rien sur la version publiée.
