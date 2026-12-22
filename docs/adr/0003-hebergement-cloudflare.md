# Hébergement sur Cloudflare

L'application est servie par Cloudflare (actifs statiques), pas par Vercel : usage non restreint et bande passante illimitée en gratuit, domaine déjà géré chez Cloudflare, et Workers avec KV/D1 disponibles si un backend léger arrive. Vercel ne l'emporterait que pour un backend en Node.js complet ou en Python.

Le build reste portable : aucun fichier ni service propre à Cloudflare dans l'application statique, pour qu'un changement d'hébergeur ne touche que le déploiement.

Le site est un projet Cloudflare Pages, alimenté par le job `deploiement` de `verification.yml`. Le build a besoin de Chromium pour rendre les icônes (ADR 0011) : la CI l'a déjà, l'image de build de Cloudflare ne le garantit pas. Le job publie donc le `dist/` que `verify` vient de tester, ou de reprendre s'il l'a déjà été (ADR 0025), sans second build : `main` en production, chaque pull request du dépôt en aperçu public. Il n'exécute aucun code du dépôt, car il détient les secrets `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_API_TOKEN`. Les pull requests de forks et de Dependabot n'ont pas d'aperçu.

Les jobs `deploiement` et `site-servi` ne tournent que dans le dépôt `gndar/primo-invest`. Dans un fork, ils sont ignorés sans erreur, faute de secrets et de projet Cloudflare ; `verify` y tourne en entier.

Quand l'authentification échoue, `wrangler` affiche l'adresse e-mail du compte Cloudflare. Les journaux étant publics avec le dépôt, le job masque toute adresse dans cette sortie (ADR 0010).

Sur `main`, une vérification en cours n'est jamais annulée par la suivante, pour ne pas couper une mise en production.

Après chaque mise en production, le job `site-servi` compare la page servie sur `primo-invest.app` à l'`index.html` publié, octet par octet (`app/tooling/site-servi.ts`). Il échoue si elles diffèrent, en affichant la différence, ou si la réponse dépose un cookie. Un écart est retenté pendant cinq minutes, le temps que le déploiement se propage ; un cookie fait échouer aussitôt. Le job signale, il ne revient pas en arrière : la version reste en ligne. Seule la page d'accueil est contrôlée, à ce moment-là : un réglage changé dans Cloudflare n'est vu qu'à la mise en production suivante.

## Options écartées

- **Déploiement configurable pour les forks** : une configuration à maintenir pour un besoin que personne n'a exprimé. Le build est un site statique, à déposer chez l'hébergeur de son choix.
- **Connexion GitHub de Cloudflare** : aucun secret ni workflow, mais un second build, dans une image où Chromium n'est pas garanti. Un projet Pages alimenté par envoi direct ne peut pas y passer ensuite : il faudrait en créer un autre.
- **Icônes rendues sans navigateur (`resvg`)** : lèverait la contrainte Chromium, au prix d'une dépendance et d'une réécriture du rendu des icônes.
- **Workers avec actifs statiques** : recommandé par Cloudflare pour les nouveaux sites, mais sa documentation ne confirme pas le déploiement en CI sans fichier de configuration.
