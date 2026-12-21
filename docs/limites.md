# Limites connues

Ce que le simulateur ne calcule pas, ou calcule à partir d'une estimation. État au 21 décembre 2026.

## Fiscalité

- **Contribution sur les hauts revenus et contribution différentielle** : non calculées (ADR 0007). Le patrimoine net liquidable suppose que tous les placements sont vendus la même année : pour un gros patrimoine, il est surestimé, de 0,2% à 2,3% dans les exemples de l'audit pour la première, la seconde n'étant pas chiffrée. Un ménage qui étale ses retraits n'en paierait souvent rien.
- **Impôt sur la fortune immobilière** : non calculé (ADR 0007). Il est dû au-delà de 1 300 000€ de patrimoine immobilier net, résidence principale comptée à 70%.
- **Impôt sur le revenu** : non recalculé. La tranche saisie ne bouge pas quand les loyers s'ajoutent (ADR 0007).
- **Loi de finances pour 2027** : le Conseil constitutionnel ne s'est pas prononcé (affaire 2026-919 DC). L'amortissement des meublés et l'abattement sur les pensions en dépendent.
- **Ménage de deux personnes** : supposé marié ou pacsé. Des concubins auraient chacun leur plafond d'amortissement.
- **Gros travaux d'un meublé** : tous traités comme des réparations, ce qui donne l'impôt de revente le plus élevé (ADR 0018).
- **Cotisation foncière des meublés** : montant fixe, même si les loyers changent de tranche. Exonérations locales ignorées (ADR 0021).

## Valeurs proposées

Elles aident à démarrer. Un chiffre propre au logement les remplace toujours.

- **Taxe foncière** : moyenne de l'intercommunalité en 2024, maisons comprises. Elle est probablement trop basse d'au moins 9% à Reims, Lille, Rennes, Nice, Nantes, Marseille, Montpellier et Bordeaux, jusqu'à 30% à Reims (`docs/research/villes-types.md`, D.4). L'avis de taxe foncière du bien est la bonne source.
- **Loyers hors charges** : estimés à 91% du loyer charges comprises, pour un appartement type de 52 m². L'encadrement des loyers n'est pas vérifié.
- **Strasbourg** : absente, faute de prix dans la base publique des ventes.
- **Entretien payé par un bailleur** : convention sans source (ADR 0019).

## Scénarios

- **Retour dans le logement de départ à la retraite** : non saisissable, prévu par le ticket #25.
- **Résidence principale puis locatif** : location nue seulement, l'achat différé d'un meublé n'est pas pris en charge (ADR 0019).

## Appareil et partage

- **Année de départ** : celle de l'appareil. Un lien rouvert l'année suivante donne d'autres résultats.
- **iPhone** : non testé sur un appareil réel. Safari peut effacer les données d'un site non visité pendant 7 jours ; un lien de partage permet de garder une copie de la saisie.
