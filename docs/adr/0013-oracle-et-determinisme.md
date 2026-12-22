# Oracle figé et tests déterministes

L'oracle Python (`oracle/`) est un projet `uv` : version de Python épinglée dans `.python-version` et `requires-python`, dépendances verrouillées dans `uv.lock`, exécution avec `--locked`. Il calcule en `Decimal` et écrit chaque cas de référence dans un fichier JSON de `oracle/cas/`, au format versionné (`format`). Les montants attendus sont des chaînes arrondies au centime, pour ne dépendre d'aucune représentation flottante.

Le format 2 distingue les frais de garantie d'un achat de l'année de départ (`fraisGarantie`, un montant) et ceux d'un achat différé (`regleGarantie`, une part fixe et un taux) : `docs/research/acheter-residence-principale.md` B.4.

`npm run oracle` régénère les cas ; `npm run oracle:verifier`, maillon de `npm run verify`, échoue si un cas commité diffère de la sortie de l'oracle, manque ou est en trop.

Le moteur ne lit ni l'horloge ni le hasard : une règle de lint l'interdit dans `app/src/moteur/`. L'année de départ et toute graine sont des entrées. Vitest fixe le fuseau (`Europe/Paris`) et la langue (`fr_FR.UTF-8`) ; fast-check tire ses valeurs depuis une graine fixe (`app/test/setup.ts`), pour qu'un échec se reproduise à l'identique sur toute machine.

## Options écartées

- **Oracle appelé à chaque test** : rendrait Vitest dépendant de Python et masquerait une dérive de l'oracle.
- **Graine aléatoire par exécution** : explore plus de cas, mais un échec ne se reproduit pas.
