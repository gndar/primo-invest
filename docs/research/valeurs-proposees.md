# Valeurs proposées par le formulaire de saisie

État au 22 décembre 2026. Source des valeurs par défaut que le formulaire propose et que le ménage peut modifier. Prix, loyers et taxe foncière par ville : hors périmètre. Frais de revente, vacance, durée du bail, gestion, gros travaux et mobilier : `hypotheses-marche.md` B.4.

Statut de chaque valeur :
- **Lue** : chiffre lu dans la source.
- **Calculée** : obtenue par un calcul, écrit dans la note, à partir de chiffres sourcés.
- **Convention** : choix du simulateur, sans source.
- **Aucune source trouvée** : pas de nombre proposé.

Les sources et les dates ne sont écrites que dans `docs/research/`, pas dans l'application (ADR 0019). `app/test/sources.test.ts` compare les valeurs du code aux tableaux des notes et refuse un champ absent du tableau A.1.

## A. Valeurs retenues

| Champ | Valeur | Unité | Statut | Détail |
|---|---|---|---|---|
| Taux nominal du prêt sur 25 ans, hors assurance | 3,72% | par an | Lue | B.1 |
| Durée du prêt | 25 | ans | Lue | B.1 |
| Assurance emprunteur | 0,21% | du capital emprunté, par an et par personne, quotité 100% | Calculée | B.2 |
| Frais de garantie | 650€ + 1% du montant emprunté | € | Calculée | B.3 |
| Émoluments de formalités et débours | 1 260€ | €, toutes taxes comprises | Calculée, source faible | B.4 |
| Charges de copropriété | 25€ | par m² et par an | Lue, une seule métropole | B.5 |
| Part récupérable des charges de copropriété, en % | aucune source trouvée | | | B.6 |
| Charges locatives payées par un locataire | 13€ | par m² et par an (1,1€ par mois) | Calculée | B.6 |
| Entretien courant, propriétaire occupant | 9€ | par m² et par an | Calculée | B.7 |
| Entretien courant, bailleur | 9€ | par m² et par an | Convention, comme un logement occupé | B.7 |
| Assurance habitation, propriétaire occupant d'un appartement | 325€ | par an, hors taxes | Calculée | B.8 |
| Assurance habitation, locataire d'un appartement | 193€ | par an, hors taxes | Calculée | B.8 |
| Assurance propriétaire non occupant | 191€ | par an, hors taxes | Lue | B.8 |
| Frais de relocation du bailleur | 13€ | par m² à chaque changement de locataire | Calculée, minimum | B.9 |
| Part du terrain dans le prix | 20% | du prix | Lue | B.10 |
| Cotisation foncière des entreprises, location meublée | par ville et par tranche de recettes ; France : 169€, 324€ ou 521€ | par an | Calculée | B.12 |
| Âge de départ à la retraite | 64 | ans | Lue | B.11 |
| Durée de la retraite | 26 | ans | Calculée, lecture d'un graphique | B.11 |

### A.1 Champs du formulaire

Chaque champ qui propose une valeur, sous son libellé dans la saisie. Les montants au m² sont multipliés par la surface du logement.

| Champ | Valeur proposée | Statut | Source |
|---|---|---|---|
| Départ à la retraite | 64 ans | Lue | B.11 |
| Durée de la retraite | 26 ans | Calculée | B.11 |
| Revenu du patrimoine | Rente | Convention | — |
| Placement boursier | PEA, si la retraite commence au moins 5 ans après l'âge actuel | Convention ; délai de 5 ans lu | `rester-locataire.md` B.9, `retraite.md` B.11 |
| Utiliser l'épargne de précaution si l'apport ne suffit pas | Non, tant que le ménage n'a pas répondu | Convention (ADR 0030) | — |
| Départ prévu | Non, tant que le ménage n'a pas répondu | Convention | — |
| Logement plus grand prévu | Non, tant que le ménage n'a pas répondu | Convention | — |
| Surface | Surface du logement à acquérir, si la ville du départ est différente, ou si le prix saisi du logement plus grand est différent | Reprise de la saisie | — |
| Âge au départ | Même calcul que l'âge au déménagement | Convention ; délai de 5 ans lu | `retraite.md` B.11 |
| Âge au déménagement | Âge de départ à la retraite, moins 5 ans avec un PEA, moins 1 an sinon | Convention ; délai de 5 ans lu | `retraite.md` B.11 |
| Prix d'achat | Prix médian de la ville au m², arrondi à 1 000€ | Lue | `villes-types.md` B.2 et C.1 |
| Loyer du même logement | Loyer hors charges de la ville au m², arrondi à 10€ | Calculée | `villes-types.md` B.3 et C.1 |
| Loyer perçu | Même calcul | Calculée | `villes-types.md` B.3 et C.1 |
| Apport | Épargne moins épargne de précaution, moins mobilier si le bien peut être meublé (sauf en « Automatique » quand l'achat serait alors refusé) ; au plus le coût de l'achat. Épargne de précaution utilisable : au moins les frais de notaire et de garantie, dans la limite de l'épargne totale moins le mobilier | Reprise de la saisie | `acheter-residence-principale.md` B.5 et B.14 ; mobilier : `hypotheses-marche.md` B.4 |
| Charges du locataire | (13€ par m² + 193€) / 12 | Calculée | B.6 et B.8 |
| Taxe foncière | Moyenne de l'intercommunalité au m², plus la taxe d'ordures ménagères de la ville au m² ; total arrondi à 10€ | Lue ; taxe d'ordures ménagères estimée | `villes-types.md` B.4, B.5 et C.1 |
| Copropriété | 25€ par m² | Lue | B.5 |
| Entretien | 9€ par m² | Calculée ; convention pour un bailleur | B.7 |
| Assurance habitation | 325€ | Calculée | B.8 |
| Taux du prêt | 3,72% | Lue | B.1 |
| Durée du prêt | 25 ans | Lue | B.1 |
| Assurance emprunteur | 0,21% | Calculée | B.2 |
| Frais de garantie | 650€ + 1% de l'emprunt, 0€ sans emprunt | Calculée | B.3 |
| Formalités du notaire | 1 260€ | Calculée, source faible | B.4 |
| Attente avant un achat différé | 3 ans | Convention | — |
| Taux d'un achat différé | Taux du prêt | Convention | — |
| Charges récupérables | 13€ par m², taxe d'ordures ménagères comprise, au plus la copropriété | Calculée | B.6 |
| Assurance du bailleur | 191€ | Lue | B.8 |
| Frais à chaque locataire | 13€ par m² | Calculée, minimum | B.9 |
| Durée d'un bail | 2 ans | Calculée | `hypotheses-marche.md` B.4 |
| Nom | « Bien locatif » et son rang | Convention | — |
| Régime fiscal | Automatique : le plus avantageux par scénario | Convention | ADR 0016 et 0019 |
| Cotisation foncière (CFE) | Montant de la ville selon les recettes du bien | Calculée | B.12 |
| Part du terrain | 20% | Lue | B.10 |

## B. Sources et passage au nombre

### B.1 Prêt

| Donnée | Valeur | Source |
|---|---|---|
| Taux moyen des prêts à taux fixe, novembre 2026 | 3,44% sur 15 ans ; 3,69% sur 20 ans ; **3,72% sur 25 ans** ; 3,66% toutes durées. Taux nominaux, hors assurance et coût des sûretés | L'Observatoire Crédit Logement / CSA, tableau de bord mensuel, novembre 2026 : https://lobservatoire.creditlogement.fr/publications/analyse-marche-immobilier-novembre-2026/ (PDF lu dans l'archive https://lobservatoire.creditlogement.fr/wp-content/uploads/sites/2/2026/12/Dossier_L_Obs_Cred_Log_Novembre_2026.zip) |
| Taux sur 25 ans, mois précédents | 3,25% en décembre 2025 ; 3,30% en juin 2026 ; 3,45% en septembre 2026 | Même tableau |
| Durée | 25 ans au plus (300 mois) | Décision D-HCSF-2021-7 : `acheter-residence-principale.md` A.4 et B.8 |

Le taux a pris 0,27 point entre septembre et novembre : c'est la valeur de cette note qui vieillit le plus vite.

### B.2 Assurance emprunteur

Source : CCSF, « Bilan de l'assurance emprunteur 2023 », p. 40, « Exemples de tarifs annuels 2023 », adopté le 12/12/2023, https://www.banque-france.fr/system/files/import/ccsf/medias/documents/bilan_ae_2023.pdf. Tarifs moyens pour 100 000€ empruntés, garanties décès, invalidité et incapacité.

| Profil, prêt sur 25 ans | Contrat de la banque | Contrat externe |
|---|---|---|
| 35 ans, salarié non cadre, non-fumeur | 213,65€ | 150,86€ |
| 30 ans, ouvrier du bâtiment, non-fumeur | 198,66€ | 184,06€ |

Calcul : 213,65 / 100 000 = 0,21%. Le contrat de la banque est retenu parce qu'il couvre environ 72% des emprunteurs en 2023 (même rapport, repris des extraits de recherche). Un contrat externe donne 0,15%. Ce sont des profils types, pas une moyenne du marché ; aucun taux moyen publié n'a été trouvé.

### B.3 Frais de garantie

Source : Crédit Logement, simulateur officiel, https://www.creditlogement.fr/particuliers/simulateur-frais-de-garantie/, interrogé le 21/12/2026. Hypothèses : résidence principale, acquisition, un prêt classique, formule Classic, DPE non communiqué. Crédit Logement ne publie pas de grille.

| Montant emprunté | Commission | Fonds mutuel de garantie | Total payé au départ | Règle 650€ + 1% | Écart |
|---|---|---|---|---|---|
| 100 000€ | 500€ | 1 120€ | 1 620€ | 1 650€ | +30€ |
| 150 000€ | 650€ | 1 565€ | 2 215€ | 2 150€ | −65€ |
| 200 000€ | 650€ | 2 010€ | 2 660€ | 2 650€ | −10€ |
| 250 000€ | 650€ | 2 455€ | 3 105€ | 3 150€ | +45€ |
| 300 000€ | 750€ | 2 900€ | 3 650€ | 3 650€ | 0€ |
| 400 000€ | 850€ | 3 790€ | 4 640€ | 4 650€ | +10€ |

- La règle est un ajustement sur ces montants, pas un barème de l'organisme. Entre 100 000€ et 400 000€, l'écart reste sous 70€. À 50 000€ elle surestime de 225€, à 500 000€ de 120€.
- Résidence locative : 100 à 150€ de plus (2 790€ pour 200 000€ empruntés).
- Une partie du fonds est rendue en fin de prêt (1 415€ simulés pour 200 000€, sans engagement). Le moteur ne la modélise pas : hypothèse prudente.
- L'emprunt comprend la garantie (`acheter-residence-principale.md` B.5). Avec `E` = prix + frais de notaire − apport : garantie = (650 + 1% × `E`) / 0,99.

### B.4 Émoluments de formalités et débours

Aucune moyenne officielle trouvée. Seul exemple détaillé lu : office 1512 Notaires à Orléans, « Informations pratiques », https://www.1512.notaires.fr/informations-pratiques/, provision pour un appartement de 200 000€ au 01/01/2019 (calcul notafrais.com) : taxes 12 400€, débours 300€, émoluments 2 833€.

1. Émolument proportionnel sur 200 000€ au tarif de 2019 : 2 033€ hors taxes (chiffre repris d'extraits de recherche).
2. Émoluments de formalités : 2 833 − 2 033 = 800€ hors taxes, soit 960€ avec la TVA de 20%.
3. Total : 960 + 300 = **1 260€**.

Lecture hors taxes vérifiée par les taxes : 5,80665% × 200 000 + 0,10% × 200 000 + 20% × 2 833 = 12 380€, proche des 12 400€ annoncés. Ordre de grandeur voisin : 1 000€ + 400€ « en moyenne » selon PAP (https://www.pap.fr/calcul-frais-notaire, accès refusé, repris des extraits de recherche).

### B.5 Charges de copropriété

| Donnée | Valeur | Source |
|---|---|---|
| Charges courantes, médiane, exercice 2024 | **25,38€ par m² et par an** ; la moitié des copropriétés entre 19€ et 36€ | ADIL 13, Observatoire des charges de copropriété 2026, 1 546 copropriétés de Marseille, Aix-en-Provence, La Ciotat et Salon-de-Provence : https://www.anil.org/fileadmin/Sites/ADIL_13/etudes/O2C_ADIL13_2026_Publication.pdf (novembre 2026) |
| Selon la construction | 25,18€ avant 1949 ; 28,64€ de 1949 à 1974 ; 26,59€ de 1975 à 2000 ; 24,14€ depuis 2001 | Même source |
| Moyenne nationale par lot, 2025 | 1 488€ (Île-de-France 2 041€, Bretagne 1 010€) | Foncia, Observatoire des charges 2026, 51 000 copropriétés : https://monimmeuble.com/actualite/charges-de-copropriete-08-en-2025-selon-foncia (étude non consultée directement) |

Valeur retenue : 25€, arrondi de la médiane. Aucune médiane nationale par m² issue d'une source publique n'a été trouvée. L'écart régional de Foncia montre que 25€ est trop bas en Île-de-France. Hors travaux exceptionnels, donc sans double compte avec les gros travaux.

### B.6 Charges payées par le locataire

**Part récupérable en % : aucune source trouvée.** La liste légale est fixée par le décret n° 87-713 du 26/08/1987, sans pourcentage global. Seule borne calculable (ADIL 13, médianes 2024) : syndic 4,62€ et assurance 2,99€ par m² ne sont pas récupérables, soit 30% de 25,38€ ; la part récupérable est donc au plus d'environ 70%.

**Montant en euros.** Source : ANIL, étude sur le parc locatif des Trente Glorieuses, mars 2024, données 2022 des observatoires locaux des loyers, p. 19 et 25 : https://www.aguram.org/wp-content/uploads/2024/04/Anil-mars-2024.pdf. Provisions pour charges, taxe d'enlèvement des ordures ménagères comprise quand elle est facturée.

| Construction | Charges médianes par mois | Loyer médian | Loyer médian par m² | Charges par m² et par mois | Logements |
|---|---|---|---|---|---|
| Avant 1946 | 37€ | 563€ | 11,9€ | 0,78€ | 64 358 |
| 1946-1970 | 72€ | 600€ | 10,5€ | 1,26€ | 46 241 |
| 1971-1990 | 79€ | 590€ | 11,5€ | 1,54€ | 44 304 |
| 1991-2005 | 58€ | 617€ | 12,2€ | 1,15€ | 51 023 |
| Après 2005 | 61€ | 648€ | 11,5€ | 1,08€ | 119 824 |

Calcul : charges / (loyer / loyer par m²), puis moyenne pondérée par le nombre de logements = 1,12€ par m² et par mois, soit 13,4€ par an, arrondi à **13€**. C'est un rapport de médianes, donc une approximation. Les maisons, aux charges deux fois plus faibles que les appartements, sont comprises : la valeur est plutôt basse pour un appartement. Euros de 2022, non revalorisés.

Autre repère, plus ancien : 24,5€ par m² et par an à Paris et en petite couronne en 2009 (OLAP pour la DRIHL, 2011, https://www.drihl.ile-de-france.developpement-durable.gouv.fr/IMG/pdf/rapport_charges-2011_drihl_0_0.pdf).

Usage possible pour un bien loué : saisir 13€ par m² comme montant récupérable, plafonné aux charges de copropriété. La taxe d'ordures ménagères y est comprise ; le bailleur la paie avec sa taxe foncière (`villes-types.md` B.5). Rapporté à 25€, cela fait environ la moitié, mais les deux sources n'ont ni le même périmètre ni la même année, et la taxe d'ordures ménagères n'est pas une charge de copropriété : ce rapport n'est pas une part sourcée.

### B.7 Entretien courant

Source : SDES, Rapport du compte du logement 2025, chapitre 3, septembre 2026, https://www.statistiques.developpement-durable.gouv.fr/rapport-du-compte-du-logement-2025. « Petits travaux d'entretien-amélioration effectués dans le logement » (peinture, plomberie, sols) : 32,4 milliards d'euros en 2025, pour 38,5 millions de logements ordinaires. Surface moyenne : 92,5 m², Insee Première n° 2090 (`hypotheses-marche.md` B.4).

Calcul : 32,4 × 10⁹ / (38,5 × 10⁶ × 92,5) = 9,10€ par m² et par an, arrondi à **9€**. Même méthode que les gros travaux.

- **Pas de double compte.** Le SDES oppose ces petits travaux aux gros travaux (67 milliards, comptés en investissement) et les sépare de l'entretien des parties communes.
- **Occupants seulement.** Le chiffre couvre les dépenses des occupants, locataires compris. Il ne permet pas de séparer propriétaires et locataires.
- **Bailleur : aucune source trouvée.** Le SDES exclut de ce poste les petits travaux payés par les bailleurs et n'en donne pas le montant dans les pages lues. Le formulaire reprend 9€ par convention (ADR 0019) : ce n'est pas une valeur sourcée.

### B.8 Assurances habitation

| Donnée | Valeur, hors taxes | Source |
|---|---|---|
| Prime moyenne 2025, contrats occupants | 351€ (+7,9% sur un an), locataires et maisons compris | France Assureurs, « L'assurance habitation en 2025 » : https://www.franceassureurs.fr/wp-content/uploads/lassurance-habitation-en-2025.pdf (2026) |
| Prime moyenne 2025, contrats non occupants | **191€** (+8,1%) | Même source |
| Prime moyenne 2024 d'un appartement | Propriétaire 301€ ; locataire 179€ | France Assureurs, cité par https://moneyvox.fr/assurance/actualites/104763/ces-statistiques-a-connaitre-pour-payer-moins-cher-votre-assurance-habitation (tableau d'origine non consulté) |

Calcul pour 2025 : 301 × 1,079 = **325€** ; 179 × 1,079 = **193€**. La hausse moyenne des contrats occupants est appliquée aux deux. Pour une maison, 351€ est un plancher.

Les primes sont hors taxes : le montant payé est plus élevé. Aucune moyenne toutes taxes comprises trouvée. L'assurance du locataire est à ajouter aux charges locatives (`acheter-residence-principale.md`, point ouvert 6).

### B.9 Frais de relocation

Source : ADIL 44, « Plafonnement des frais de location des agences immobilières : nouveautés 2026 », 27/02/2026, https://www.anil.org/adil-44/les-info-semaines-de-ladil/270226-plafonnement-des-frais-de-location-des-agences-immobilieres-nouveautes-2026/. Loi n° 89-462, art. 5 ; décret n° 2014-890 du 01/08/2014 ; arrêtés du 17/07/2025 et du 13/11/2025.

| Zone | Visite, dossier, bail | État des lieux d'entrée | Total par m² |
|---|---|---|---|
| Très tendue | 12,10€ | 3,03€ | 15,13€ |
| Tendue | 10,09€ | 3,03€ | **13,12€** |
| Reste du territoire | 8,07€ | 3,03€ | 11,10€ |

Ces plafonds protègent le locataire, pas le bailleur : le locataire paie au plus la moitié, dans la limite du plafond. La part du bailleur est donc au moins égale à celle du locataire et n'a pas de plafond. Quand l'agence facture au locataire le plafond, le bailleur paie au moins autant. Valeur retenue : zone tendue, arrondie à 13€. Si la ville est connue, prendre la ligne de sa zone.

- L'état des lieux de sortie et l'entremise s'ajoutent, à la charge du seul bailleur : aucun montant sourcé.
- Un bailleur qui reloue sans agence saisit 0€.
- Aucun arrêté pour 2027 trouvé au 21/12/2026.

### B.10 Part du terrain

La valeur du terrain est estimée forfaitairement à 20% du prix d'acquisition pour l'amortissement en location nue du dispositif Jeanbrun : CGI 31, I, 1° ; loi n° 2026-103 du 19/02/2026, art. 47 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F39735 (vérifié le 20/11/2026). Le Sénat et le Gouvernement utilisent le même taux pour la location meublée (`fiscalite-2027.md` § 1.1).

Ce forfait ne vaut pas pour la LMNP : le loueur ventile lui-même le prix entre terrain et construction, sous sa responsabilité (BOFiP, repris des extraits de recherche). Dans une ville chère, la part réelle peut dépasser 20%.

### B.11 Retraite

| Donnée | Valeur | Source |
|---|---|---|
| Âge légal, personnes nées à partir du 01/01/1969 | **64 ans** | https://www.service-public.gouv.fr/particuliers/vosdroits/F14043 (vérifié le 14/08/2026) |
| Durée de retraite projetée par génération | Environ 25 ans pour la génération 1990, 25,5 ans pour 1995, 26 ans pour 2000 | COR, rapport annuel, juin 2026, figure 3.6, p. 139 : https://www.cor-retraites.fr/sites/default/files/2026-07/RA_2026_def.pdf (lu sur le graphique) |
| Durée en part de la vie totale | Environ 28% pour les mêmes générations | Même figure |
| Espérance de vie à 65 ans en 2025 | Femmes 23,6 ans ; hommes 20,0 ans (provisoire) | Insee, https://www.insee.fr/fr/statistiques/2416631 (13/01/2026) |

Calcul pour la génération 1995 : 25,5 / 28,25% ≈ 90 ans de vie totale ; 90 − 64 = **26 ans**. Les chiffres de l'Insee décrivent la mortalité de 2025 et sous-estiment la durée de vie d'un trentenaire ; ceux du COR intègrent les gains projetés.

C'est une moyenne : environ la moitié des ménages vivra plus longtemps, et une femme en moyenne plus qu'un homme. Un ménage prudent saisit une durée plus longue.

### B.12 Cotisation foncière des entreprises

Estimation de la cotisation minimum, celle que paie un bien loué à l'année (`lmnp.md` A.5). Aucune statistique sur les seuls loueurs en meublé n'a été trouvée.

Sources, DGFiP : bases minimum appliquées en 2025 par commune, fichier de recensement des éléments d'imposition (REI) 2025, variables `BAMINTCT1` à `BAMINTCT3`, https://data.economie.gouv.fr/explore/dataset/impots-locaux-fichier-de-recensement-des-elements-dimposition-a-la-fiscalite-dir/ ; taux global de CFE 2025 hors zone d'activité, « Fiscalité locale des professionnels », variable `taux_global_cfe_hz`, https://data.economie.gouv.fr/explore/dataset/fiscalite-locale-des-entreprises/. Revalorisation des bases : BOI-IF-CFE-20-20-40-10 § 150.

Calcul : base minimum 2025 × 1,0297 (revalorisation légale de 2025 à 2027 : plafond de la deuxième tranche passé de 1 179€ à 1 214€) × taux global 2025 × 1,01 (frais de gestion).

| Ville | Taux global 2025 | Jusqu'à 10 000€ | De 10 000 à 32 600€ | De 32 600 à 100 000€ |
|---|---|---|---|---|
| Paris | 17,83% | 77€ | 77€ | 77€ |
| Marseille | 34,11% | 208€ | 415€ | 734€ |
| Toulouse | 39,50% | 242€ | 484€ | 783€ |
| Lyon | 30,65% | 188€ | 376€ | 677€ |
| Nice | 30,08% | 180€ | 360€ | 756€ |
| Nantes | 32,86% | 200€ | 399€ | 672€ |
| Montpellier | 38,70% | 211€ | 369€ | 510€ |
| Bordeaux | 37,45% | 229€ | 459€ | 916€ |
| Lille | 34,63% | 209€ | 418€ | 586€ |
| Rennes | 29,27% | 179€ | 359€ | 687€ |
| Reims | 25,21% | 152€ | 304€ | 513€ |
| Toulon | 37,06% | 227€ | 454€ | 636€ |
| Strasbourg | 27,67% | 168€ | 336€ | 703€ |
| **France, médiane** | — | **169€** | **324€** | **521€** |
| France, moitié centrale | — | 149 à 199€ | 270 à 376€ | 389 à 672€ |

- La colonne se choisit d'après les recettes annuelles de tous les meublés du ménage (loyers et charges récupérées, vacance déduite). Le formulaire prend les recettes du seul bien saisi, comme s'il était le seul meublé (ADR 0021). Au-delà de 100 000€, il ne propose rien et demande le montant. Sous 5 000€, la cotisation n'est pas due et le moteur l'annule lui-même.
- France : médiane des communes pondérée par le nombre d'établissements soumis à la base minimum dans la tranche, toutes activités confondues (418 316, 833 693 et 849 918 établissements).
- Les taux et bases votés pour 2026 et 2027 ne sont pas pris en compte. L'avis d'imposition ou le service des impôts des entreprises donne le montant exact.
- Meublé de tourisme : la valeur locative peut dépasser la base minimum ; l'estimation est alors trop basse.
- Hors des villes du tableau, proposer la médiane nationale en la nommant comme telle.

## Points ouverts

1. **Sans source** : part récupérable en %, entretien courant payé par un bailleur, état des lieux de sortie, primes d'assurance toutes taxes comprises. Le tableau A.1 nomme les conventions.
2. **Biais entre acheter et louer** : les 9€ d'entretien courant mélangent propriétaires et locataires. Les appliquer au seul acheteur suppose qu'un locataire ne dépense rien en petit entretien.
3. **Source faible** : formalités et débours (B.4) reposent sur un exemple de 2019.
4. **Copropriété** : une seule métropole. À remplacer par ville si une source par ville existe.
5. **Années mélangées** : charges locatives de 2022, copropriété de 2024, assurance emprunteur de 2023. Aucune revalorisation appliquée, sauf B.8.
6. **Mise à jour** : le taux du prêt change chaque mois, les plafonds de location et les primes chaque année. Mettre à jour la note et le code ensemble.

Sources non consultées directement : étude Foncia, tableau 2024 de France Assureurs par type de logement, page PAP, BOFiP sur la ventilation du terrain, textes sur Légifrance (décrets, arrêtés, CGI).
