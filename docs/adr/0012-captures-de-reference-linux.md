# Captures de référence produites en intégration continue

Les captures de référence Playwright ne sont comparées et produites que dans l'image officielle `mcr.microsoft.com/playwright` (Linux amd64), à la version de `@playwright/test` du dépôt. Le rendu des polices et l'anticrénelage diffèrent entre macOS et Linux, et entre arm64 et amd64 : une référence produite ailleurs échouerait en CI sans changement réel.

La CI compare les captures à chaque vérification (`PRIMO_CAPTURES=1`). Ailleurs, le test des captures est ignoré ; les autres tests Playwright tournent normalement. Une référence manquante fait échouer la comparaison (`updateSnapshots: 'none'`) : rien n'est écrit sans commande explicite.

`npm run captures:maj` lance le workflow `captures.yml` sur la branche poussée (en posant le label `captures` sur sa pull request ouverte, sinon à la demande : GitHub ne lance un workflow à la demande que s'il existe sur `main`), attend sa fin et dépose les nouvelles références dans `app/e2e/__screenshots__/`, à relire puis commiter.

## Options écartées

- **Références produites localement dans un conteneur amd64** : Chromium plante sous émulation qemu sur un Mac Apple Silicon.
- **Conteneur arm64 en local et runner arm64 en CI** : rendu identique et rapide, mais dépend de la disponibilité des runners arm64 pour un dépôt privé.
- **Seuil de tolérance pour absorber les écarts entre plateformes** : masquerait aussi de vraies régressions.
- **Commit des références par la CI** : un commit poussé avec le jeton du workflow ne relance pas la vérification, le contrôle obligatoire resterait en attente.
