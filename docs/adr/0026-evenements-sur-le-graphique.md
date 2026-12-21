# Événements signalés sur le graphique de la Synthèse

Un point signale chaque événement ; son texte ne s'affiche que pendant la lecture de l'année.

- **Points communs tirés de tous les scénarios.** Le déménagement et les événements de marché touchent tout le ménage : ils sont sur l'axe quelles que soient les courbes affichées, même si aucune n'a de déménagement dans sa chronologie (revente et rachat la même année).
- **Place réservée par le texte le plus long.** Chaque ligne de la légende contient, invisibles, les textes possibles des courbes affichées. Sa hauteur ne dépend donc ni de l'année lue ni de la largeur, et reste égale d'une ligne à l'autre. Le prix est un vide sous chaque nom hors lecture.
- **Points dessinés par la courbe.** Un repère indépendant (`ReferenceDot`) a une image de retard sur la courbe pendant l'animation. Seuls les points de l'axe, immobiles, l'utilisent.
