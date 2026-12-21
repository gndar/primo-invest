# Gros travaux : dépense annuelle, fiscalité, plus-value

État au 21 décembre 2026. Complète `locatif-nu.md`, `lmnp.md`, `acheter-residence-principale.md` et `hypotheses-marche.md` (B.4, valeur par défaut). Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles des revenus fonciers et des plus-values (`fiscalite-2027.md`, § 2 et 4) ; le plafond d'amortissement du LMNP vient de la LF 2027, art. 17 (`fiscalite-2027.md`, § 1.1). Légifrance refuse l'accès automatisé : les articles du CGI sont cités d'après le BOFiP.

La partie A rassemble les règles de droit, la partie B les conventions de modèle et des exemples chiffrés. Ni l'oracle ni le moteur ne les appliquent encore.

## A. Règles de droit

### A.1 Location nue

| Règle | Valeur | Source |
|---|---|---|
| Réparation et entretien | Déductibles au réel. Travaux qui maintiennent ou remettent l'immeuble en bon état, sans modifier sa consistance, son agencement ou son équipement initial | CGI 31, I, 1°, a ; BOI-RFPI-BASE-20-30-10 § 10, https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-20-30-10 (03/02/2014) |
| Amélioration | Déductible pour les locaux d'habitation : équipement ou élément de confort « nouveau ou mieux adapté aux conditions modernes de vie », sans modifier la structure (chauffage central, salle d'eau, cuisine, ascenseur) | CGI 31, I, 1°, b ; BOI-RFPI-BASE-20-30-10 § 70 et 140 |
| Construction, reconstruction, agrandissement | Non déductibles : travaux qui modifient de façon importante le gros œuvre ou qui accroissent le volume ou la surface habitable. La qualification dépend de la nature des travaux, pas de leur coût | CGI 31, I, 1°, b ; BOI-RFPI-BASE-20-30-10 § 110 et 130 |
| Année de déduction | Charges « effectivement payées par le propriétaire au cours de l'année d'imposition » | BOI-RFPI-BASE-20-10 § 290, https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-20-10 (06/07/2016 ; principe énoncé pour les frais de gestion) |
| Micro-foncier | Aucune charge déductible : l'abattement de 30% « est réputé couvrir l'ensemble des charges de la propriété » | CGI 32 ; BOI-RFPI-PVI-20-10-20-20 § 280, https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-PVI-20-10-20-20 (20/12/2013) |
| Déficit foncier | Les travaux sont des charges autres que les intérêts d'emprunt : imputables sur le revenu global dans la limite de 10 700€ par an, l'excédent reportable dix ans sur les revenus fonciers ; le bien doit rester loué jusqu'au 31 décembre de la troisième année suivant l'imputation | CGI 156, I, 3° ; `locatif-nu.md` A.2 |
| Limite majorée | 21 400€ pour des travaux de rénovation énergétique faisant passer le bien de la classe E, F ou G à A à D, payés jusqu'au 31/12/2027 | `fiscalite-2027.md` § 2 |

### A.2 Location meublée

| Règle | Valeur | Source |
|---|---|---|
| Micro-BIC | Aucune charge déductible ; abattement de 50% | `lmnp.md` A.1 |
| Entretien et réparation au réel | Charges de l'exercice : dépenses qui « n'ont d'autre objet que de maintenir un élément de l'actif en état » | BOI-BIC-CHG-20-20-20 § 60 et 140, https://bofip.impots.gouv.fr/node/2775 (12/09/2012) |
| Dépenses à immobiliser | Dépenses qui prolongent notablement la durée probable d'utilisation ou augmentent la valeur d'un élément d'actif : non déductibles immédiatement, elles « ouvrent droit à amortissement » | BOI-BIC-CHG-20-20-20 § 10, 60 et 240 |
| Remplacement d'un composant | « Les remplacements d'éléments significatifs indispensables au fonctionnement doivent être immobilisés » ; la valeur nette du composant remplacé passe en charge. Un remplacement non significatif peut être passé en charge | BOI-BIC-CHG-20-20-20 § 150 ; BOI-BIC-CHG-20-20-10 § 240 à 260 (CGI, ann. II, art. 15 bis) |
| Programmes pluriannuels de gros entretien | Composant distinct ou provision, au choix ; fiscalement, « ces dépenses d'entretien doivent demeurer des charges » | BOI-BIC-CHG-20-20-20 § 260 à 280 |
| Seuil de 500€ hors taxes | Tolérance limitée aux petits matériels et outillages, au petit mobilier de bureau et aux logiciels ; exclut l'équipement initial et le renouvellement complet du mobilier. Ne vise pas les travaux sur l'immeuble | BOI-BIC-CHG-20-30-10 § 20 à 40, https://bofip.impots.gouv.fr/doctrine/BOI-BIC-CHG-20-30-10 (01/03/2017) |
| Durée d'amortissement | Durée normale d'utilisation selon les usages. Taux usuels, « à titre purement indicatif » : maisons d'habitation ordinaires 1 à 2% ; agencements et installations 5 à 10% ; mobilier 10% | CGI 39, 1, 2° ; BOI-BIC-AMT-10-40-30, https://bofip.impots.gouv.fr/doctrine/BOI-BIC-AMT-10-40-30 (23/09/2013) |
| Plafond à partir de 2027 | « L'amortissement de ces locaux est admis en déduction dans la limite du taux de 2,5% », 10 000€ par an et par foyer fiscal ; meublé de tourisme 1,5% et 5 000€. Le texte ne dit pas si les travaux faits après l'achat entrent dans « ces locaux » | LF 2027, art. 17, II, A (CGI 39 C, I, 2), https://www.conseil-constitutionnel.fr/sites/default/files/2026-12/2026_919_dc_saisine-pm.pdf ; `fiscalite-2027.md`, point 3 |
| Amortissement et déficit | L'amortissement ne peut créer ou aggraver un déficit ; non déduit, il est perdu à partir de 2027 | CGI 39 C, II ; `lmnp.md` A.2 |

### A.3 Résidence principale

| Règle | Valeur | Source |
|---|---|---|
| Impôt sur le revenu | Aucun revenu imposable, aucune déduction des travaux | CGI 28 et 31 (revenus fonciers seulement) |
| Plus-value | Exonérée | CGI 150 U, II, 1° ; https://www.service-public.gouv.fr/particuliers/vosdroits/F10864 ; `acheter-residence-principale.md` |

### A.4 Plus-value (biens autres que la résidence principale)

Source pour toute la section, sauf mention : BOI-RFPI-PVI-20-10-20-20, https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-PVI-20-10-20-20 (20/12/2013), commentaire de CGI 150 VB, II, 4°.

| Règle | Valeur |
|---|---|
| Travaux retenus | Construction, reconstruction, agrandissement, amélioration (§ 100 et 130), réalisés par une entreprise (§ 220), payés par le cédant (§ 330), justifiés par les factures (§ 340) |
| Travaux exclus | « Les dépenses d'entretien et de réparation, y compris les grosses réparations » (§ 160) |
| Forfait | 15% du prix d'acquisition, pour un immeuble bâti détenu depuis plus de cinq ans (§ 110, 370, 390), sans justifier ni la réalité ni le montant des travaux ; l'administration ne recherche pas s'ils ont déjà été pris en compte pour l'impôt sur le revenu (§ 350) |
| Assiette du forfait | Le prix effectivement acquitté par le cédant (§ 400) |
| Non-cumul | Montant réel ou forfait, l'un ou l'autre (§ 100) |
| Dépenses déjà déduites | Exclues : dépenses déduites du revenu global ou d'un revenu catégoriel, ou comprises dans la base d'une réduction ou d'un crédit d'impôt (§ 240). Concerne surtout les dépenses d'amélioration déductibles des revenus fonciers (§ 250) |
| Micro-foncier | Une dépense d'amélioration payée une année couverte par le micro-foncier est réputée déduite et ne majore pas le prix ; les dépenses de construction ou d'agrandissement le majorent quel que soit le régime (§ 280 à 320) |
| Déficit foncier | Seules les dépenses dont l'imputation n'a pu être opérée à cause de la limite de 10 700€ peuvent être retenues, sur justification (§ 270) |
| Dépenses amorties | Les dépenses déduites par voie d'amortissement « doivent normalement être exclues » ; tempérament pour les travaux postérieurs à la première location, retenus diminués des amortissements déduits. Le texte vise les dispositifs Périssol, Besson et Robien, pas le LMNP (§ 260) |
| LMNP | Prix d'acquisition minoré des amortissements déduits au titre de l'article 39 C, pour les cessions depuis le 15/02/2025, quelle que soit la date de mise en location : `lmnp.md` A.3 ; réponse ministérielle à la question écrite n° 10097, JO du 24/03/2026, https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE10097.pdf (« l'ensemble des amortissements déduits en application de l'article 39 C du code général des impôts (CGI) pendant la période de location du bien cédé seront pris en compte ») |
| LMNP : exception des travaux | La minoration s'applique « à l'exception de ceux de ces amortissements constitutifs de dépenses prises en compte pour la détermination de l'impôt sur le revenu en application de la première phrase du 4° du II du présent article » : les dépenses de construction, de reconstruction, d'agrandissement ou d'amélioration. L'amortissement d'une réparation immobilisée, exclue du 4° (§ 160), reste réintégré. CGI 150 VB, III, texte adopté de l'art. 84 de la LF 2025 : https://www.senat.fr/leg/tas24-048.html ; même lecture : rapport Sénat n° 156, tome II, https://www.senat.fr/rap/l26-156-21/l26-156-21_mono.html. La réponse n° 10097 ne rappelle pas cette exception |

## B. Conventions du simulateur

1. **Forme.** Une dépense annuelle par bien, saisie en euros de l'année de départ, indexée sur l'inflation et payée par douzièmes, comme les charges du propriétaire (`acheter-residence-principale.md` B.9 ; `rester-locataire.md` B.3). Gros travaux de l'année `a` = montant saisi × produit des `(1 + inflation)` des années 0 à `n − 1`, avec `n = a − année de départ`. Ils sont payés du 1er janvier de l'année d'achat jusqu'à la revente.
2. **Valeur par défaut.** 25€ par m² et par an × surface du bien (`hypotheses-marche.md` B.4). La surface vient de la saisie, ou du prix divisé par le prix au m² de la ville type ; sans l'une ni l'autre, la saisie demande le montant au lieu de le deviner.
3. **Pourquoi par m² et chaque année.** Le prix au m² varie de un à plusieurs fois entre les villes types, le coût des travaux beaucoup moins : un pourcentage du prix surestimerait les travaux d'un bien cher et les sous-estimerait pour un bien bon marché. Une dépense ponctuelle tous les N ans ferait dépendre le déficit foncier, le plafond LMNP et le résultat à l'horizon du choix de N et de l'année de la première dépense ; la dépense annuelle lisse ces effets. Ce n'est pas une provision comptable, non déductible : le modèle suppose que la somme est payée chaque année.
4. **Nature.** Entretien, réparation et amélioration de l'existant : toiture, ravalement, chauffage, cuisine, salle d'eau, travaux de copropriété votés hors budget. Jamais d'agrandissement ni de construction : aucune part non déductible. Distincts de l'entretien saisi, qui couvre le petit entretien courant, et de la cotisation au fonds de travaux, comprise dans la copropriété (loi n° 65-557 du 10/07/1965, art. 14-2-1).
5. **Valeur du bien.** Inchangée. La hausse des prix immobiliers vient des indices Notaires-Insee, estimés par une méthode hédonique à qualité constante (Insee Méthodes n° 128, https://www.insee.fr/fr/information/2569926) : la dépense maintient le bien dans l'état que suppose cette hausse.
6. **Résidence principale.** Les gros travaux s'ajoutent aux charges du propriétaire et au coût du logement. Aucun effet fiscal.
7. **Location nue, réel.** Les gros travaux de l'année s'ajoutent aux autres charges (`locatif-nu.md` B.6). Ils entrent dans la part « autres » d'un déficit, imputable sur le revenu global dans la limite de 10 700€ ; la reprise en cas de revente sous trois ans suit `locatif-nu.md` B.9. La limite de 21 400€ n'est pas appliquée.
8. **Micro-foncier et micro-BIC.** Aucun effet sur le revenu imposable. Le choix du régime par défaut (`locatif-nu.md` B.8, `lmnp.md` B.9) en tient compte, puisque les gros travaux sont payés sous tous les régimes.
9. **LMNP réel.** Les gros travaux de l'année `y` forment une tranche immobilisée, jamais une charge. Dotation de la tranche l'année `a > y` = min(taux × tranche ; tranche − dotations précédentes de la tranche), taux de 2,5%, 1,5% pour un meublé de tourisme, sans part de terrain. Première dotation l'année qui suit le paiement. Les dotations des tranches s'ajoutent aux dotations des locaux du bien et entrent dans le plafond comme elles (`lmnp.md` B.6 et B.7) : même proportion d'admission, même perte si elles ne sont pas déduites.
10. **Plus-value, location nue.** Aucun montant réel de travaux n'est retenu : déduits au réel (A.4, § 240), réputés déduits au micro-foncier (§ 300). Le prix d'acquisition majoré de `locatif-nu.md` B.9 est inchangé : forfait de 15% si la détention dépasse 5 ans, rien sinon.
11. **Plus-value, LMNP.** Les tranches immobilisées ne majorent pas le prix d'acquisition (principe du § 260 : dépenses amorties exclues). Leurs amortissements déduits comptent dans les amortissements des locaux déduits qui minorent le prix (`lmnp.md` B.10) : les gros travaux du simulateur maintiennent le bien en état sans en changer la valeur (B.5), ce qui est la définition de la réparation (A.4, § 160) et non de l'amélioration, donc l'exception du III de l'article 150 VB ne les vise pas (ADR 0018). Le forfait de 15% reste calculé sur le prix avant minoration.
12. **Faits et trajectoire.** Chaque bien porte les gros travaux de la première année ; chaque point de trajectoire porte les gros travaux payés dans l'année.

### Exemples chiffrés

Hypothèses communes : achat le 1er janvier de l'année de départ `a0`, bien de 50 m² à 200 000€, frais de notaire 16 000€, gros travaux par défaut 25€ × 50 = 1 250€, inflation 2% chaque année, tranche marginale 30%, une personne. Gros travaux : 1 250,00€ en `a0`, 1 275,00€ en `a0 + 1`, 1 300,50€ en `a0 + 2`. Les montants de l'année `a0 + 2` ci-dessous sont donnés déjà indexés. Aucun arrondi intermédiaire ; arrondi au centime à l'affichage (ADR 0014).

**Exemple 1 : location nue, année `a0 + 2`.** Loyer 850€ par mois, vacance 5%, gestion 10%, taxe foncière 1 200€, copropriété 1 200€ dont 600€ récupérables, entretien 300€, assurance propriétaire non occupant 150€. Taux d'imposition d'un revenu foncier = 30% × (1 − 6,8%) + 17,2% = 45,16%.

| Poste | Intérêts 4 500€ | Intérêts 5 500€ |
|---|---|---|
| Recettes = 12 × 850 × 95% | 9 690,00 | 9 690,00 |
| Autres charges hors gros travaux = 1 200 + 1 200 − 570 + 300 + 150 + 969 + 20 | 3 269,00 | 3 269,00 |
| Résultat sans gros travaux | 1 921,00 | 921,00 |
| Impôt sans gros travaux | 867,52 | 415,92 |
| Résultat avec gros travaux (1 300,50) | 620,50 | −379,50 |
| Déficit | 0 | 379,50, part « intérêts » nulle (recettes ≥ intérêts), imputé sur le revenu global |
| Impôt avec gros travaux | 280,22 | −113,85 (= −379,50 × 30%) |
| Économie d'impôt | 587,31 (= 1 300,50 × 45,16%) | 529,77 |
| Coût net des gros travaux | 713,19 | 770,73 |

Le déficit imputé sur le revenu global n'économise que l'impôt sur le revenu (30%), pas les prélèvements sociaux. Au micro-foncier, le revenu imposable vaut 70% × 9 690 = 6 783,00€ et l'impôt 3 063,20€ dans les deux cas : les gros travaux ne changent rien.

**Exemple 2 : LMNP réel, année `a0 + 2`.** Même bien, loué meublé : loyer 1 200€ et charges récupérées 50€ par mois, vacance 5%, gestion 10% du loyer encaissé, intérêts 4 500€, assurance emprunteur 300€, mêmes charges du propriétaire, part du terrain 20%, mobilier 5 000€ sur 10 ans. Taux d'imposition = 30% × (1 − 6,8%) + 18,6% = 46,56%.

| Poste | Montant |
|---|---|
| Recettes R = 12 × (1 200 + 50) × 95% | 14 250,00 |
| Charges C = 4 500 + 300 + 1 200 + 1 200 + 300 + 150 + 1 368 | 9 018,00 |
| R − C | 5 232,00 |
| Dotation des locaux = 2,5% × (200 000 + 16 000) × 80% | 4 320,00 |
| Dotation de la tranche `a0` = 2,5% × 1 250 | 31,25 |
| Dotation de la tranche `a0 + 1` = 2,5% × 1 275 | 31,875 (affiché 31,88) |
| Tranche `a0 + 2` (1 300,50) | 0 : première dotation en `a0 + 3` |
| Locaux = 4 320 + 31,25 + 31,875, sous 10 000€ | 4 383,125 (affiché 4 383,13) |
| Amortissements disponibles A = locaux + mobilier 500 | 4 883,125 (affiché 4 883,13) |
| Amortissements déduits D = min(A ; R − C) | 4 883,125 (affiché 4 883,13) |
| Résultat = R − C − D | 348,875 (affiché 348,88) |
| Impôt = 348,875 × 46,56% | 162,44 |

Les 1 300,50€ de l'année sont payés sans déduction cette année-là. Au micro-BIC, rien ne change.

**Exemple 3 : plus-value, revente à l'horizon.** Valeur du bien 300 000€, frais de revente 6% : prix de cession net 282 000,00€. Frais d'acquisition retenus = max(7,5% × 200 000 ; 16 000) = 16 000€. Abattements pour 10 ans de détention : 30% (impôt sur le revenu), 8,25% (prélèvements sociaux).

| Cas | Prix d'acquisition majoré | Plus-value | Impôt sur le revenu 19% | Prélèvements sociaux 17,2% | Surtaxe | Total |
|---|---|---|---|---|---|---|
| A. Nu, 10 ans, gros travaux déduits : forfait 15% (30 000) | 246 000,00 | 36 000,00 | 25 200 × 19% = 4 788,00 | 33 030 × 17,2% = 5 681,16 | 0 | 10 469,16 |
| B. Comme A, plus 40 000€ d'agrandissement non déductible (hors modèle) : réel 40 000 > forfait 30 000 | 256 000,00 | 26 000,00 | 18 200 × 19% = 3 458,00 | 23 855 × 17,2% = 4 103,06 | 0 | 7 561,06 |
| C. Nu, 5 ans : pas de forfait, aucun réel retenu | 216 000,00 | 66 000,00 | 66 000 × 19% = 12 540,00 | 66 000 × 17,2% = 11 352,00 | 2% × 66 000 = 1 320,00 | 25 212,00 |
| D. LMNP, 10 ans, 30 000€ d'amortissements des locaux déduits (tranches comprises) : 200 000 − 30 000 + 16 000 + 30 000 | 216 000,00 | 66 000,00 | 46 200 × 19% = 8 778,00 | 60 555 × 17,2% = 10 415,46 | 0 (46 200 ≤ 50 000) | 19 193,46 |

Dans le cas B, cumuler forfait et réel donnerait 286 000€ et une plus-value nulle : c'est interdit. Dans le cas D, les gros travaux payés en dix ans (13 687,15€) ne majorent pas le prix (B.11).

## Points ouverts

1. **Travaux et plafond LMNP** (A.2) : le texte vise « l'amortissement de ces locaux » ; aucun BOFiP ne dit si les travaux faits après l'achat y entrent. Convention prudente : oui, au taux de 2,5% et dans le plafond de 10 000€ (B.9). Autre lecture : amortis sur leur durée propre, hors plafond. À revoir avec le commentaire du BOFiP sur la LF 2027.
2. **Charge ou immobilisation en LMNP** : un ravalement ou un programme de gros entretien peut rester une charge (A.2, § 280). Lus comme des charges, les gros travaux de l'exemple 2 donneraient C = 10 318,50€, R − C = 3 931,50€, des amortissements déduits de 3 931,50€ sur 4 820€ disponibles, un résultat nul et 888,50€ d'amortissements perdus.
3. **Travaux immobilisés et plus-value LMNP** (B.11, ADR 0018) : la règle est tranchée par le texte, la part d'amélioration ne l'est pas. Une vraie dépense mêle réparation (toiture, ravalement) et amélioration (isolation, chauffage central nouveau) ; aucune source ne donne la répartition des 25€ par m². L'impôt de revente est donc un maximum : l'audit du 21/12/2026 chiffre l'écart, si tout était de l'amélioration, à 1 023€ après 10 ans et 2 385€ après 20 ans pour 3 000€ de travaux par an sur un meublé de 200 000€. Saisir la part d'amélioration par bien lèverait la limite.
4. **Déficit foncier non imputé à la revente** (A.4, § 270) : la part de travaux restée en report pourrait majorer le prix ; le simulateur l'ignore, ce qui surestime l'impôt.
5. **Valeur de 25€ par m²** : agrégat national qui inclut le parc social, les résidences secondaires et les rénovations énergétiques aidées ; la surface moyenne est celle des résidences principales. Aucune série propre au parc locatif privé n'a été trouvée.
6. **Indexation** : sur l'inflation, comme les autres charges ; l'indice du coût de la construction (BT01) serait plus proche du coût réel des travaux.
7. **Rénovation énergétique** : la limite de 21 400€ (A.1), les aides (MaPrimeRénov') et le dispositif « Relance logement » (`fiscalite-2027.md` § 2) ne sont pas modélisés.
8. **Glossaire** : « Coût du logement » cite l'entretien sans les gros travaux ; à compléter si les gros travaux deviennent un terme du domaine.
9. **Conseil constitutionnel** : une censure du plafond LMNP (`fiscalite-2027.md`, point 1) changerait B.9.
