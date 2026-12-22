# Locataire + bien locatif en location nue : revenus fonciers, déficit, plus-value

État au 21 décembre 2026. Complète `fiscalite-2027.md` (§ 2, 3 et 4), `acheter-residence-principale.md` et `rester-locataire.md` pour le scénario « Locataire + bien locatif ». Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 2 à 4) : elles s'appliquent à toutes les années simulées (ADR 0007). Légifrance refuse l'accès automatisé : les articles du CGI sont cités d'après le BOFiP et service-public.fr.

La partie A rassemble les règles de droit, la partie B les conventions de modèle. L'oracle (`oracle/oracle/locatif.py`) et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 Revenus fonciers

| Règle | Valeur | Source |
|---|---|---|
| Micro-foncier | Revenu brut foncier annuel du foyer ≤ 15 000€ ; revenu net = revenu brut − 30% ; aucune charge déductible ; option pour le réel possible (3 ans) | CGI 32 ; `fiscalite-2027.md` § 2 |
| Déficit et micro-foncier | Un contribuable au micro-foncier ne peut constater de déficit ; les déficits antérieurs encore reportables s'imputent sur le revenu net du micro-foncier | https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-30-20 (remarque) ; BOI-RFPI-PAS-20-10-20-30 (acompte : abattement de 30% puis imputation des déficits en report) |
| Charges déductibles au réel | Frais d'administration et de gestion : 20€ par local, plus honoraires et commissions versés à un tiers pour la gestion ; primes d'assurance ; dépenses de réparation et d'entretien ; impositions autres que celles récupérables (taxe foncière) ; provisions de copropriété hors charges récupérables ; charges récupérables non récupérées au départ du locataire ; intérêts et frais d'emprunt | CGI 31, I, 1° (a à e) ; BOI-RFPI-BASE-20 |
| Frais d'acquisition | Droits de mutation et frais de notaire : non déductibles des revenus fonciers ; ils majorent le prix d'acquisition pour la plus-value (A.3) | CGI 31 (liste limitative) ; CGI 150 VB |
| Prélèvements sociaux | 17,2% sur le revenu foncier net (CSG 9,2%, CRDS 0,5%, solidarité 7,5%) | `fiscalite-2027.md` § 3 |
| CSG déductible | 6,8% du revenu foncier soumis au barème | CGI 154 quinquies ; `fiscalite-2027.md` § 3 |
| Impôt sur le revenu | Barème progressif ; le simulateur applique la tranche marginale saisie (ADR 0007) | CGI 197 |

### A.2 Déficit foncier

Source pour toute la section : https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-30-20 (publiée le 16/09/2025), CGI 156, I, 3°.

| Règle | Valeur |
|---|---|
| Ordre d'imputation | « Le revenu brut est toujours réputé compenser prioritairement les intérêts d'emprunts. » |
| Frais d'emprunt | « Les frais accessoires à un emprunt sont assimilés aux intérêts » : frais de dossier, de garantie, assurance de l'emprunt |
| Part imputable sur le revenu global | Seule la fraction du déficit qui résulte des dépenses autres que les intérêts d'emprunt, dans la limite de 10 700€ par an |
| Part reportable | La fraction qui excède 10 700€ ou qui résulte des intérêts d'emprunt s'impute exclusivement sur les revenus fonciers des dix années suivantes |
| Déficits antérieurs | Ne peuvent jamais être imputés sur le revenu global |
| Limite majorée | 21 400€ pour des travaux de rénovation énergétique payés jusqu'au 31/12/2027 (`fiscalite-2027.md` § 2) : non modélisé, le simulateur ne saisit pas de travaux |
| Condition de location | Le bien doit rester loué jusqu'au 31 décembre de la troisième année suivant l'imputation sur le revenu global ; à défaut, le revenu global et les revenus fonciers des trois années sont reconstitués comme si le déficit n'avait pas été imputé sur le revenu global |
| Après la fin de la location | Les déficits non imputés restent imputables sur les revenus fonciers d'autres biens pendant la durée restante, sinon ils sont perdus |

### A.3 Plus-value immobilière (bien autre que la résidence principale)

| Règle | Valeur | Source |
|---|---|---|
| Taux | Impôt sur le revenu 19% ; prélèvements sociaux 17,2% | https://www.service-public.gouv.fr/particuliers/vosdroits/F10864 ; `fiscalite-2027.md` § 4 |
| Plus-value brute | Prix de cession, diminué des frais supportés par le vendeur, moins le prix d'acquisition majoré des frais d'acquisition et des travaux | CGI 150 V à 150 VB ; F10864 |
| Frais d'acquisition | Frais réels (droits, frais de notaire) ou forfait de 7,5% du prix d'achat | CGI 150 VB, II, 4° ; F10864 |
| Travaux | Travaux réels non déduits ou forfait de 15% du prix d'achat « si le bien est détenu depuis plus de 5 ans » | CGI 150 VB, II, 4° ; F10864 |
| Moins-value | Non imputable, sauf cas exceptionnels | F10864 |
| Durée de détention | « Les délais de possession doivent être calculés par périodes de douze mois depuis la date d'acquisition jusqu'à la date de cession » | BOI-RFPI-PVI-20-20 (A, calcul du délai) |
| Abattement impôt sur le revenu | 0% jusqu'à 5 ans ; 6% par année de la 6e à la 21e ; 4% la 22e ; exonération au-delà de 22 ans | CGI 150 VC ; F10864 |
| Abattement prélèvements sociaux | 0% jusqu'à 5 ans ; 1,65% par année de la 6e à la 21e ; 1,60% la 22e ; 9% par année de la 23e à la 30e ; exonération au-delà de 30 ans | CGI 150 VC ; F10864 |
| Surtaxe | Plus-value imposable à l'impôt sur le revenu (après abattement) supérieure à 50 000€. Taux appliqué dès le premier euro : 50 001-60 000 : 2% PV − (60 000 − PV) × 1/20 ; 60 001-100 000 : 2% PV ; 100 001-110 000 : 3% PV − (110 000 − PV) × 1/10 ; 110 001-150 000 : 3% PV ; 150 001-160 000 : 4% PV − (160 000 − PV) × 15/100 ; 160 001-200 000 : 4% PV ; 200 001-210 000 : 5% PV − (210 000 − PV) × 20/100 ; 210 001-250 000 : 5% PV ; 250 001-260 000 : 6% PV − (260 000 − PV) × 25/100 ; au-delà : 6% PV | CGI 1609 nonies G ; https://bofip.impots.gouv.fr/bofip/8597-PGP.html/identifiant=BOI-RFPI-TPVIE-20-20180824 (§ 70) |
| Surtaxe et couple | Seuil apprécié par cédant. Époux : co-cédants, seuil appliqué à la quote-part de chacun « comme en matière d'indivision ». Partenaires de PACS et concubins : indivisaires, seuil appliqué à la quote-part de chacun | BOI-RFPI-TPVIE-20 (idem) |
| Exonération de la première cession | Logement autre que la résidence principale, sans propriété de la résidence principale dans les quatre années précédentes, sous condition de remploi dans l'achat d'une résidence principale sous 24 mois | CGI 150 U, II, 1° bis ; F10864. Non modélisée ; inapplicable à un ménage qui possède sa résidence principale (`scenarios-chaines.md` A.5) |

### A.4 Achat d'un bien locatif

| Règle | Valeur | Source |
|---|---|---|
| Droits de mutation | Taux départemental majoré jusqu'à 5% pour les actes passés du 01/04/2025 au 31/03/2028 ; la majoration ne s'applique pas à la première résidence principale, donc s'applique à l'achat d'un bien locatif. Au 01/06/2026, la quasi-totalité des départements avaient porté leur taux au moins à 4,50% | `acheter-residence-principale.md` A.1 ; https://www.weblex.fr/weblex-actualite/vente-d-immeubles-les-taux-et-exonerations-applicables-au-1er-juin-2026-sont-connus (source secondaire) |
| Taux d'effort HCSF | Le calcul différentiel (loyers retirés des charges) est exclu ; les loyers s'ajoutent aux revenus. La pondération à 70% des loyers est une pratique bancaire commune, pas une norme HCSF | https://www.cpim.fr/calcul-differentiel-banque-investisseur-2026/ (source secondaire, citant la FAQ du HCSF) ; https://www.pretto.fr/simulation-pret-immobilier/capacite-demprunt/taux-endettement-differentiel/ (source secondaire) |

## B. Conventions du simulateur

1. **Scénario.** Le scénario « Locataire + bien locatif » achète un bien (`acheter`) et le met en location (`mettre-en-location`) la même année, l'année de départ. Le ménage reste locataire de son logement : loyer, charges et déménagements suivent `rester-locataire.md` (B.3 à B.5). Le modèle produit un scénario par bien locatif saisi (trois au plus) ; un bien qui porte les données du meublé peut y être loué nu ou meublé (`lmnp.md` B.1 et B.9).
2. **Saisie de la location.** Par bien loué : loyer mensuel hors charges, charges récupérables annuelles (comprises dans la copropriété), vacance (part de l'année sans locataire, de 0 à moins de 100%), gestion (part des loyers encaissés), assurance propriétaire non occupant annuelle, rotation des locataires (durée d'un bail en années et frais de relocation par changement de locataire). L'assurance propriétaire non occupant remplace l'assurance habitation du bien. Le loyer est indexé sur la hausse des loyers, les autres montants sur l'inflation (`rester-locataire.md` B.3). Le forfait de 20€ par local n'est pas indexé.
3. **Frais de notaire.** Ceux de `acheter-residence-principale.md` (B.3), avec un taux départemental de 5% (4,50% + 0,50% de majoration) si l'achat a lieu au plus tard en 2028 (achat au 1er janvier, avant le 31/03/2028), 4,50% ensuite.
4. **HCSF.** Taux d'effort = (mensualité + assurance) / (revenus mensuels + 70% du loyer mensuel saisi). Le reste suit `acheter-residence-principale.md` (B.5 à B.8).
5. **Flux du mois.** Pour l'année `a` :
   - loyer encaissé = loyer mensuel indexé × (1 − vacance) ;
   - charges récupérées = charges récupérables indexées × (1 − vacance) / 12 ;
   - gestion = taux de gestion × loyer encaissé ;
   - charges du propriétaire = (taxe foncière + copropriété + entretien + assurance propriétaire non occupant) indexées / 12 ;
   - relocation = frais de relocation indexés / 12 pendant les années `a` telles que `(a − année de départ + 1)` est un multiple de la durée du bail ;
   - impôt différé = impôt foncier de l'année `a − 1` (B.7) / 12, nul la première année ; négatif s'il s'agit d'une économie d'impôt ;
   - versement = budget − loyer et charges du logement occupé − mensualité et assurance du prêt + loyer encaissé + charges récupérées − gestion − charges du propriétaire − relocation − impôt différé.
   Un versement négatif rend le scénario infaisable (`cout-logement-superieur-au-budget`). Le versement est placé selon `rester-locataire.md` (B.1).
6. **Revenu foncier de l'année.** Recettes = 12 × loyer encaissé. Intérêts et frais d'emprunt = intérêts des échéances de l'année (capital restant dû avant l'échéance × taux / 12) + assurance de l'année + frais de garantie l'année de l'achat. Autres charges = taxe foncière + copropriété − charges récupérées annuelles + entretien + assurance propriétaire non occupant + gestion annuelle + relocation + 20€.
   - **Réel.** Si recettes ≥ intérêts : résultat = recettes − intérêts − autres charges ; un résultat négatif est un déficit dont la part « intérêts » est nulle. Sinon : part « intérêts » = intérêts − recettes, part « autres » = autres charges. Imputation sur le revenu global = min(part « autres », 10 700€). Le reste (part « intérêts » + part « autres » − imputation) rejoint le stock reportable de l'année.
   - **Micro-foncier.** Applicable l'année où les recettes ne dépassent pas 15 000€ ; résultat = 70% des recettes. Au-delà, l'année est imposée au réel.
   - **Report.** Un résultat positif est diminué des déficits en stock, les plus anciens d'abord, sans descendre sous zéro. Le déficit de l'année `y` s'impute jusqu'à l'année `y + 10` incluse, puis est perdu.
7. **Impôt foncier de l'année.** Revenu imposable × (tranche marginale × (1 − 6,8%) + 17,2%) − imputation sur le revenu global × tranche marginale. Il est payé par douzièmes l'année suivante (B.5) : convention qui tient lieu d'acomptes et de régularisation.
8. **Régime fiscal.** Micro-foncier ou réel, commun à tous les biens loués nus du ménage. Forcé, il s'applique toute la durée (le micro-foncier cède au réel les années au-delà de 15 000€, B.6). Le choix par défaut et la combinaison avec des biens meublés suivent `lmnp.md` B.9.
9. **Revente à l'horizon.** Le point de l'année `a` suppose la revente le 1er janvier de `a + 1` (`rester-locataire.md` B.9), soit une durée de détention de `d = a − année de départ + 1` années.
   - Prix de cession net = valeur du bien (`acheter-residence-principale.md` B.11) × (1 − frais de revente).
   - Prix d'acquisition majoré = prix + max(7,5% × prix ; frais de notaire) + 15% × prix si `d > 5`.
   - Plus-value brute = max(0 ; prix de cession net − prix d'acquisition majoré).
   - Abattements cumulés selon A.3 pour `d` années, plafonnés à 100%.
   - Impôt = 19% × PV × (1 − abattement IR) + 17,2% × PV × (1 − abattement PS) + surtaxe.
   - Surtaxe : le bien est détenu à parts égales par les personnes du ménage ; surtaxe = nombre de personnes × surtaxe(PV × (1 − abattement IR) / nombre de personnes).
   - Reprise : les imputations sur le revenu global des années `a − 2` à `a` sont réintégrées au taux de la tranche marginale. Les revenus fonciers de ces années ne sont pas reconstitués (point ouvert 2).
   - Impôt de revente = impôt de plus-value + reprise.
10. **Patrimoine.** Patrimoine liquide = placements − impôt à la liquidation des placements − impôt foncier de l'année `a` restant dû + épargne de précaution. Patrimoine immobilier = valeur × (1 − frais de revente) − capital restant dû − indemnités de remboursement anticipé − impôt de revente. Impôts du point = impôt des placements + impôt foncier restant dû + impôt de revente. Aucun arrondi intermédiaire.
11. **Faits.** Par bien : ceux de l'achat (`acheter-residence-principale.md`), plus le régime retenu, les loyers encaissés et les charges de la première année (autres charges de B.6 hors forfait de 20€). Trajectoire : `lmnp.md` B.12.

## Points ouverts

1. **Pondération HCSF de 70%** : pratique bancaire, non lue dans la FAQ du HCSF (accès refusé). À rendre saisissable si une banque retient plus.
2. **Reprise du déficit imputé** : la reconstitution exacte réimpute le déficit réintégré sur les revenus fonciers positifs des années suivantes. Le simulateur ne réintègre que l'économie d'impôt ; l'écart n'existe que si un bien vendu moins de trois ans après une imputation a dégagé entre-temps un revenu positif.
3. **Arrondis** : l'administration arrondit plus-value et revenus à l'euro ; le simulateur n'arrondit pas.
4. **Majoration départementale** : appliquée partout ; quelques départements ne l'ont pas votée.
5. **Régime par défaut** : choisi sur le patrimoine final et le reste à vivre de toute la retraite (ADR 0016) ; à un horizon plus court, l'autre régime peut être meilleur. L'option pour le réel engage trois ans ; le simulateur ne change pas de régime en cours de route.
6. **Exonération de la première cession** (A.3) : non modélisée.
