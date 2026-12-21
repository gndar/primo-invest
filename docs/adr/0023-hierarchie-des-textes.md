# Hiérarchie des textes : un style par rôle, 4,5:1 partout

Titres, légendes et explications partageaient la même taille et le même gris. Chaque rôle a désormais un style, tiré des jetons.

| Rôle | Taille | Couleur |
| --- | --- | --- |
| Titre d'écran ou de feuille, montant clé | `type.title` | `textPrimary` |
| Titre de section | `type.heading` | `textPrimary` |
| Texte courant : intitulés de champ, noms, montants, raisons des scénarios non proposés et des hypothèses non valides | `type.label` | `textPrimary` |
| Texte secondaire : précisions | `type.label` | `textSecondary` |
| Réponse du ménage dans la Saisie | `type.input` | `palette.blue` |
| Raison d'un signalement, refus | `type.label` | `state.bad` |
| Texte à lire : onglet Scénarios | `type.reading` | `textPrimary`, `textSecondary` |
| Événements lus sur le graphique | `type.meta` | `textSecondary` |
| Légende des parts, axes | `type.meta` | `textSecondary`, `textTertiary` |

- **Une section a toujours un titre.** `Section` (`app/src/ui/Section.tsx`) rend le titre visible et nomme la région avec ce même titre. Il n'y a pas de nom réservé aux lecteurs d'écran. La règle vaut aussi pour la Saisie et la feuille Hypothèses de marché, dont les actions de section sont sur la ligne du titre.
- **Contraste mesuré sur le rendu.** `app/e2e/lisibilite.spec.ts` calcule le contraste de chaque texte, valeurs des champs comprises, avec son fond réel et son opacité. Les lignes atténuées au survol sont à 50% d'opacité : seul `textPrimary` y garde 4,5:1, d'où le rang du classement en `textPrimary`.
- **Scénarios non proposés groupés par raison.** La raison ouvre la Saisie sur le champ à remplir (`app/src/saisie/cibles.ts`), section dépliée et champ actif. Sans bien locatif, elle mène au bouton « Ajouter un bien locatif » et n'ajoute rien elle-même : un bien incomplet retirerait tous les résultats.
- **Hypothèses non valides groupées par raison et par champ.** Comme pour les scénarios non proposés, la raison ouvre la Saisie sur le champ à corriger. Elle dépend souvent de plusieurs champs ; un seul est désigné, selon la règle de l'ADR 0019. Deux biens en cause pour la même raison donnent deux lignes. Dans la Saisie, la raison n'est affichée qu'à l'appui sur la pastille du champ, pour ne pas allonger la page.
