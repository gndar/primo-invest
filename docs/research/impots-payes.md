# Impôts payés cumulés

État au 21 décembre 2026. Convention de modèle pour la story 45 de la spec (« impôts payés cumulés » dans la feuille de détail). Aucune règle de droit nouvelle : chaque impôt compté ici est déjà défini par une autre note. L'oracle et le moteur appliquent cette convention.

## A. Définition

Les impôts payés cumulés en `Y` sont la somme, pour chaque année simulée `k` de l'année de départ à `Y` incluse, des impôts dus au titre de l'année `k` :

| Impôt | Année où il est compté | Défini dans |
|---|---|---|
| Impôt sur les revenus locatifs (revenus fonciers ou BIC), prélèvements sociaux compris, y compris la réintégration d'un déficit foncier quand la location cesse | L'année des revenus | `locatif-nu.md`, `lmnp.md`, `demenagement.md`, `scenarios-chaines.md` |
| Cotisation foncière des entreprises d'une location meublée | L'année où elle est payée | `lmnp.md` B.13 |
| Économie d'impôt d'un déficit foncier imputé sur le revenu global | L'année de l'imputation, en négatif | `locatif-nu.md` |
| Impôt prélevé sur les placements liquidés pour un achat différé, ou pour solder le prêt d'un bien revendu | L'année de l'achat ou de la revente | `demenagement.md` B.8, `scenarios-chaines.md` B.3, `rester-locataire.md` B.10 |
| Impôt sur les retraits des placements pendant la retraite, retrait qui couvre un déficit compris | L'année du retrait | `retraite.md` |
| Impôt de plus-value d'une revente effective | L'année de la revente | `scenarios-chaines.md` (résidence principale : exonérée, donc 0) |

La cotisation foncière des entreprises est comptée parce qu'elle est due en raison de l'activité de loueur. La taxe foncière reste une charge du propriétaire, comme pour une résidence principale ou un bien loué nu, et n'est pas comptée ici.

N'en font pas partie les impôts qui seraient dus si le ménage vendait tout à la fin de l'année : ils sont déjà retirés du patrimoine net liquidable.

## B. Euros courants et constants

- En euros courants : la somme des montants ci-dessus.
- En euros constants : la somme, pour chaque année `k`, des impôts de l'année `k` divisés par l'indice des prix qui sert aux euros constants de l'année `k` (le même que pour le patrimoine de cette année). Ce n'est pas le cumul en euros courants divisé par l'indice de `Y`.

## C. Sortie

Pour chaque point de la trajectoire (activité et retraite) : `impotsPayes.courants` et `impotsPayes.constants`, cumul à la fin de l'année du point.

## D. Faits des placements

Pour la feuille de détail (story 48), chaque scénario faisable porte, sur la phase d'activité (de l'année de départ à l'année qui précède la retraite, ou toutes les années simulées sans retraite) :

- `versementMensuelMoyen` : somme des versements mensuels sur les placements pendant l'activité, hors capital placé au départ, divisée par 12 × nombre d'années d'activité. Les versements d'un achat différé (reliquat de l'épargne liquidée) ou d'une revente suivie d'une location (produit net, ou reliquat de l'épargne liquidée) n'en font pas partie, ni la part qui reconstitue l'épargne de précaution (`acheter-residence-principale.md` B.14).
- `rendementAnnuelMoyen` : rendement annuel moyen géométrique des placements sur l'activité, (Π (1 + rendement de l'année))^(1 / nombre d'années) − 1, à partir de la série d'hypothèses (événements de marché compris).
