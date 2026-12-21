# Une seule règle d'arrondi au centime pour l'oracle et le harnais

L'oracle (`euros`, `oracle/oracle/cas.py`) et le harnais (`centimes`, `app/test/oracle/harnais.ts`) arrondissent un montant au centime par la même règle, en deux temps :

1. la valeur absolue est arrondie au millionième d'euro, demi loin de zéro ;
2. ce résultat est arrondi au centime, demi loin de zéro, puis reprend le signe du montant (zéro reste zéro, sans signe).

Le premier temps absorbe les erreurs de représentation flottante du moteur : 1,005 vaut 1,00499999999999989… en flottant et doit donner 1,01 comme le `Decimal` exact de l'oracle. Un écart flottant reste ainsi inférieur au millionième, bien au-dessous du centime comparé. Le second temps traite les montants négatifs comme les positifs : -0,005 donne -0,01, symétrique de 0,005.

Un cas de référence ne se modifie jamais pour contourner un demi-centime : si un cas échoue d'un centime, c'est la règle ou le calcul qui est en cause.

## Options écartées

- **`Math.round(x * 100)` contre `ROUND_HALF_UP`** : l'ancien couple. `Math.round` arrondit -0,5 vers zéro quand `ROUND_HALF_UP` s'en éloigne, et `1,005 * 100` vaut 100,49999… en flottant.
- **Tolérance d'un centime** : masquerait un vrai écart d'un centime, que l'ADR 0008 veut détecter.
- **Arrondi bancaire (demi au pair)** : aucune règle fiscale du simulateur ne le demande, et il ne règle pas l'erreur flottante.
