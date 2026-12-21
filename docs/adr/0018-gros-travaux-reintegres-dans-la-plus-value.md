# Gros travaux d'un meublé : leur amortissement est réintégré dans la plus-value

À la revente d'un bien loué en meublé non professionnel, les amortissements déduits minorent le prix d'acquisition, sauf ceux des dépenses de construction, de reconstruction, d'agrandissement ou d'amélioration (CGI 150 VB, III). Les réparations, même grosses, ne bénéficient pas de cette exception.

Le simulateur saisit un seul montant annuel de gros travaux, sans distinguer amélioration et réparation. Il les traite tous comme des réparations : leur amortissement est réintégré. Le texte définit la réparation par son objet, maintenir l'immeuble en bon état sans modifier son équipement initial, et c'est le rôle des gros travaux dans le modèle : ils conservent la valeur du bien et ne l'augmentent pas (`docs/research/gros-travaux.md` B.5).

L'impôt de revente est donc un maximum quand une partie des travaux est de l'amélioration.

## Options écartées

- **Ne rien réintégrer** : supposerait que toute la dépense est de l'amélioration, alors qu'elle comprend la toiture et le ravalement ; l'impôt serait sous-estimé.
- **Répartir par un pourcentage fixe** : aucune source ne donne cette répartition.
- **Saisir la part d'amélioration par bien** : exact, à envisager si l'écart compte pour l'utilisateur.
