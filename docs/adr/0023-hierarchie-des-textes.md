# Hiérarchie des textes : un style par rôle, 4,5:1 partout

Titres, légendes et explications partageaient la même taille et le même gris. Chaque rôle a désormais un style, tiré des jetons.

| Rôle | Taille | Couleur |
| --- | --- | --- |
| Titre d'écran ou de feuille, montant clé | `type.title` | `textPrimary` |
| Logo de l'en-tête des onglets | `type.heading`, `weight.strong` | `textPrimary` |
| Titre de section | `type.heading` | `textPrimary` |
| Titre d'un groupe dans l'onglet Scénarios | `type.title` | `textPrimary` |
| Question du parcours guidé, seule sur son écran | `type.title` | `textPrimary` |
| Question du parcours guidé, à deux sur un écran | `type.heading` | `textPrimary` |
| Nom de l'étape du parcours guidé | `type.label` | `textSecondary` |
| Texte courant : intitulés de champ, noms, montants, raisons des scénarios non proposés et des hypothèses non valides | `type.label` | `textPrimary` |
| Texte secondaire : précisions | `type.label` | `textSecondary` |
| Réponse du ménage dans la Saisie | `type.input` | `textPrimary` |
| Raison d'un signalement, refus | `type.label` | `state.bad` |
| Texte à lire : onglet Scénarios, page de bienvenue | `type.reading` | `textPrimary`, `textSecondary` |
| Nom d'un scénario dans l'onglet Scénarios | `type.reading`, `weight.strong` | `textPrimary` |
| Événements lus sur le graphique | `type.meta` | `textSecondary` |
| Version de l'application, en bas des onglets | `type.meta` | `textTertiary` |
| Légende des parts, axes | `type.meta` | `textSecondary`, `textTertiary` |

- **Une section a toujours un titre.** `Section` (`app/src/ui/Section.tsx`) rend le titre visible et nomme la région avec ce même titre. Il n'y a pas de nom réservé aux lecteurs d'écran. Dans l'onglet Scénarios, le titre d'un groupe est plus grand (`principale`) : il doit dominer les noms de scénario en gras qui le suivent. La règle vaut aussi pour la Saisie et la feuille Hypothèses de marché, dont les actions de section sont sur la ligne du titre.
- **Un logo à la place du titre d'onglet.** L'en-tête de chaque onglet (`app/src/ui/Entete.tsx`) montre le logo : le seul nom « Primo Invest », dans la police de l'application, sans icône. L'en-tête tient sur une ligne dès 320px, actions comprises. Un toucher ouvre la Synthèse en haut de page. Le titre de l'onglet reste un `h1` lu par les lecteurs d'écran mais masqué à l'écran : il répète le libellé de l'onglet actif dans la barre de navigation. La page de bienvenue, le parcours et les écrans d'un lien partagé gardent leur titre visible : le logo y ferait quitter une décision en cours. L'appel choisit : `<Entete logo>` montre le logo, sans `logo` le titre reste visible.
- **Dans le parcours guidé, l'étape est le titre de l'écran.** Son nom est un `h1` discret, sur la ligne de l'avancement ; les questions sont des `h2` et dominent à l'écran. À deux, elles sont plus petites pour tenir à 320px.
- **Contraste mesuré sur le rendu.** `app/e2e/lisibilite.spec.ts` calcule le contraste de chaque texte, valeurs des champs comprises, avec son fond réel et son opacité. Les lignes atténuées au survol sont à 50% d'opacité : seul `textPrimary` y garde 4,5:1, d'où le rang du classement en `textPrimary`.
- **Une ligne par raison, sans les scénarios concernés.** Sous « Scénarios non proposés » et « Hypothèses non valides », la liste des scénarios apportait plus de confusion que de clarté. Une même raison, avec le même texte et le même champ, n'apparaît qu'une fois, dans la Synthèse comme dans la Retraite. Des raisons qui ne diffèrent que par le montant n'en font qu'une, selon la règle de l'ADR 0019.
- **Scénarios non proposés : une raison mène au champ à remplir.** La raison ouvre la Saisie sur le champ à remplir (`app/src/saisie/cibles.ts`), section dépliée et champ actif. Sans bien locatif, elle mène au bouton « Ajouter un bien locatif » et n'ajoute rien elle-même : un bien incomplet retirerait tous les résultats.
- **Hypothèses non valides : une raison mène au champ à corriger.** Comme pour les scénarios non proposés, la raison ouvre la Saisie sur le champ à corriger. Elle dépend souvent de plusieurs champs ; un seul est désigné, selon la règle de l'ADR 0019. Deux biens en cause pour la même raison donnent deux lignes. Dans la Saisie, la raison n'est affichée qu'à l'appui sur la pastille du champ, pour ne pas allonger la page.
