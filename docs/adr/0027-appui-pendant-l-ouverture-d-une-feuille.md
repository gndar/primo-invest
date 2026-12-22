# Appui pendant l'ouverture d'une feuille : la feuille s'arrête sous le doigt

Une feuille monte pendant 320ms. Un appui commencé sur un bouton et relâché quelques millisecondes plus tard tombait à côté, parce que la feuille avait bougé entre les deux : le bouton prenait le focus et le choix était perdu, au doigt comme à la souris.

L'animation est suspendue pendant l'appui, à la position où il a commencé, et reprend quand il est relâché (`immobiliserPendantLAppui`, `app/src/ui/motion.ts`). Un test ralentit l'ouverture et le vérifie avec les deux pointeurs.

## Options écartées

- **Ignorer les appuis jusqu'à la fin de l'ouverture** : l'appui serait toujours perdu.
- **Terminer l'animation dès l'appui** : la feuille se déplacerait d'un coup sous le doigt.
- **Supprimer l'animation** : elle montre d'où vient la feuille.
