# Recherche de secrets dans la CI

Un secret poussé sur un dépôt public est à considérer comme compromis, même supprimé au commit suivant. À chaque exécution, `verify` passe donc `gitleaks` sur tout l'historique de la révision, avant les tests. Un secret trouvé bloque la fusion et la mise en production ; sa valeur est masquée dans le journal.

La recherche alerte après l'envoi : elle ne retire pas le secret de GitHub. Il faut le révoquer chez son fournisseur.

`gitleaks` conclut « aucun secret » quand Git échoue ou que l'historique est tronqué. L'étape vérifie donc d'abord que l'historique est complet et lisible, et échoue sinon. L'option `-m` ajoute les modifications faites dans les commits de fusion, que `gitleaks` ignore par défaut.

La version est fixée et l'archive comparée à son empreinte SHA-256. Changer de version demande de changer les deux.

## Options écartées

- **Dans `npm run verify`** : chaque contributeur devrait installer `gitleaks`.
- **Job séparé** : seul `verify` est obligatoire pour fusionner.
- **Action GitHub `gitleaks-action`** : une dépendance de plus, pour lancer une seule commande.
