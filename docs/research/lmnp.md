# Locataire + biens locatifs en location meublée : micro-BIC, LMNP réel, plafond d'amortissement par foyer

État au 21 décembre 2026. Complète `fiscalite-2027.md` (§ 1 et 3) et `locatif-nu.md`. Les règles de la loi de finances pour 2027 (LF 2027, art. 17, adoptée définitivement le 18/12/2026, non promulguée) s'appliquent à toutes les années simulées (ADR 0007). Les points ouverts de `fiscalite-2027.md` ont été revérifiés le 21/12/2026 (texte définitif du Sénat, Conseil constitutionnel, FAQ LMNP de la DGFiP, impots.gouv, service-public). Ceux qui restent ouverts sont listés en fin de note.

La partie A rassemble les règles de droit, la partie B les conventions de modèle. L'oracle (`oracle/oracle/meuble.py`) et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 Micro-BIC (location meublée non professionnelle)

| Règle | Valeur | Source |
|---|---|---|
| Seuil | 83 600€ de recettes annuelles du foyer, meublé de longue durée et meublé de tourisme classé, toutes locations meublées globalisées | CGI 50-0 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F32744 (vérifiée le 15/04/2026) ; FAQ LMNP de la DGFiP, mars 2026 : https://www.impots.gouv.fr/sites/default/files/media/1_metier/5_international/actualite/faq-lmnp-03_2026.pdf (« vous devez globaliser l'ensemble des recettes réalisées par toutes vos locations meublées ») |
| Dépassement du seuil | Le micro-BIC s'applique l'année N si les recettes de N − 1 ou de N − 2 ne dépassent pas le seuil : le réel n'est obligatoire qu'après deux années consécutives de dépassement | FAQ LMNP de la DGFiP (« Le passage au régime Réel ne devient obligatoire que si vous dépassez les seuils pendant deux années consécutives ») ; CGI 50-0 |
| Abattement | 50% des recettes, au minimum 305€ | CGI 50-0 ; https://www.impots.gouv.fr/particulier/questions/dois-je-declarer-les-loyers-de-ma-location-meublee-en-incluant-les-charges |
| Recettes | Loyers et provisions de charges encaissés | idem (« loyer et provisions de charges compris ») |
| Déficit | Le micro-BIC ne permet pas de constater un déficit | idem |
| Meublé de tourisme non classé | 15 000€ ; 30% | `fiscalite-2027.md` § 1.5. Hors périmètre (B.2) |

### A.2 Régime réel (LMNP réel)

| Règle | Valeur | Source |
|---|---|---|
| Résultat | Recettes moins charges déductibles moins amortissements | CGI 39 ; BOI-BIC-CHG |
| Charges déductibles | Intérêts et frais d'emprunt, assurance emprunteur, taxe foncière, copropriété, entretien, assurance du propriétaire, frais de gestion et de relocation | CGI 39 ; `fiscalite-2027.md` § 1.1 (seul l'amortissement est plafonné) |
| Frais d'acquisition | Déductibles immédiatement ou incorporés au prix de revient du bien et amortis, au choix | CGI 38 quinquies ; BOI-BIC-CHG-20-20-10 |
| Amortissement des locaux | 2,5% par an de la valeur amortissable des locaux ; 1,5% pour un meublé de tourisme. Le texte définitif vise « l'amortissement de ces locaux » : le mobilier n'y est pas nommé | LF 2027, art. 17, II, A (CGI 39 C, I, 2 nouveau) : https://www.conseil-constitutionnel.fr/sites/default/files/2026-12/2026_919_dc_saisine-pm.pdf |
| Amortissement du mobilier | Déductible au réel avec celui du logement, dans les limites de l'art. 39 C (pas de déficit) | BOI-BIC-CHAMP-40-20 ; F32744 (« l'amortissement du prix d'achat des biens (logement et meubles) ») |
| Plafond par foyer | 10 000€ par an et par foyer fiscal ; 5 000€ pour les meublés de tourisme ; un foyer qui loue les deux types : chaque bien à son taux, cumul plafonné à 10 000€ | idem |
| Base des 2,5% | Valeur hors terrain selon le Gouvernement et le Sénat (exposé de l'amendement n° 1834 : 2,5% × 80% × 500 000€ = 10 000€) | `fiscalite-2027.md` § 1.1 |
| Amortissement et déficit | L'amortissement ne peut pas créer ou aggraver un déficit | CGI 39 C, II, 2 |
| Amortissement non déduit | Perdu définitivement pour les exercices clos à compter du 01/01/2027 | LF 2027, art. 17 (CGI 39 C, II, 3, b) |
| Stock antérieur au 01/01/2027 | Déductible de 2027 à 2036 sans plafond (meublé hors tourisme), dans la limite de 50% du résultat (tourisme) | CGI 39 C, II, 3, a ; `fiscalite-2027.md` § 1.2 |
| Déficit | Imputable sur les revenus de location meublée non professionnelle des dix années suivantes, jamais sur le revenu global | CGI 156, I, 1° ter ; F32744 |
| Prélèvements sociaux | 18,6% (CSG 10,6%) | `fiscalite-2027.md` § 3 |
| CSG déductible | 6,8% | `fiscalite-2027.md` § 3 |

### A.3 Plus-value

| Règle | Valeur | Source |
|---|---|---|
| Régime | Plus-value des particuliers (CGI 150 U à 150 VH), mêmes taux, abattements, forfaits et surtaxe que la location nue | `locatif-nu.md` A.3 |
| Réintégration | Prix d'acquisition minoré des amortissements admis en déduction, cessions depuis le 15/02/2025 | LF 2025, art. 84 (CGI 150 VB, III), texte adopté : https://www.senat.fr/leg/tas24-048.html ; `fiscalite-2027.md` § 1.4 |
| Exception | Les amortissements de dépenses de construction, de reconstruction, d'agrandissement ou d'amélioration ne minorent pas le prix. Effet sur les gros travaux : `gros-travaux.md` B.11 | idem |
| Amortissements perdus | Non déduits, donc non réintégrés : la DGFiP écrit « les amortissements déduits pendant la location sont retirés du prix d'achat initial » | FAQ LMNP de la DGFiP, mars 2026 ; https://www.impots.gouv.fr/particulier/questions/je-vends-mon-bien-immobilier-vais-je-payer-de-la-plus-value-immobiliere |
| Report en cas de remploi d'une revente en 2027 | 100% du prix réinvesti sous 9 mois dans un logement neuf « Relance logement » | `fiscalite-2027.md` § 1.4. Non modélisé : le scénario ne rachète pas |

### A.4 Statut de loueur professionnel

| Règle | Valeur | Source |
|---|---|---|
| LMP | Deux conditions réunies, appréciées chaque année pour le foyer : recettes de location meublée > 23 000€, charges comprises ; et recettes supérieures aux autres revenus d'activité du foyer | CGI 155, IV, 2 ; BOI-BIC-CHAMP-40-10 § 40, 110, 120 et 150 (15/04/2026), https://bofip.impots.gouv.fr/doctrine/BOI-BIC-CHAMP-40-10 |
| Revenus comparés | Traitements et salaires « au sens de l'article 79 du CGI, c'est-à-dire y compris, notamment, les pensions et rentes viagères », autres BIC, bénéfices agricoles et non commerciaux, revenus des gérants (CGI 62). Ni revenus fonciers, ni revenus de capitaux mobiliers | idem, § 150 (les exclusions sont énoncées au § 165, pour les non-résidents) |
| Montant retenu | « Le revenu net de chacune de ces catégories d'imposition, c'est-à-dire après déduction des charges ou abattements » ; revenus exonérés non retenus | idem, § 160 |
| Salaires : déduction forfaitaire de 10% | Au moins 509€ et au plus 14 555€ par personne, sans dépasser le salaire | CGI 83, 3° ; https://www.service-public.gouv.fr/particuliers/vosdroits/F1989 (vérifié le 15/04/2026) |
| Pensions de retraite : abattement de 10% | Au plus 1 000€ par foyer (4 439€ avant la LF 2027), au moins 454€ par pensionné ; montants révisés chaque année comme le barème de l'impôt | CGI 158, 5, a, modifié par la LF 2027, art. 7 : `fiscalite-2027.md` § 1.6 ; BOI-RSA-PENS-30-10-10 § 150 à 180, https://bofip.impots.gouv.fr/doctrine/BOI-RSA-PENS-30-10-10 |
| Effets du statut | Cotisations sociales à la place des prélèvements sociaux, déficit sur le revenu global, plus-value professionnelle | FAQ LMNP de la DGFiP ; `fiscalite-2027.md` § 1.5 et § 3 |

### A.5 Cotisation foncière des entreprises (CFE)

| Règle | Valeur | Source |
|---|---|---|
| Qui la doit | Tout loueur en meublé, professionnel ou non : la distinction « n'a aucune incidence au regard des règles d'imposition à la CFE ». La location nue d'habitation n'y est pas soumise | CGI 1447 ; BOI-IF-CFE-10-20-20-30 § 22 (08/11/2023), https://bofip.impots.gouv.fr/doctrine/BOI-IF-CFE-10-20-20-30 |
| Exonérations | Pièces de l'habitation principale du loueur ; sauf délibération contraire, meublé compris dans son habitation personnelle. Sans objet ici : le bien loué n'est pas habité par le ménage | CGI 1459 ; BOI-IF-CFE-10-30-10-50 ; BOI-IF-CFE-10-30-30-50 |
| Petites recettes | Pas de CFE si les recettes de la période de référence sont inférieures ou égales à 5 000€ ; seuil du redevable, tous meublés réunis, non indexé dans le texte | CGI 1647 D, I, 1 ; BOI-IF-CFE-20-20-40-10 § 133 (16/12/2026), https://bofip.impots.gouv.fr/doctrine/BOI-IF-CFE-20-20-40-10 ; https://entreprendre.service-public.gouv.fr/vosdroits/F23547 |
| Période de référence | Avant-dernière année (N − 2). Entreprise créée en N − 1 : recettes de N − 1, ramenées à douze mois | CGI 1467 A ; BOI-IF-CFE-20-10 § 20 ; F23547 |
| Année de création | Aucune CFE. La première imposition porte sur l'année suivante | CGI 1478, II ; BOI-IF-CFE-20-50-10 § 1 à 20 (22/12/2021), https://bofip.impots.gouv.fr/doctrine/BOI-IF-CFE-20-50-10 |
| Prorata | La CFE est due pour l'année entière par qui exerce au 1er janvier. En cas de cessation en cours d'année, les mois restants ne sont pas dus | CGI 1478, I ; BOI-IF-CFE-20-50-10 § 1 ; BOI-IF-CFE-20-50-20 § 1 |
| Base : bien loué à l'année | Le locataire dispose du logement, donc la valeur locative n'est pas imposée chez le loueur, dont la base est nulle | CGI 1467 ; BOI-IF-CFE-20-20-10-10 § 30 (https://bofip.impots.gouv.fr/doctrine/BOI-IF-CFE-20-20-10-10), citant CE, 26/03/2008, n° 293537 |
| Base : courte durée | Le logement reste sous le contrôle du loueur : sa valeur locative est imposée, établissement par établissement | idem |
| Base minimum | Si la base de l'établissement principal est plus faible, une base minimum votée par la commune ou l'intercommunalité la remplace, y compris si elle est nulle. Pour 2027 : 254 à 607€ jusqu'à 10 000€ de recettes, 254 à 1 214€ jusqu'à 32 600€, 254 à 2 552€ jusqu'à 100 000€ | CGI 1647 D ; BOI-IF-CFE-20-20-40-10 § 1, 120 et 150 |
| Plusieurs établissements | Une seule cotisation minimum, au lieu du principal établissement : celui qui contribue le plus à l'activité, dans une ou plusieurs communes | BOI-IF-CFE-20-20-40-10 § 50 et 60 |
| Montant | Base × taux global de la commune, plus 1% de frais de gestion. Les loueurs en meublé ne paient pas la taxe pour frais de chambre de commerce | BOI-IF-CFE-20-20-40-10 § 1 ; F23547 |
| Revalorisation | Base minimum revalorisée chaque année comme les prix à la consommation hors tabac prévus par le projet de loi de finances (1,7% pour 2027) | CGI 1647 D, I, 1 ; BOI-IF-CFE-20-20-40-10 § 160 |
| Déductibilité | Au réel, impôt à la charge de l'entreprise, déductible l'exercice de sa mise en recouvrement, faute d'exclusion par la loi. Au micro-BIC, l'abattement couvre toutes les charges | CGI 39, 1, 4° ; BOI-BIC-CHG-40-30 § 1 et 30, https://bofip.impots.gouv.fr/doctrine/BOI-BIC-CHG-40-30 ; CGI 50-0 |

## B. Conventions du simulateur

1. **Scénario.** Un scénario peut acheter d'un à trois biens (`acheter`) et mettre chacun en location (`mettre-en-location`). Une mise en location qui porte les données du meublé (`meublee`, B.2) peut être louée nue ou meublée : c'est le régime du bien (B.9). Sans ces données, le bien est loué nu. Un bien acheté après l'année de départ ou une ancienne résidence principale ne se loue que nu. Le modèle « Locataire + bien locatif » produit un scénario par bien locatif saisi, nu ou meublé (`locatif-nu.md` B.1).
2. **Saisie de la location meublée.** Celle de `locatif-nu.md` B.2, plus, par bien : mobilier (montant payé à l'achat), durée d'amortissement du mobilier (années, entier ≥ 1), part du terrain dans le prix (de 0 à moins de 100%), meublé de tourisme (oui ou non), cotisation foncière des entreprises annuelle (`cfe`, euros de l'année de départ, au moins 0, obligatoire). Un meublé de tourisme est réputé classé (A.1). La cotisation saisie est celle que le ménage paierait si ce bien était son seul meublé ; une absence est refusée, un 0 saisi est accepté.
3. **Financement.** Chaque achat suit `locatif-nu.md` B.3 et B.4, dans l'ordre des événements. L'apport d'un achat ne peut dépasser l'épargne disponible diminuée des apports précédents (`apport-superieur-a-l-epargne`). Le taux d'effort d'un achat compte les prêts précédents : (somme des mensualités et assurances des achats jusqu'à lui) / (revenus mensuels + 70% de la somme des loyers mensuels saisis des mêmes biens). Le mobilier est payé comptant sur l'épargne qui reste après les apports : il compte avec eux, et s'il la dépasse, le scénario est infaisable (`apport-superieur-a-l-epargne`). Avec l'option de `acheter-residence-principale.md` B.14, l'épargne de précaution complète aussi le mobilier, après tous les apports. Il n'est pas renouvelé et ne vaut rien à la revente.
4. **Flux du mois.** Ceux de `locatif-nu.md` B.5, bien par bien ; l'impôt différé est celui du foyer (B.7). La CFE de l'année (B.13) est payée par douzièmes dans l'année, comme la taxe foncière.
5. **Recettes et charges de l'année, par bien.** Recettes = 12 × (loyer encaissé + charges récupérées mensuelles). Charges = intérêts des échéances de l'année + assurance emprunteur de l'année + frais de garantie l'année de l'achat + (taxe foncière + copropriété + entretien + assurance du propriétaire) indexées + gestion annuelle + relocation. Pas de forfait de 20€ (propre aux revenus fonciers).
6. **Amortissements, par bien.** Les frais de notaire sont incorporés au prix de revient. Valeur amortissable des locaux = (prix + frais de notaire) × (1 − part du terrain). Dotation des locaux de l'année = min(taux × valeur amortissable ; valeur amortissable − dotations des locaux des années précédentes), taux de 2,5%, 1,5% pour un meublé de tourisme. Dotation du mobilier = min(mobilier / durée ; mobilier − dotations du mobilier des années précédentes). Une dotation non déduite reste comptée dans les dotations des années précédentes : elle est perdue, pas reportée. Le mobilier n'entre pas dans le plafond.
7. **Résultat de l'année, foyer.** Tous les biens meublés du foyer forment une seule activité. R = somme des recettes, C = somme des charges + CFE de l'année (B.13).
   - **Réel.** Si R < C : déficit de l'année = C − R, rejoint le stock ; aucune dotation n'est déduite. Sinon :
     - plafond des locaux : T = somme des dotations des locaux des meublés de tourisme, L = celle des autres ; plafond de tourisme t = min(T ; 5 000€) ; locaux admis = min(L + t ; 10 000€). Dotation admise d'un bien = dotation × k × (t / T pour un meublé de tourisme, 1 sinon), avec k = locaux admis / (L + t) ; k = 0 si L + t = 0 ;
     - amortissements disponibles A = locaux admis + somme des dotations du mobilier ; amortissements déduits D = min(A ; R − C) ; chaque dotation admise (locaux et mobilier) est déduite dans la proportion D / A (0 si A = 0) ;
     - résultat = R − C − D.
   - **Micro-BIC.** Applicable l'année `a` sauf si R a dépassé 83 600€ en `a − 1` et en `a − 2` (années simulées) : résultat = R − max(min(305€ ; R) ; 50% × R). Sinon l'année est imposée au réel. Les dotations ne sont suivies que les années au réel.
   - **Report.** Un résultat positif est diminué des déficits en stock, les plus anciens d'abord, sans descendre sous zéro. Le déficit de l'année `y` s'impute jusqu'à l'année `y + 10` incluse, puis est perdu.
   - **Impôt de l'année** = résultat × (tranche marginale × (1 − 6,8%) + 18,6%), payé par douzièmes l'année suivante.
8. **Location meublée professionnelle.** Non modélisée, donc refusée : un scénario est infaisable, raison `statut-lmp` et première année concernée, l'année `a` où R (B.7, recettes de tous les biens meublés du ménage) dépasse 23 000€ et dépasse les autres revenus retenus du ménage (ADR 0017). Le seuil de 23 000€ n'est pas indexé. `I(a)` est l'indice des prix au 1er janvier de `a` (même indexation que `demenagement.md` B.8).
    - **Activité.** Revenus retenus = `I(a)` × somme, par personne, de S − min(S ; 14 555€ ; max(509€ ; 10% × S)), avec S = 12 × revenu mensuel saisi.
    - **Retraite.** Revenus retenus = `I(a)` × (P − min(10% × P ; 1 000€)), avec P = 12 × pension mensuelle saisie. La pension saisie est après impôt : elle est prise telle quelle comme pension déclarée, sans reconstituer l'impôt.
    - Le plancher et les plafonds des abattements sont indexés sur les prix comme les revenus.
9. **Régime fiscal, par bien.** Le régime d'un bien loué est micro-foncier ou réel (nu, `locatif-nu.md`) ou micro-BIC ou LMNP réel (meublé). La loi impose une seule option par catégorie de revenus du foyer : tous les biens loués nus du ménage ont le même régime foncier, tous les biens loués meublés forment une seule activité et ont le même régime BIC. Un ménage peut avoir à la fois des biens nus et des biens meublés : les revenus fonciers (`locatif-nu.md` B.6 à B.8, sur les seuls biens nus) et les BIC (B.5 à B.7, sur les seuls biens meublés) sont imposés séparément, chacun avec son stock de déficits, et le mobilier n'est payé que pour un bien loué meublé.
    - **Forcé.** Le régime saisi sur une mise en location fixe celui du bien. Un régime meublé exige les données du meublé. Deux régimes forcés différents dans la même catégorie (nu ou meublé) sont refusés.
    - **Par défaut.** Le scénario est simulé pour chaque combinaison permise : chaque bien non forcé loué nu, ou meublé s'il porte les données du meublé ; un régime foncier commun aux biens nus ; un régime BIC commun aux biens meublés. La combinaison retenue est la faisable de plus grande valeur, valeur = patrimoine net liquidable de la dernière année simulée en euros constants + somme, sur les années de retraite, de 12 × reste à vivre mensuel en euros constants, comparée au centime (ADR 0016). À égalité au centime : le moins de biens au réel (réel foncier ou LMNP réel), puis le moins de biens meublés, puis, bien par bien dans l'ordre des événements, le régime le plus simple (micro-foncier, réel foncier, micro-BIC, LMNP réel). Si aucune n'est faisable, la raison est celle de la combinaison qui vient la première selon ce départage.
10. **Revente à l'horizon, par bien.** Celle de `locatif-nu.md` B.9, avec prix d'acquisition majoré = prix − amortissements des locaux déduits du bien + max(7,5% × prix ; frais de notaire) + 15% × prix si `d > 5`. Les forfaits portent sur le prix avant minoration. Le mobilier n'est pas réintégré. Pas de reprise de déficit (aucun déficit n'est imputé sur le revenu global).
11. **Patrimoine.** Celui de `locatif-nu.md` B.10, sommé sur les biens ; l'impôt restant dû est l'impôt BIC de l'année.
12. **Faits et trajectoire.** `faits.biens` décrit chaque bien (nom, achat, location avec son régime). Chaque point de trajectoire porte `location.impotRevente` (impôt de revente de tous les biens loués) et, par catégorie présente : `location.nue` (impôt foncier de l'année `impotRevenusFonciers`, stock de déficits fonciers reportables au 31 décembre `deficitReportable`) et `location.meublee` (impôt BIC de l'année `impotBic`, stock de déficits BIC reportables `deficitReportable`, cumul des amortissements des locaux déduits `amortissementsDeduits`, cumul des dotations perdues `amortissementsPerdus`, CFE de l'année `cfe`).
13. **CFE du foyer (ADR 0021).** Pour l'année `a`, avec `a0` l'année de départ, première année de location :
    - `a = a0` : 0 ;
    - sinon, année de référence r = max(`a0` ; `a − 2`). Si les recettes R de `r` (B.7, tous les meublés du foyer) sont inférieures ou égales à 5 000€ : 0. Le seuil n'est pas indexé ;
    - sinon, parmi les biens loués meublés en `a`, somme des cotisations saisies du bien principal et de chaque meublé de tourisme, × indice des prix au 1er janvier de `a` (même indexation que la taxe foncière). Le bien principal est celui aux plus fortes recettes en `r` ; à égalité, le premier acheté. Un autre bien loué à l'année ne doit rien.
    - Au réel, la CFE entre dans C. Au micro-BIC, elle est payée sans être déduite. Dans les deux cas elle réduit les versements ou les loyers nets de la retraite, donc la valeur qui décide du régime par défaut (B.9). Elle compte dans les impôts payés (`impots-payes.md`), pas dans l'impôt restant dû de l'année (B.11).

## Points ouverts

1. **Conseil constitutionnel et promulgation** (`fiscalite-2027.md`, point 1) : la LF 2027 est l'affaire n° 2026-919 DC, saisie le 21/12/2026, sans décision (https://www.conseil-constitutionnel.fr/decisions/affaires-en-instances?id=32246). Une censure de l'article 17 changerait B.6 et B.7 (plafond, perte du report). Une censure de l'article 7 ramènerait à 4 439€ le plafond de l'abattement sur les pensions (B.8).
2. **Plafond et exercice 2026** (`fiscalite-2027.md`, point 2) : sans effet sur le simulateur, qui n'achète qu'à l'année de départ et applique les règles de 2027 à toutes les années. Le texte définitif ne donne pas de date propre au plafond ; seuls le report (exercices clos à compter du 01/01/2027) et le remploi (cessions de 2027) sont datés.
3. **Stock d'amortissements antérieur au 01/01/2027** (A.2) : sans objet, le simulateur ne reprend pas de bien déjà loué.
4. **Base des 2,5%** (`fiscalite-2027.md`, point 3) : tranché pour le mobilier par la lettre du texte définitif (« ces locaux ») : il n'est ni au taux de 2,5% ni dans le plafond de 10 000€. Reste ouvert faute de BOFiP : l'inclusion des frais d'acquisition incorporés au prix de revient (le simulateur les inclut) et des travaux ultérieurs (non saisis).
5. **Amortissements perdus et plus-value** (`fiscalite-2027.md`, point 4) : tranché par la FAQ de la DGFiP (amortissements « déduits ») : non réintégrés (B.10). Aucun commentaire du BOFiP sur la LF 2027 à cette date.
6. **Forfaits de 7,5% et 15%** : calculés sur le prix avant minoration des amortissements ; le texte ne le dit pas.
7. **Répartition du plafond entre biens** : le texte plafonne le foyer sans dire comment répartir entre biens ; la répartition proportionnelle (B.7) ne compte que pour la réintégration bien par bien à la revente.
8. **Frais de notaire** : l'option pour leur déduction immédiate créerait un déficit reportable la première année et ne serait pas réintégrée à la revente. Le simulateur ne l'offre pas.
9. **Régime par défaut** : mêmes limites que `locatif-nu.md`, point ouvert 5.
10. **Mobilier** : pas de renouvellement, valeur nulle à la revente.
11. **Statut de LMP** (A.4) : détecté et refusé (B.8) ; ses règles propres (cotisations sociales, déficit sur le revenu global, plus-value professionnelle) ne sont pas modélisées.
12. **Revenus retenus pour le statut de LMP** (B.8, ADR 0017) : la pension après impôt et le salaire net avant impôt sont tous deux inférieurs au montant déclaré (impôt pour l'une, CSG et CRDS non déductibles pour les deux). Un scénario dont les recettes tombent entre le revenu retenu et le vrai revenu est refusé à tort ; l'inverse n'arrive pas de ce fait. Le revenu saisi est traité comme un salaire à la déduction forfaitaire. Le minimum de 454€ par pensionné n'est pas appliqué : la pension est saisie pour le ménage entier, et pour une pension sous 4 540€ par an les recettes au-delà de 23 000€ la dépassent de toute façon. Pour un couple dont l'un a une très petite pension, l'écart est d'au plus 409€ par an.
13. **Plancher et plafond de la déduction sur les salaires** : montants des revenus 2025 (page F1989), appliqués à l'année de départ. Ceux des revenus 2026 suivront le barème (+2,2%) et ne sont pas publiés.
14. **CFE, montant selon les recettes** : la base minimum change de tranche à 10 000€ et 32 600€ de recettes. Le simulateur garde la cotisation saisie quand les loyers indexés passent un de ces seuils.
15. **CFE d'un meublé de tourisme** : la base d'un nouvel établissement est réduite de moitié la première année d'imposition (CGI 1478, II ; BOI-IF-CFE-20-30-50), et un meublé de tourisme qui n'est pas le bien principal paie sur sa valeur locative, sans base minimum. Le simulateur retient la cotisation saisie entière : la charge est un maximum.
16. **CFE, couple** : le foyer est traité comme un seul loueur (B.7). Deux époux qui louent chacun un bien à leur nom doivent chacun leur cotisation.
17. **CFE, exonération temporaire** : certaines collectivités exonèrent trois ans les établissements créés (CGI 1478 bis). Non modélisé.
