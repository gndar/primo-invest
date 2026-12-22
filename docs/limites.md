# Limites connues

Ce que le simulateur ne calcule pas, ou calcule à partir d'une estimation. État au 22 décembre 2026.

## Fiscalité

- **Contribution sur les hauts revenus et contribution différentielle** : non calculées (ADR 0007). Le patrimoine net liquidable suppose que tous les placements sont vendus la même année : pour un gros patrimoine, il est surestimé, de 0,2% à 2,3% dans les exemples de l'audit pour la première, la seconde n'étant pas chiffrée. Un ménage qui étale ses retraits n'en paierait souvent rien.
- **Impôt sur la fortune immobilière** : non calculé (ADR 0007). Il est dû au-delà de 1 300 000€ de patrimoine immobilier net, résidence principale comptée à 70%.
- **Impôt sur le revenu** : non recalculé. La tranche saisie ne bouge pas quand les loyers s'ajoutent (ADR 0007).
- **Loi de finances pour 2027** : adoptée le 18 décembre 2026, non promulguée. Le Conseil constitutionnel ne s'est pas prononcé (affaire 2026-919 DC). L'amortissement des meublés et l'abattement sur les pensions en dépendent.
- **Ménage de deux personnes** : supposé marié ou pacsé. Des concubins auraient chacun leur plafond d'amortissement.
- **Gros travaux d'un meublé** : toujours amortis, jamais déduits l'année où ils sont payés, alors qu'une simple réparation peut l'être. L'impôt annuel est surestimé. L'impôt de revente aussi, car ils y sont tous comptés comme des réparations (ADR 0018).
- **Intérêts du logement gardé** : déduits des loyers dans tous les cas. La doctrine ne l'écrit que pour un départ lié à un emploi ; aucun texte lu ne traite un ménage qui reste dans la même ville (`docs/research/scenarios-chaines.md`, point ouvert 9).
- **Plus-value d'un retraité modeste** : l'exonération sous condition de ressources n'est pas appliquée, faute de connaître le revenu fiscal de référence. L'impôt de revente est alors surestimé.
- **Cotisation foncière des meublés** : montant fixe, même si les loyers changent de tranche. Exonérations locales ignorées (ADR 0021).
- **Micro-BIC à deux** : proposé à tout ménage de deux personnes. L'administration l'exclut pour un fonds de commerce en indivision, avec une tolérance pour des époux ; son application à un logement meublé n'est pas vérifiée. L'impôt peut être sous-estimé si ce régime est retenu.
- **Première vente d'un logement par un locataire** : l'exonération, sous condition d'acheter sa résidence principale dans les 24 mois, n'est pas appliquée. L'impôt de revente peut être surestimé.
- **Frais de notaire d'un meublé** : amortis avec le logement. Aucun texte lu ne le confirme pour la loi de finances pour 2027 ; s'ils étaient exclus, l'impôt serait sous-estimé.
- **Rénovation énergétique d'un bien loué nu** : la limite de déficit relevée à 21 400€, pour des travaux payés jusqu'à fin 2027, n'est pas appliquée. L'impôt peut être surestimé.
- **Dispositif « Relance logement »** : jamais proposé. L'impôt d'un achat qui y aurait droit est surestimé ; l'effet n'est pas chiffré.
- **Déficit repris après une revente ou une fin de location** : l'impôt économisé est rendu, mais le déficit n'est pas déduit des loyers suivants. L'impôt est surestimé.

## Valeurs proposées

Elles aident à démarrer. Un chiffre propre au logement les remplace toujours.

- **Taxe foncière** : moyenne de l'intercommunalité en 2024, maisons comprises, plus la taxe d'ordures ménagères. La première est probablement trop basse d'au moins 9% à Reims, Lille, Rennes, Nice, Nantes, Marseille, Montpellier et Bordeaux, jusqu'à 30% à Reims (`docs/research/villes-types.md`, D.4). L'avis de taxe foncière du bien est la bonne source.
- **Taxe d'ordures ménagères** : estimée à partir des taux et des valeurs locatives de 2025, plutôt trop basse (`docs/research/villes-types.md`, B.5 et D.5). Un bailleur la récupère auprès du locataire dans la limite de la copropriété saisie : sans copropriété, elle reste à sa charge, au détriment du locatif.
- **Loyers hors charges** : estimés à 91% du loyer charges comprises, pour un appartement type de 52 m². L'encadrement des loyers n'est pas vérifié.
- **Strasbourg** : absente, faute de prix dans la base publique des ventes.
- **Entretien payé par un bailleur** : convention sans source (ADR 0019).
- **Petit entretien** : 9€ par m² et par an pour le propriétaire, rien pour le locataire. Favorise la location.
- **Droits de mutation à Nice** : 5% pour un bien loué ou un second achat, comme ailleurs. Les Alpes-Maritimes appliqueraient encore 4,5% (source secondaire d'avril 2026, non confirmée depuis). Les frais seraient surestimés d'environ 0,5% du prix.
- **Assurance emprunteur à deux** : 50% chacun, soit 100% au total. Une banque peut demander plus (non vérifié) ; le coût de l'achat serait alors sous-estimé.

## Scénarios

- **Plusieurs biens locatifs** : « Investir avant d'habiter » et « Résidence principale puis locatif » n'achètent que le premier bien saisi. Leur nom dit alors lequel. « Locataire + bien locatif » a un scénario par bien.
- **Horizon pendant la retraite** : l'argent dépensé à la retraite n'est pas compté dans le patrimoine. Le scénario qui a le plus de placements paraît perdre le plus. L'horizon proposé s'arrête donc à la dernière année d'activité.
- **Prêts aidés** : le prêt à taux zéro et les autres prêts aidés ne sont jamais proposés. Défavorise l'achat d'un ménage qui y a droit.
- **Mobilier d'un meublé** : payé une seule fois, jamais renouvelé, alors qu'il est amorti sur 10 ans. Favorise la location meublée.
- **Mensualité du prêt** : payée en début de mois, alors que l'échéance tombe en général à la fin. Chaque mensualité perd un mois de rendement, ce qui défavorise légèrement l'achat.
- **Krach pendant la retraite** : la rente est fixée au premier jour de la retraite, puis recalculée après chaque déficit, en connaissant déjà les rendements à venir. Un krach la baisse donc dès le début, au lieu de surprendre le ménage.
- **Déficit à la retraite** : pris sur l'épargne (ADR 0031), mais l'excédent des années précédentes est compté comme dépensé. Un scénario écarté pourrait donc être financé par un ménage qui garde cet excédent.
- **Impôt sur les loyers après un déficit à la retraite** : quand le déficit a épuisé l'épargne, le patrimoine liquide peut devenir légèrement négatif. L'impôt sur les loyers de l'année, dû l'année suivante, en est déjà retranché. L'année suivante, il compte dans les dépenses à couvrir, pension comprise : le patrimoine affiché est donc sous-estimé si la pension suffit à le payer. La dernière année simulée, rien ne vérifie qu'il peut l'être : le scénario reste classé.
- **Résidence principale puis locatif** : location nue seulement, l'achat différé d'un meublé n'est pas pris en charge (ADR 0019).
- **Loyers dans le taux d'endettement** : retenus à 70%. C'est une pratique bancaire, qu'aucun texte ne fixe. Le loyer d'un logement gardé compte dès l'année de sa mise en location ; une banque plus stricte refuserait certains achats acceptés ici.
- **Loyer payé par un locataire qui achète un bien locatif** : absent du taux d'endettement, qui ne compte que les crédits. Des banques le compteraient aussi (non vérifié) : certains achats acceptés ici seraient alors refusés.
- **Contrat du prêt d'un logement gardé** : une clause peut interdire ou limiter la mise en location. Elle n'est pas vérifiée : le prêt continue sans changement.

## Appareil et partage

- **Année de départ** : celle de l'appareil. Un lien rouvert l'année suivante donne d'autres résultats.
- **iPhone** : non testé sur un appareil réel. Safari peut effacer les données d'un site non visité pendant 7 jours ; un lien de partage permet de garder une copie de la saisie.
