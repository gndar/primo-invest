# Hypothèses de marché : profils et événements de marché

État au 21 décembre 2026. Fixe les profils Pessimiste, Prudent et Favorable et les trois événements de marché (krach, stagnation, crise à la japonaise). Les hypothèses sont des taux annuels nominaux, en euros courants, avant frais de gestion et avant impôts. Le moteur reçoit une série d'hypothèses par année (ADR 0006) ; un profil donne la même valeur chaque année, un événement de marché remplace certaines années.

La partie A rassemble les données historiques, la partie B les valeurs retenues et les règles de construction de la série. L'oracle (`oracle/oracle/hypotheses.py`) et le moteur (`app/src/moteur/hypotheses.ts`) appliquent la partie B.

## A. Données historiques

### A.1 Actions (rendement des placements)

| Donnée | Valeur | Source |
|---|---|---|
| Actions mondiales, rendement réel annualisé 1900-2024 | 5,2% (obligations 1,7%, monétaire 0,5%) | UBS Global Investment Returns Yearbook 2025 (Dimson, Marsh, Staunton), résumé : https://www.jbs.cam.ac.uk/2025/report-stocks-have-far-outperformed-over-the-past-125-years/ (mars 2025) |
| Actions mondiales, rendement réel annualisé depuis 2000 | 3,5% | UBS Global Investment Returns Yearbook 2025 : https://www.ubs.com/global/en/media/display-page-ndp/en-20250304-global-investment-returns-yearbook-2025.html (04/03/2025) |
| Actions des pays développés, rendement nominal en dollars 1900-2025 | 8,5% par an | UBS Global Investment Returns Yearbook 2026, édition résumée, figure 17 : https://www.ubs.com/content/dam/assets/wm/static/cio/documents/giry2026-summary-public.pdf (2026) |
| Actions françaises, TRI sur 40 ans (1983-2023), dividendes réinvestis | 12,4% (immobilier coté 9,2%, logement parisien 10,4%) ; sur 30 ans 7,7% | IEIF, « Performances comparées des placements », édition 2024, cité par https://monimmeuble.com/actualite/etude-ieif-2024-performances-comparees-des-placements-sur-40-ans (étude non consultée directement) |
| Pire année du CAC 40 | −42,68% en 2008 (indice de prix, hors dividendes) ; −33,75% en 2002 | Dépêche AFP du 31/12/2008 : https://www.webmanagercenter.com/2008/12/31/62248/la-bourse-de-paris-ouvre-en-hausse-de-0-78/ |
| Stagnation longue | Le Nikkei 225 a clôturé à 38 915,87 le 29/12/1989 et n'a dépassé ce niveau que le 22/02/2024, 34 ans plus tard | https://www.japantimes.co.jp/business/2024/02/22/markets/japan-stocks-hits-record-high/ (22/02/2024) |

### A.2 Fonds euros

| Donnée | Valeur | Source |
|---|---|---|
| Taux moyen de revalorisation des contrats individuels | 2,63% en 2025, 2,63% en 2024 | ACPR, « Revalorisation 2025 des contrats d'assurance-vie et de capitalisation », Analyses et synthèses n° 180 : https://acpr.banque-france.fr/system/files/2026-06/20260630_AS180_revalorisation_2025.pdf (30/06/2026) |

### A.3 Prix des logements anciens

| Donnée | Valeur | Source |
|---|---|---|
| Évolution sur un an, T3 2026 | France −1,2% ; Île-de-France −1,5% ; province −1,1% | Insee, Informations rapides n° 284, indices Notaires-Insee : https://insee.fr/fr/statistiques/9149846 (24/11/2026) |
| Évolution T3 2000 - T3 2026 (26 ans) | Appartements province 47,3 → 131,5 (4,0% par an) ; appartements Île-de-France 40,3 → 115,8 (4,1%) ; maisons province 55,2 → 128,7 (3,3%) ; maisons Île-de-France 54,1 → 110,0 (2,8%) | Même publication, tableau des indices ; taux annuels calculés : (fin / début)^(1/26) − 1 |
| Dans les années 2000 | Les prix ont augmenté beaucoup plus vite que les loyers et les revenus | Insee Première n° 1297 : https://www.insee.fr/fr/statistiques/1281297 (2010) |
| Pire baisse récente | −9,3% sur un an au T2 2009 (province −9,4%) ; −5,2% sur un an au T1 2024 | Insee, indices Notaires-Insee T2 2009 : https://www.insee.fr/fr/statistiques/fichier/version-html/1561671/iploge_09T2.pdf ; Insee IR n° 284 (24/11/2026) |

### A.4 Loyers et inflation

| Donnée | Valeur | Source |
|---|---|---|
| Loyers et charges, IPC, moyenne 1998-2018 | +1,9% par an, contre +1,4% pour l'IPC d'ensemble | Insee Focus n° 152, « Le logement dans l'indice des prix à la consommation » : https://insee.fr/fr/statistiques/4126450 (18/04/2019) |
| Loyers d'habitation, secteur libre | +1,9% sur un an en octobre 2024 | Insee, indice des loyers d'habitation : https://www.insee.fr/fr/statistiques/fichier/version-html/8304516/IR315_ILH_oct24.pdf |
| Indice de référence des loyers | +1,82% sur un an au T4 2024 ; calculé sur l'IPC hors tabac et hors loyers | Insee, IRL T4 2024 : https://www.insee.fr/fr/statistiques/fichier/version-html/8330737/IR7_IRL_4T2024.pdf |
| Inflation IPCH, projections | 2,5% en 2026, 2,9% en 2027, 2,1% en 2028 | Banque de France, projections macroéconomiques de décembre 2026 : https://www.banque-france.fr/fr/publications-et-statistiques/publications/projections-macroeconomiques-decembre-2026 (18/12/2026) |
| Inflation 2025 | 0,9% | Banque de France, projections intermédiaires de septembre 2026 : https://www.banque-france.fr/fr/publications-et-statistiques/publications/projections-macroeconomiques-intermediaires-septembre-2026 |
| Cible de la BCE | 2% à moyen terme | Banque centrale européenne, stratégie de politique monétaire (2021) |
| Taux du Livret A | 1,7% du 01/08/2026 au 31/01/2027 | https://www.service-public.gouv.fr/particuliers/vosdroits/F2365 (vérifié le 01/08/2026), repris de `rester-locataire.md` |

### A.5 Japon, 1989-2001

| Donnée | 1989 | 1990 | 1991 | 1992 | 1993 | 1994 | 1995 | 1996 | 1997 | 1998 | 1999 | 2000 | 2001 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Nikkei 225, fin d'année | 38 915,87 | 23 848,71 | 22 983,77 | 16 924,95 | 17 417,24 | 19 723,06 | 19 868,15 | 19 361,35 | 15 258,74 | 13 842,17 | 18 934,34 | 13 785,69 | |
| Prix résidentiels, T1, 2010 = 100 | 147,79 | 166,73 | 182,79 | 178,27 | 169,42 | 164,42 | 161,92 | 159,04 | 156,63 | 154,62 | 150,48 | 145,10 | 139,13 |
| Inflation (%) | | 3,07 | 3,27 | 1,73 | 1,26 | 0,69 | −0,09 | 0,14 | 1,70 | 0,65 | −0,35 | | |
| Hausse des loyers (%) | | 2,61 | 2,53 | 2,79 | 2,57 | 2,11 | 1,91 | 1,21 | 0,81 | −0,15 | −0,24 | | |
| Taux au jour le jour (%) | | 7,40 | 7,53 | 4,66 | 3,06 | 2,20 | 1,21 | 0,47 | 0,48 | 0,37 | 0,06 | | |
| Livret A selon la règle française (%) | | 5,2 | 5,4 | 3,2 | 2,2 | 1,4 | 0,6 | 0,5 | 1,1 | 0,5 | 0,5 | | |

- **Nikkei 225** : Bureau des statistiques du Japon, Statistiques historiques du Japon, tableau 14-26, archivé par la Bibliothèque nationale de la Diète, https://warp.da.ndl.go.jp/20191221/20191203020221/www.stat.go.jp/data/chouki/zuhyou/14-26.xls (07/12/2012).
- **Prix résidentiels** : BRI, série nominale Q.JP.N.628, https://stats.bis.org/api/v2/data/dataflow/BIS/WS_SPP/1.0/Q.JP.N.628?startPeriod=1989&endPeriod=2015&format=csv (consultée le 21/12/2026) ; prix de terrains résidentiels urbains jusqu'au T1 2008, https://www.bis.org/statistics/pp_selected_documentation.pdf. Recoupement : ministère japonais du territoire (MLIT), enquête préfectorale 2000, terrains résidentiels, −21,4% cumulés sur les enquêtes 1992 à 2000, https://www.mlit.go.jp/tochimizushigen/tocchi/2000/04_h11.html.
- **Inflation et loyers** : Bureau des statistiques du Japon, indice des prix à la consommation, base 2020, moyennes annuelles des indices mensuels, loyers hors loyers imputés, https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032103842&fileKind=1 (18/12/2026).
- **Taux au jour le jour** : OCDE, `IRSTCI`, Japon, moyennes annuelles des taux mensuels, https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/JPN.M.IRSTCI.PA.....?startPeriod=1989-01&endPeriod=2000-12&format=csvfile (consulté le 21/12/2026).
- **Règle du Livret A** : moyenne de l'inflation et du taux au jour le jour, arrondie au dixième de point, au moins 0,5%. Arrêté du 27/01/2021 (NOR ECOT2101218A), lu sur le fac-similé du Journal officiel https://cercledelepargne.com/wp-content/uploads/2015/01/joe_20210211_0036_0011.pdf, Légifrance refusant l'accès automatisé ; règle toujours appliquée selon la Banque de France, https://www.banque-france.fr/system/files/2026-07/CP-Livret-A-LEP-Juillet-2026.pdf (15/07/2026). Simplifications : année civile, tabac compris, dérogations ignorées.

## B. Valeurs retenues et règles

### B.1 Profils

Pessimiste combine des marchés faibles et une inflation haute ; Favorable des marchés forts et une inflation basse. Prudent se place sur la cible de la BCE.

Prudent est le profil médian et le profil par défaut : chacun de ses taux est compris entre ceux des deux autres, ou leur est égal. Son nom a changé, pas ses taux. « Prudent » dit ce que le profil retient : des placements qui rapportent moins que leur moyenne de 1900 à 2024, et des prix immobiliers qui suivent l'inflation alors qu'ils ont augmenté plus vite depuis 2000. Le profil aux marchés faibles s'appelle donc Pessimiste.

| Hypothèse | Pessimiste | Prudent | Favorable | Justification |
|---|---|---|---|---|
| Rendement des placements | 4% | 6% | 7% | Prudent : environ 4% réel, entre le réel depuis 2000 (3,5%) et le réel 1900-2024 (5,2%), diminué des frais d'un fonds indiciel. Pessimiste : 1,5% réel, sous la période 2000-2024. Favorable : 5,5% réel, proche de la moyenne 1900-2024. |
| Hausse des prix immobiliers | 0,5% | 2% | 3% | La hausse de 2,8% à 4,1% par an depuis 2000 vient en partie d'une hausse plus rapide que les revenus (Insee Première n° 1297), non reproductible indéfiniment. Prudent : au rythme de l'inflation. Pessimiste : baisse réelle de 2% par an, cohérente avec 2023-2026. Favorable : sous le bas de la fourchette 2000-2026. |
| Hausse des loyers | 1,5% | 2% | 2,5% | Loyers +1,9% par an sur 1998-2018 et en 2024, IRL indexé sur l'inflation. |
| Inflation | 2,5% | 2% | 1,5% | Cible de la BCE ; projections de la Banque de France 2,1% à 2,9% pour 2026-2028 ; 1,4% en moyenne 1998-2018. |
| Taux du Livret A | 1,7% | 1,7% | 1,7% | Taux en vigueur. |

### B.2 Événements de marché

1. **Krach.** L'année choisie, le rendement des placements et la hausse des prix immobiliers prennent les deux taux saisis. Les loyers, l'inflation et le Livret A gardent la valeur du profil.
    - Valeurs par défaut : −45% pour les placements et −10% pour l'immobilier, proches de 2008, où le CAC 40 a perdu 42,68% (A.1) et les logements anciens 9,3% (A.3, T2 2009).
    - Arrondi : à la tranche de 5 points la plus proche. Les taux sont modifiables : des chiffres au centième donneraient l'idée d'une prévision, alors qu'ils servent d'ordre de grandeur. Les deux arrondis vont vers une baisse un peu plus forte.
    - Bornes : de −90% à 0%. Au-dessus de 0%, ce n'est plus un krach. À −100%, le placement ou le bien ne vaut plus rien et le rendement moyen n'est plus calculable ; −90% laisse place à plus du double de la pire année du CAC 40.
2. **Stagnation.** De l'année de début, pendant la durée choisie, le rendement des placements et la hausse des prix immobiliers valent 0%. Les loyers, l'inflation et le Livret A gardent la valeur du profil : la stagnation est une baisse réelle.
3. **Crise à la japonaise.** Pendant 10 ans à partir de l'année de début, les cinq hypothèses prennent les valeurs ci-dessous, tirées de A.5, quel que soit le profil.

    | Hypothèse | Années 1 à 3 | Années 4 à 10 | Cumul sur 10 ans | Cumul observé |
    |---|---|---|---|---|
    | Rendement des placements | −24,2% | 0% | −56,4% | −51,3% (fin 1989 - fin 1999) |
    | Hausse des prix immobiliers | −3,5% | −2,4% | −24,2% | −23,9% (T1 1991 - T1 2001) |
    | Hausse des loyers | 2,6% | 1,2% | +17,4% | +17,3% (1989-1999) |
    | Inflation | 2,7% | 0,6% | +13,0% | +12,7% (1989-1999) |
    | Taux du Livret A | 4,6% | 1% | +22,7% | +22,4% (1990-1999) |

    - Découpage : 3 ans, du sommet du Nikkei fin 1989 à la dernière clôture avant sa première année de hausse (1993), puis les 7 ans restants.
    - Taux d'une phase : (fin / début)^(1 / nombre d'années) − 1, arrondi au dixième de point ; moyenne simple des taux annuels pour le Livret A.
    - Placements, années 4 à 10 : 0% par convention. Le taux observé dépend de l'année d'arrivée (+1,6% par an jusqu'en 1999, −3,3% jusqu'en 1998).
    - Prix immobiliers : ils n'ont pas stagné mais baissé sans interruption. 0% après 3 ans donnerait −10,1% au lieu de −23,9%.
4. **Combinaison.** Plusieurs événements de marché s'appliquent ensemble. Deux événements de marché sur une même année sont refusés, comme un événement de marché hors de la période simulée ou une stagnation d'une durée nulle : le simulateur refuse plutôt que de choisir.

### B.3 Construction de la série

La série compte une entrée par année simulée, de l'année de départ à l'année de départ + nombre d'années − 1. Chaque entrée porte rendement des placements, hausse des prix immobiliers, hausse des loyers, inflation et taux du Livret A. Les valeurs sont celles du profil, sauf les années touchées par un événement de marché (B.2).

### B.4 Hypothèses avancées

| Hypothèse | Valeur | Justification |
|---|---|---|
| Frais de revente | 6% du prix de vente, tous profils | Commission moyenne des agents immobiliers de 5,78% TTC en France en 2022 : Autorité de la concurrence, avis n° 23-A-07 du 02/06/2023 sur l'entremise immobilière, https://www.autoritedelaconcurrence.fr/fr/avis/relatif-au-fonctionnement-de-la-concurrence-dans-le-secteur-de-lentremise-immobiliere (repris des extraits de recherche, avis non relu en entier). Valeur arrondie au-dessus de la moyenne. |
| Vacance locative | 5% de l'année, tous profils | Clameur, dossier de presse du 28/04/2026, https://clameur.fr/wp-content/uploads/2026/04/Dossier-presse-CLAMEUR-28-04-2026.pdf : vacance entre deux baux d'environ 24 jours en moyenne, « assez stable » depuis 4 ans (appartements, T1 2018 - T2 2025), contre 5 semaines en 2018 ; durée médiane des baux 963 jours pour l'ensemble des appartements, 781 jours pour un studio. Part de l'année sans locataire : 24 / (963 + 24) = 2,4% ; studio 24 / (781 + 24) = 3,0%. Valeur prudente : environ le double, soit 49 jours entre deux baux de 963 jours. Clameur est un panel de professionnels, pas une enquête exhaustive. |
| Durée d'un bail (rotation des locataires) | 2 ans, tous profils | Même source : durées médianes de 781 jours (studio) à 1 064 jours (maison), soit 2,1 à 2,9 ans. Valeur prudente : la plus courte, arrondie à l'année inférieure, qui compte le plus de relocations. |
| Gestion | 10% des loyers encaissés, tous profils | Rapport « Louer en confiance » de M. Nogal, parlementaire en mission, juin 2019, https://www.vie-publique.fr/files/rapport/pdf/194000510.pdf : honoraires de « 6 à 8% des loyers qui font habituellement référence » ; seuls 35% des bailleurs confient la gestion à un administrateur. Valeur prudente : haut de la fourchette, lu hors taxes, TVA de 20% comprise (9,6%), arrondie à 10%. Hors garantie des loyers impayés (environ 3% des loyers charges comprises, même rapport). Aucune source publique plus récente trouvée. Un bailleur qui gère lui-même saisit 0%. |
| Gros travaux | 25€ par m² et par an, en euros de l'année de départ, tous profils | Compte du logement 2025, SDES, https://www.statistiques.developpement-durable.gouv.fr/rapport-du-compte-du-logement-2025?rubrique=45 (14/09/2026) : gros travaux de 67 milliards d'euros en 2025 pour 38,5 millions de logements ordinaires. Insee Première n° 2090, https://www.insee.fr/fr/statistiques/8727513 (21/01/2026) : surface moyenne des résidences principales de 92,5 m² en 2024. Dépense moyenne : 67 × 10⁹ / (38,5 × 10⁶ × 92,5) = 18,81€ par m² et par an. Valeur prudente : environ un tiers au-dessus. Modèle et fiscalité : `gros-travaux.md`. |
| Mobilier d'un meublé | 5 000€ payés à l'achat, amortis sur 10 ans, tous profils | Durée : taux usuel de 10% pour le mobilier, BOI-BIC-AMT-10-40-30 (23/09/2013), https://bofip.impots.gouv.fr/doctrine/BOI-BIC-AMT-10-40-30. Montant : **aucune source primaire trouvée** ; convention à valider. La liste minimale du mobilier est fixée par le décret n° 2015-981 du 31/07/2015 (https://www.anil.org/documentation-experte/analyses-juridiques-jurisprudence/analyses-juridiques/analyses-juridiques-2015/liste-des-elements-de-mobilier-dun-logement-meuble/). |

Ces valeurs sont celles de la saisie par défaut, identiques pour les trois profils : aucune source ne les lie à la conjoncture que décrivent les profils. Vacance, gestion et durée du bail sont lues par le moteur pour chaque bien loué (`locatif-nu.md`, B.2), le mobilier et sa durée d'amortissement pour chaque bien meublé (`lmnp.md`, B.2). Les gros travaux ne sont pas encore lus par le moteur : leur modèle et leur fiscalité sont fixés par `gros-travaux.md`.

## Points ouverts

1. **Fonds euros** : le moteur applique un seul rendement à toutes les enveloppes. Une assurance vie investie en fonds euros (2,63% en 2025) n'est pas modélisée ; le rendement des placements vaut pour des unités de compte ou un fonds indiciel.
2. **Étude IEIF** : chiffres repris d'un relais de presse, l'étude elle-même n'a pas été lue.
3. **Hausse des prix immobiliers** : la série la porte, le moteur ne l'utilise qu'à partir de l'achat de la résidence principale (#5).
4. **Krach immobilier et boursier la même année** : en 2008-2009 la baisse des logements a suivi la baisse boursière avec un décalage de quelques trimestres ; le simulateur, annuel, les applique la même année.
5. **Montant du mobilier** (B.4) : sans source primaire. Le mobilier n'est pas renouvelé (`lmnp.md`, point ouvert 10) ; une hypothèse prudente le renouvellerait à la fin de sa durée d'amortissement.
6. **Gestion** (B.4) : seule source publique trouvée de 2019, sans précision hors taxes ou toutes taxes ni sur l'assiette (loyers hors charges ou charges comprises).
7. **Vacance** (B.4) : moyenne nationale d'appartements ; les écarts entre départements ne sont pas lus dans le dossier Clameur. Une valeur par ville type demanderait une source par ville.
8. **Crise à la japonaise, prix immobiliers** : la série de la BRI mesure des prix de terrains résidentiels urbains, pas de logements. Sommet atteint 15 mois après celui des actions ; le simulateur fait commencer les deux baisses la même année. Les six grandes villes ont perdu 58% (T3 1990 - T3 2000) : le niveau national est retenu, comme pour la France.
9. **Crise à la japonaise, Livret A** : les 4,6% des 3 premières années viennent des taux japonais de 1990-1991, supérieurs à 7%. Le livret rapporte alors plus sur 10 ans qu'au taux actuel de 1,7% (+18,4%).
10. **Crise à la japonaise, placements** : le Nikkei est un indice de prix, hors dividendes, comme le CAC 40 du krach ; la perte d'un fonds qui réinvestit est un peu surestimée.
