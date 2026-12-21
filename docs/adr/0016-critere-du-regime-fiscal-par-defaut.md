# Critère du régime fiscal par défaut : patrimoine final et reste à vivre de la retraite

Quand un régime n'est pas forcé, le moteur simule chaque combinaison permise de régimes (`docs/research/lmnp.md` B.9) et retient celle qui a la plus grande valeur pour le ménage :

valeur = patrimoine net liquidable de la dernière année simulée en euros constants + somme, sur les années de retraite, de 12 × reste à vivre mensuel de l'année en euros constants.

Sans retraite, la somme est nulle et la valeur est le patrimoine final. Les valeurs sont comparées au centime, arrondies selon l'ADR 0014.

Le patrimoine final seul ne suffit pas : en mode rente, la retraite retire tout le capital placé, si bien que deux régimes finissent avec le même patrimoine alors que l'un a versé plus de revenu pendant la retraite. Le reste à vivre mesure ce que le ménage a reçu ; la pension et le coût du logement sont les mêmes pour toutes les combinaisons d'un scénario, seuls les loyers nets et le revenu du patrimoine les distinguent. Les euros constants additionnent des revenus d'années différentes à pouvoir d'achat égal.

## Égalité

Une égalité au centime n'est pas tranchée par l'ordre de simulation. Elle l'est par ces règles, dans l'ordre :

1. le moins de biens au régime réel (réel foncier ou LMNP réel) : moins d'obligations déclaratives et comptables ;
2. le moins de biens loués meublés : ni mobilier à acheter, ni activité BIC à tenir ;
3. bien par bien dans l'ordre des événements, le régime le plus simple : micro-foncier, puis réel foncier, puis micro-BIC, puis LMNP réel.

Si aucune combinaison n'est faisable, la raison d'infaisabilité est celle de la combinaison qui vient la première selon ces trois règles.

## Options écartées

- **Patrimoine final en euros courants** : l'ancienne règle, à égalité en mode rente, où le premier régime simulé gagnait sans que rien ne le dise.
- **Reste à vivre seul** : ignorerait l'écart de patrimoine laissé à la fin, décisif en mode capital préservé.
- **Valeur actualisée au rendement des placements** : dépendrait d'un taux d'actualisation à choisir en plus.
