# Villes types : prix, loyer, taxe foncière et taxe d'ordures ménagères au m²

État au 22 décembre 2026. Fixe les valeurs qui pré-remplissent la saisie pour douze grandes villes et la moyenne nationale. Les sources ont été consultées le 21/12/2026, celles de la taxe d'ordures ménagères le 22/12/2026. Aucune ville n'est choisie pour une raison personnelle (ADR 0010) : la liste suit le critère écrit en B.1.

La partie A rassemble les sources, la partie B la méthode, la partie C le tableau à reprendre, la partie D les contrôles.

## A. Sources

| Donnée | Source et millésime | Publication |
|---|---|---|
| Population municipale 2025 | Insee, populations de référence au 1er janvier 2025, en vigueur au 1er janvier 2027 : https://api.insee.fr/melodi/file/DS_POPULATIONS_REFERENCE/DS_POPULATIONS_REFERENCE_2025_CSV_FR | 18/12/2026 |
| Prix de vente | DGFiP et data.gouv.fr, demandes de valeurs foncières géolocalisées (DVF), fichier 2025, livraison d'octobre 2026 : https://static.data.gouv.fr/resources/demandes-de-valeurs-foncieres-geolocalisees/20261020-114721/full-2025.csv.gz | 20/10/2026 |
| Loyer charges comprises | « Estimations ANIL, à partir des données du Groupe SeLoger et de leboncoin », carte des loyers 2025, appartements, 3e trimestre 2025 : https://www.data.gouv.fr/datasets/carte-des-loyers-indicateurs-de-loyers-dannonce-par-commune-en-2025 | 11/12/2025 |
| Loyer hors charges observé | Observatoires locaux des loyers, résultats nationaux 2025 : https://www.observatoires-des-loyers.org/datagouv/2025/Base_OP_2025_Nationale.csv ; 2024 : https://www.observatoires-des-loyers.org/datagouv/2024/Base_OP_2024_Nationale.csv | 09/12/2026 ; 14/10/2026 |
| Taxe foncière au m² par intercommunalité, 2024 | DGFiP Statistiques n° 34, onglet « Cartes 1 » : https://www.impots.gouv.fr/sites/default/files/media/9_statistiques/0_etudes_et_stats/0_publications/dgfip_statistiques/2025/num34_05/dgfip_stat_34_tf_2025.xlsx ; moyenne nationale dans le texte : https://www.impots.gouv.fr/sites/default/files/media/9_statistiques/0_etudes_et_stats/0_publications/dgfip_statistiques/2025/num34_05/dgfip_stat_34_tf_2025.pdf | Mai 2025 |
| Taux de taxe foncière et de taxe d'ordures ménagères, valeur locative moyenne par commune, 2025 | DGFiP, fichier de recensement des éléments d'imposition (REI) 2025 : https://www.data.gouv.fr/datasets/impots-locaux-fichier-de-recensement-des-elements-dimposition-a-la-fiscalite-directe-locale-rei-4 | 21/08/2026 |
| Frais de gestion de la taxe d'ordures ménagères : 8% | Réponse ministérielle à la question n° 917, Assemblée nationale (CGI art. 1641) : https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE917.pdf | Lue le 22/12/2026 |
| Redevable de la taxe d'ordures ménagères, remboursement par le locataire | Service-public, fiche F22730 : https://www.service-public.gouv.fr/particuliers/vosdroits/F22730 | 25/09/2026 |
| Surface et occupation des logements | Insee, recensement 2023, fichier détail « Logements ordinaires » : https://www.insee.fr/fr/statistiques/9070285 | 2026 |
| Prix, recoupement | Notaires de France, note de conjoncture immobilière n° 71, prix médian des appartements anciens au 4e trimestre 2025 : https://scp-mourer-trens.notaires.fr/images/note_conjonc-immo/2026/Note_conjoncture_immo_n71.pdf | Avril 2026 |
| Taxe foncière, recoupement | UNPI, Observatoire national des taxes foncières, 20e édition, données 2025 : https://unpi.org/fr/1/164/1306/Observatoire-national-des-taxes-foncieres-(periode-2005-2025-et-donnees-2026-pour-200-grandes-villes).html | 15/10/2026 |

## B. Méthode

### B.1 Liste des villes

Les douze communes les plus peuplées de France parmi celles que couvre DVF. DVF ne couvre ni l'Alsace, ni la Moselle, ni Mayotte. Ce critère écarte une seule commune des treize premières : Strasbourg (8e, 295 211 habitants), dont les valeurs disponibles sont en C.2.

### B.2 Prix au m²

Médiane, sur les ventes de l'année civile 2025, de : valeur foncière / surface réelle bâtie. Ventes retenues :

1. nature « Vente » seulement, ce qui écarte les ventes en l'état futur d'achèvement, les adjudications et les échanges ;
2. un seul local bâti hors dépendances dans la mutation, et ce local est un appartement ;
3. une seule valeur foncière, une surface d'au moins 9 m² et un prix de 300 à 30 000€ par m².

Il reste 358 122 ventes en France ; 2 288 sont écartées par les bornes de prix. Paris, Lyon et Marseille regroupent leurs arrondissements. La valeur nationale est la médiane de toutes les ventes retenues, même définition que pour les villes. La moyenne nationale pondérée par la surface vaut 3 934€ : la médiane est retenue pour rester comparable.

### B.3 Loyer au m²

1. **Charges comprises.** Indicateur `loypredm2` de la carte des loyers : loyer d'annonce d'un appartement type non meublé de 52 m², provisions pour charges incluses.
2. **Paris, Lyon, Marseille et France : estimation.** La source donne les arrondissements et les communes, pas ces totaux. Formule : Σ (loyer × nombre d'appartements loués vides hors HLM) / Σ (nombre d'appartements loués vides hors HLM), nombres du recensement 2023.
3. **Hors charges : estimation.** Le simulateur attend un loyer hors charges (`locatif-nu.md`, B.2) et l'ANIL ne sait pas isoler les charges. Formule : **loyer hors charges = loyer charges comprises × 0,91**. Le coefficient est la médiane, sur les cinq villes où l'observatoire local publie la ville centre en 2025, du rapport entre le loyer médian hors charges des locataires installés depuis moins d'un an et le loyer de la carte.

| Ville centre, 2025 | Hors charges, observatoire | Charges comprises, carte | Rapport |
|---|---|---|---|
| Rennes | 12,8 | 14,87 | 0,86 |
| Toulon | 12,7 | 14,43 | 0,88 |
| Paris | 28,8 | 31,72 | 0,91 |
| Nantes | 13,5 | 14,50 | 0,93 |
| Toulouse | 13,3 | 13,98 | 0,95 |

### B.4 Taxe foncière au m²

Montant moyen par m² des locaux d'habitation en 2024, publié par la DGFiP : taxes annexes et frais de gestion inclus, taxe d'enlèvement des ordures ménagères exclue (récupérable sur le locataire). **La valeur est celle de l'intercommunalité, pas de la ville**, maisons et appartements confondus.

L'édition suivante (n° 46, mai 2026, année 2025) est écartée : ses montants au m² sont inférieurs d'environ 40% à ceux de 2024 alors qu'elle annonce elle-même une hausse, et ils ne redonnent pas le total national (D.3).

### B.5 Taxe d'enlèvement des ordures ménagères au m²

Le propriétaire la paie avec la taxe foncière, sur le même avis. Un locataire la rembourse : elle est déjà dans ses charges (`valeurs-proposees.md` B.6). **Estimation** par commune, à partir du REI 2025 :

montant au m² = valeur locative moyenne (`VLMTEOMCOM`) × 50% × taux × 1,08 / surface moyenne

- **Taux** : montant de la taxe / base, sur toutes les zones de la commune (`F21` à `F83`). Une seule de ces villes a deux zones, Bordeaux : 9,31% et 7,18%, soit 7,60% en moyenne.
- **1,08** : frais de gestion de l'État. La taxe foncière de B.4 comprend aussi les siens.
- **Surface** : méthode de D.3, pour les résidences principales de la commune.
- **Moyenne nationale** : somme des montants / somme des surfaces, sur les 24 232 communes qui perçoivent cette taxe, part incitative comprise. Les autres font payer une redevance ou utilisent leur budget général : ces montants ne sont pas dans la source.

| Ville | Valeur locative moyenne | Taux 2025 | Surface moyenne | Taxe au m², frais compris |
|---|---|---|---|---|
| Paris | 8 485€ | 6,21% | 56,8 m² | 5,01€ |
| Marseille | 3 914€ | 18,10% | 66,4 m² | 5,76€ |
| Toulouse | 4 019€ | 8,10% | 64,1 m² | 2,74€ |
| Lyon | 4 706€ | 5,19% | 65,6 m² | 2,01€ |
| Nice | 4 911€ | 10,46% | 62,9 m² | 4,41€ |
| Nantes | 3 899€ | 7,95% | 68,0 m² | 2,46€ |
| Montpellier | 4 190€ | 14,62% | 62,3 m² | 5,31€ |
| Bordeaux | 4 734€ | 7,60% | 68,4 m² | 2,84€ |
| Lille | 2 717€ | 14,64% | 62,9 m² | 3,42€ |
| Rennes | 3 837€ | 9,85% | 65,8 m² | 3,10€ |
| Reims | 4 177€ | 9,00% | 71,9 m² | 2,82€ |
| Toulon | 4 378€ | 11,84% | 69,7 m² | 4,02€ |

**Bien loué.** La taxe est dans la taxe foncière payée par le bailleur et dans les charges qu'il récupère (13€ par m², `valeurs-proposees.md` B.6) : les deux s'annulent, sans double compte. Elle reste à sa charge pendant la vacance, et quand une copropriété faible ou nulle plafonne les charges récupérables sous son montant.

## C. Valeurs retenues

### C.1 Tableau à reprendre

Unités : prix en € par m² ; loyers en € par m² et par mois ; taxe foncière et taxe d'ordures ménagères en € par m² et par an. « Mesuré » : valeur lue ou médiane calculée sur la source. « Estimé » : formule de B.3 ou de B.5. Le simulateur propose la somme des deux taxes. Le loyer charges comprises est donné pour contrôle ; le simulateur reprend le loyer hors charges.

| Ville | Code Insee | Population 2025 | Prix (mesuré, 2025) | Ventes | Loyer charges comprises (T3 2025) | Loyer hors charges (estimé, T3 2025) | Taxe foncière (mesuré, 2024) | Intercommunalité de la taxe foncière | Taxe d'ordures ménagères (estimé, 2025) |
|---|---|---|---|---|---|---|---|---|---|
| Paris | 75056 | 2 089 752 | 9 712 | 29 175 | 31,72 (estimé) | 28,9 | 19,96 | Métropole du Grand Paris | 5,01 |
| Marseille | 13055 | 891 244 | 3 197 | 10 479 | 16,18 (estimé) | 14,7 | 17,53 | Métropole d'Aix-Marseille-Provence | 5,76 |
| Toulouse | 31555 | 523 875 | 3 250 | 6 781 | 13,98 | 12,7 | 16,96 | Toulouse Métropole | 2,74 |
| Lyon | 69123 | 518 921 | 4 462 | 6 723 | 16,55 (estimé) | 15,1 | 13,24 | Métropole de Lyon | 2,01 |
| Nice | 06088 | 360 751 | 4 853 | 7 298 | 20,43 | 18,6 | 18,73 | Métropole Nice Côte d'Azur | 4,41 |
| Nantes | 44109 | 331 105 | 3 389 | 3 972 | 14,50 | 13,2 | 15,35 | Nantes Métropole | 2,46 |
| Montpellier | 34172 | 314 309 | 3 393 | 4 098 | 15,49 | 14,1 | 20,69 | Montpellier Méditerranée Métropole | 5,31 |
| Bordeaux | 33063 | 272 596 | 4 124 | 3 429 | 15,99 | 14,6 | 17,33 | Bordeaux Métropole | 2,84 |
| Lille | 59350 | 236 369 | 3 713 | 2 599 | 15,76 | 14,3 | 11,18 | Métropole Européenne de Lille | 3,42 |
| Rennes | 35238 | 233 392 | 3 702 | 2 863 | 14,87 | 13,5 | 13,52 | Rennes Métropole | 3,1 |
| Reims | 51454 | 179 079 | 2 638 | 1 932 | 13,10 | 11,9 | 12,30 | CU du Grand Reims | 2,82 |
| Toulon | 83137 | 175 839 | 2 701 | 2 592 | 14,43 | 13,1 | 20,35 | Métropole Toulon-Provence-Méditerranée | 4,02 |
| Moyenne nationale | — | — | 3 311 | 358 122 | 15,95 (estimé) | 14,5 | 12,5 | France entière | 2,75 |

### C.2 Valeur manquante : Strasbourg

Prix DVF : **manquant**, la source ne couvre pas l'Alsace. Loyer 15,57€ charges comprises, 14,2€ hors charges (estimé) ; taxe foncière 12,99€ (Eurométropole de Strasbourg) ; taxe d'ordures ménagères 3,38€ (estimé, B.5). Les notaires donnent 3 470€ par m² au 4e trimestre 2025, sur un trimestre et une autre base : la valeur n'entre pas dans la colonne.

## D. Contrôles

### D.1 Prix : DVF contre notaires

| Ville | DVF 2025 | Notaires T4 2025 | Écart |
|---|---|---|---|
| Paris | 9 712 | 9 600 | +1,2% |
| Marseille | 3 197 | 3 180 | +0,5% |
| Toulouse | 3 250 | 3 190 | +1,9% |
| Lyon | 4 462 | 4 490 | −0,6% |
| Nice | 4 853 | 4 890 | −0,8% |
| Nantes | 3 389 | 3 370 | +0,6% |
| Montpellier | 3 393 | 3 340 | +1,6% |
| Bordeaux | 4 124 | 4 140 | −0,4% |
| Lille | 3 713 | 3 570 | +4,0% |
| Rennes | 3 702 | 3 730 | −0,8% |
| Reims | 2 638 | 2 450 | +7,7% |
| Toulon | 2 701 | 2 700 | 0,0% |

Onze villes sur douze sont à 4% ou moins. Reims reste inexpliqué.

### D.2 Loyer : trois villes hors du calcul du coefficient

Les observatoires de Lyon et de Nice ne publient pas encore 2025 dans ce fichier. Leur loyer médian hors charges de 2024 en ville centre (moins d'un an) vaut 14,5€ à Lyon et 17,2€ à Nice, contre 15,1€ et 18,6€ estimés ici pour 2025, soit 4% et 8% de moins. À Lille, l'observatoire ne donne que l'agglomération (13,3€ en 2024 contre 14,3€ estimés pour la ville).

### D.3 Taxe foncière : retour au total national

Surface des logements : nombre de maisons et d'appartements du recensement 2023 × surface moyenne des résidences principales. Le recensement donne des tranches de surface ; leur valeur centrale est une convention (24, 35, 50, 70, 90 et 110 m² ; 155 m² pour les maisons et 145 m² pour les appartements au-delà de 120 m²).

| Édition DGFiP | Σ (montant au m² × surface) sur 1 232 intercommunalités | Total publié pour les locaux d'habitation |
|---|---|---|
| N° 34, année 2024 | 39,7 milliards d'euros | 40,2 milliards d'euros |
| N° 46, année 2025 | 22,3 milliards d'euros | 41,35 milliards d'euros |

Les montants de 2024 redonnent le total à 1% près, ceux de 2025 non. La DGFiP ne publie pas la définition de la surface utilisée ; l'UNPI fait la même remarque dans son rapport 2026.

### D.4 Taxe foncière : écart entre la ville et son intercommunalité

**Estimation de contrôle, non retenue** : valeur DGFiP × (taxe au m² de la ville / taxe au m² de l'intercommunalité), ces deux termes calculés par valeur locative moyenne × 50% × taux cumulé 2025 / surface moyenne (REI et recensement). Le produit valeur locative moyenne × 50% × taux redonne les montants par logement de l'UNPI (900€ à Paris, 943€ à Marseille, 772€ à Lyon).

| Ville | Intercommunalité (retenue) | Ville (estimée) | Écart |
|---|---|---|---|
| Paris | 19,96 | 19,5 | −2% |
| Marseille | 17,53 | 19,5 | +11% |
| Toulouse | 16,96 | 17,5 | +3% |
| Lyon | 13,24 | 13,4 | +1% |
| Nice | 18,73 | 21,5 | +15% |
| Nantes | 15,35 | 17,4 | +13% |
| Montpellier | 20,69 | 22,6 | +9% |
| Bordeaux | 17,33 | 18,8 | +9% |
| Lille | 11,18 | 13,7 | +22% |
| Rennes | 13,52 | 16,2 | +20% |
| Reims | 12,30 | 15,9 | +30% |
| Toulon | 20,35 | 20,0 | −2% |

### D.5 Taxe d'ordures ménagères : retour au total national

Sur tous les logements des communes du REI, la formule de B.5 sans frais de gestion donne 6,8 milliards d'euros, soit 77% des 8,8 milliards du fichier, locaux professionnels compris. La part des seuls logements n'est pas publiée : le résultat est plausible, pas vérifié. La même formule appliquée à la taxe foncière donne 32,3 milliards d'euros sans frais de gestion, contre 40,2 publiés frais compris (D.3) : la taxe d'ordures ménagères est donc plutôt sous-estimée.

### D.6 Vraisemblance

Loyer hors charges annuel / prix : de 3,6% à Paris à 5,8% à Toulon, 5,3% pour la France. Taxe foncière / loyer hors charges mensuel : de 0,7 mois à Paris à 1,6 mois à Toulon, 0,9 pour la France. Aucune ville ne sort du groupe.

## Limites

1. **Taxe foncière de l'intercommunalité** : la valeur retenue sous-estime probablement celle de la ville à Reims, Lille, Rennes, Nice, Nantes et Marseille (D.4). L'avis de taxe foncière du bien, à demander au vendeur, remplace toujours cette valeur.
2. **Millésimes** : prix et loyers de 2025, taxe foncière de 2024. La DGFiP annonce une hausse de 1,3% à 1,8% en 2025 pour ces douze intercommunalités ; elle n'est pas appliquée.
3. **Maisons comprises dans la taxe foncière** : l'écart touche surtout la moyenne nationale, où les appartements paient davantage au m² que les maisons : environ 15,6€ contre 10,2€ en 2025 (estimé : 16,01 et 22,76 milliards d'euros, DGFiP n° 46, tableau 1, divisés par les surfaces de D.3).
4. **Coefficient hors charges** : un seul coefficient pour toutes les villes, alors que les rapports observés vont de 0,86 à 0,95. Il compare un modèle sur annonces et une enquête sur baux : il corrige aussi l'écart entre loyer d'annonce et loyer signé. À Rennes, les lignes « ville centre » et « agglomération » de l'observatoire sont identiques.
5. **Loyer d'un appartement type de 52 m²** : un studio se loue plus cher au m², un grand logement moins cher. Le plafond légal des villes en encadrement des loyers n'est pas vérifié.
6. **Prix** : surface réelle bâtie déclarée à la DGFiP, pas surface Carrez. Un logement neuf vendu achevé porte aussi la nature « Vente » et n'est pas écarté.
7. **Périmètre national** : le prix exclut l'Alsace, la Moselle et Mayotte ; le loyer n'exclut que Mayotte.
8. **Taxe d'ordures ménagères** : estimée (B.5), plutôt basse (D.5), aux taux de 2025. L'avis de taxe foncière du bien donne le montant exact.
9. **Mise à jour** : DVF en avril et en octobre, carte des loyers en décembre. La carte des loyers 2026 n'était pas trouvée sur data.gouv.fr au 21/12/2026.
