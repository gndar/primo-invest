# Sécurité

## Signaler une faille

Ne pas ouvrir d'issue publique. Utiliser le [formulaire privé de GitHub](https://github.com/gndar/primo-invest/security/advisories/new) : seuls l'auteur du signalement et le responsable du dépôt y ont accès.

Indiquer la version affichée en bas des onglets, le navigateur, les étapes pour reproduire et ce que la faille permet. N'utiliser que des montants fictifs, et ne pas joindre de lien de partage : il contient toute la saisie.

## Versions suivies

Seule la version en ligne sur [primo-invest.app](https://primo-invest.app), issue de la branche `main`, reçoit des corrections.

## Ce qui compte comme une faille

- Une saisie lue ou envoyée hors de l'appareil sans action de l'utilisateur.
- Du code exécuté par un lien de partage.
- Un secret présent dans le dépôt ou dans les journaux de la CI.

Une erreur de calcul n'est pas une faille : la signaler dans une [issue](https://github.com/gndar/primo-invest/issues).
