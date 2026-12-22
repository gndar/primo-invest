# Déménager, mettre en location la résidence principale, acheter plus tard

État au 22 décembre 2026. Complète `rester-locataire.md`, `acheter-residence-principale.md`, `locatif-nu.md` et `retraite.md` pour les scénarios « Acheter, louer mon logement, puis y revenir » et « Louer puis acheter ». Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 2 à 4) : elles s'appliquent à toutes les années simulées (ADR 0007). Légifrance refuse l'accès automatisé : les articles du CGI sont cités d'après le BOFiP et service-public.fr.

La partie A rassemble les règles de droit, la partie B les conventions de modèle. L'oracle et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 Plus-value d'une résidence principale mise en location

| Règle | Valeur | Source |
|---|---|---|
| Exonération | Les plus-values réalisées lors de la cession de la résidence principale du cédant « au jour de la cession » sont exonérées (CGI 150 U, II, 1°) | https://www.service-public.gouv.fr/particuliers/vosdroits/F10864 (vérifié le 15/04/2026) : « Le logement doit être votre résidence principale au moment de la vente » ; BOI-RFPI-PVI-10-40-10 |
| Logement loué | « Ne peuvent bénéficier de cette exonération les plus-values provenant de la cession de logements donnés en location, alors même qu'ils constitueraient la résidence principale des locataires » | https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-PVI-10-40-10 (version du 27/06/2023, en vigueur) |
| Régime de la plus-value imposable | Celui de tout bien autre que la résidence principale : abattements pour durée de détention depuis l'acquisition, forfaits, surtaxe | `locatif-nu.md` A.3 |
| Retour dans le logement | Le logement réoccupé comme résidence principale effective l'est de nouveau au jour de la cession | F10864 ; BOI-RFPI-PVI-10-40-10 (résidence effective) |

### A.2 Revenus fonciers d'une ancienne résidence principale

| Règle | Valeur | Source |
|---|---|---|
| Intérêts d'emprunt | Le contribuable qui loue sa résidence principale après l'avoir quittée « peut cependant déduire du loyer brut, sans limitation de durée ou de montant » les intérêts de l'emprunt contracté pour l'acquérir | https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-20-80 (§ 50, version du 01/09/2017) |
| Frais d'emprunt | Frais de garantie et assurance de l'emprunt assimilés aux intérêts | BOI-RFPI-BASE-20-80 (§ 190) ; BOI-RFPI-BASE-30-20 |
| Année de paiement | Seules les dépenses payées au cours de l'année d'imposition sont déductibles | BOI-RFPI-BASE-20-80 (§ 10 et § 240) |
| Autres règles | Micro-foncier, réel, déficit, report, reprise | `locatif-nu.md` A.1 et A.2 |
| Fin de la location | Si le bien cesse d'être loué avant le 31 décembre de la troisième année suivant l'imputation d'un déficit sur le revenu global, l'imputation est remise en cause | CGI 156, I, 3° ; BOI-RFPI-BASE-30-20 ; `locatif-nu.md` A.2 |

### A.3 Achat différé de la résidence principale

| Règle | Valeur | Source |
|---|---|---|
| Droits de mutation | Pas de majoration départementale pour une première résidence principale, à toute date | `acheter-residence-principale.md` A.1 |
| PEA retiré avant 5 ans | Le retrait clôture le plan ; gain imposé comme une plus-value mobilière | `rester-locataire.md` A.1 |
| Nouveau PEA | L'ancienneté part du premier versement | `rester-locataire.md` A.1 (F2385) |
| Assurance vie, compte-titres | Rachat et cession imposés selon l'ancienneté du contrat et le gain | `rester-locataire.md` A.2 et B.10 |

## B. Conventions du simulateur

1. **Événements.** Trois événements datés au 1er janvier de leur année :
   - `acheter` : achat d'un bien (`acheter-residence-principale.md`). L'année de départ, l'apport est saisi. Une année suivante (achat différé), l'apport n'est pas saisi : il découle de l'épargne (B.6).
   - `demenager` vers un logement loué : à partir de son année, le ménage paie le loyer et les charges du nouveau logement, saisis en euros de l'année de départ et indexés depuis l'année de départ (`rester-locataire.md` B.5).
   - `demenager` vers un bien que le ménage possède (retour) : la location de ce bien cesse au 31 décembre de l'année précédente ; le ménage l'occupe de nouveau et ne paie plus de loyer.
   - `mettre-en-location` : la résidence principale devient un bien loué nu (`locatif-nu.md` B.2), la même année que le déménagement, ou que l'achat d'une autre résidence (`scenarios-chaines.md` B.13), qui la libère.
2. **Logement équivalent.** Le modèle de scénario donne la même date de déménagement à tous les scénarios et, à chaque date, des logements équivalents : le logement loué par un locataire au départ est équivalent à la résidence principale ; un déménagement mène tous les scénarios vers le même logement loué ; le retour d'un propriétaire dans sa résidence principale correspond, pour un locataire, à un déménagement vers le logement de départ.
3. **Suites refusées à la saisie.**
   - Un achat différé dans un scénario qui achète plusieurs biens, ou un bien mis en location l'année de son achat différé.
   - Un achat pendant la retraite (`anneeRetraite` ou après).
   - Un propriétaire occupant qui déménage vers un logement loué sans la même année mettre sa résidence principale en location ou la revendre (`scenarios-chaines.md` B.3), ou qui la met en location sans déménager ni acheter une autre résidence la même année (`scenarios-chaines.md` B.13).
   - Un déménagement l'année d'un achat différé.
   - La mise en location meublée d'une résidence principale (valeur de l'immeuble à amortir au jour de l'affectation, non modélisée).
   - Un retour l'année `R` vers un bien qui n'était pas loué l'année `R − 1`, ou vers un bien non acheté ; plus d'un retour, plus d'une mise en location ou plus d'un achat dans un scénario qui loue sa résidence principale ; deux déménagements la même année.
   - Un apport saisi pour un achat différé, ou absent pour un achat l'année de départ.
   - Un retour après l'année de la retraite, ou une mise en location pendant la retraite.
   - Un scénario en PEA dont l'achat différé rouvre le PEA moins de 5 ans avant la retraite (`retraite.md` B.11).
4. **Occupation.** Chaque année, le ménage est soit locataire d'un logement (loyer et charges), soit occupant de sa résidence principale (charges du propriétaire, `acheter-residence-principale.md` B.9). Le budget égal s'applique comme dans `acheter-residence-principale.md` B.10.
5. **Résidence principale louée.** Les années où elle est louée, ses flux, son revenu foncier et son impôt suivent `locatif-nu.md` B.5 à B.8, avec ces différences :
   - loyer, charges récupérables, assurance propriétaire non occupant et frais de relocation saisis en euros de l'année de départ et indexés depuis l'année de départ (`locatif-nu.md` B.2) ;
   - pas d'assurance habitation du propriétaire occupant ; l'assurance propriétaire non occupant s'applique ;
   - relocation les années `a` telles que `(a − année de mise en location + 1)` est un multiple de la durée du bail ;
   - frais d'emprunt de l'année : intérêts et assurance des échéances de l'année ; les frais de garantie, payés l'année de l'achat quand le bien était occupé, ne sont jamais déduits ;
   - faits de location : ceux de la première année louée.
   Les années où elle n'est pas louée, aucun revenu foncier n'est constaté. L'impôt foncier d'une année est payé par douzièmes l'année suivante, même si le bien n'est plus loué.
6. **Fin de la location.** Lors d'un retour l'année `R`, les imputations sur le revenu global des années `y` telles que `y + 3 > R − 1` sont réintégrées : impôt foncier de l'année `R` = tranche marginale × leur somme. Ces imputations ne sont plus reprises à la revente. Les déficits en stock ne s'imputent plus faute de revenu foncier ; ils restent affichés jusqu'à leur expiration au bout de dix ans (`locatif-nu.md` B.6).
7. **Revente à l'horizon.** Point de l'année `a` (revente le 1er janvier de `a + 1`) :
   - bien occupé au 31 décembre de `a` : plus-value exonérée (A.1) ;
   - bien loué au 31 décembre de `a` : impôt de revente de `locatif-nu.md` B.9, avec durée de détention `d = a − année d'achat + 1`, prix d'acquisition = prix payé (B.6), et reprise des imputations encore soumises à condition.
   Le reste suit `locatif-nu.md` B.10.
8. **Achat différé (« Louer puis acheter »).** Pour un achat le 1er janvier de l'année `A` > année de départ :
   - Prix = prix saisi × produit des `(1 + hausse des prix immobiliers)` des années `année de départ` à `A − 1`. Frais de formalités et part fixe de la garantie en euros de l'année de départ, multipliés par `I(A)` (`retraite.md` B.4). Frais de notaire sur ce prix (`acheter-residence-principale.md` B.3), sans majoration.
   - Liquidation : tous les placements sont vendus le 1er janvier de `A`. Épargne disponible = valeur des placements − impôt à la liquidation avec l'ancienneté `A − année de départ` (`rester-locataire.md` B.10). L'épargne de précaution reste sur les livrets, sauf si le ménage a choisi de pouvoir l'utiliser (ci-dessous).
   - Comptant : si l'épargne disponible ≥ prix + frais de notaire, l'apport vaut prix + frais de notaire, sans emprunt ni frais de garantie (frais de garantie de l'achat : 0€). Un achat l'année de départ garde ses frais de garantie saisis même sans emprunt (`acheter-residence-principale.md` B.5).
   - Garantie : `regleGarantie` (`acheter-residence-principale.md` B.4) donne une part fixe `F` et un taux `t`. Frais de garantie = `F × I(A) + t × emprunt`, et l'emprunt finance ces frais. Avec `E` = prix + frais de notaire − apport : frais de garantie = (`F × I(A) + t × E`) / (1 − `t`), emprunt = `E` + frais de garantie. Exemple : `F` = 500€, `t` = 1%, `E` = 78 700€ : garantie de 1 300€, emprunt de 80 000€.
   - Frais à couvrir par l'apport : l'emprunt ne dépasse jamais le prix, donc l'apport minimal = frais de notaire + `F × I(A)` + `t` × prix, garantie d'un emprunt égal au prix. Ce montant sert au refus, au montant à corriger et au complément pris sur l'épargne de précaution.
   - Sinon apport = épargne disponible, emprunt = prix + frais de notaire + frais de garantie − apport. Infaisable si l'apport est inférieur à cet apport minimal (`apport-inferieur-aux-frais`, année `A`). Si le ménage peut utiliser son épargne de précaution, elle complète l'apport jusqu'à ces frais, et pas au-delà ; la raison ne reste que si elle ne suffit pas (`acheter-residence-principale.md` B.14). Durée et taux d'endettement suivent `acheter-residence-principale.md` B.8, avec les revenus mensuels saisis multipliés par `I(A)` ; infaisable `duree-hcsf` ou `taux-endettement-hcsf`, année `A`. Le taux du prêt est celui de l'événement (taux futur). Première échéance fin janvier de `A`.
   - Le reste de l'épargne disponible (apport déduit) reconstitue d'abord l'épargne de précaution prélevée pour un achat précédent, puis est placé le 1er janvier de `A` dans des placements neufs de la même enveloppe, ouverts ce jour-là : ancienneté comptée depuis `A` (`a − A + 1` au point de l'année `a`), plafond du PEA de nouveau disponible. L'année du plafond du PEA reste la première atteinte.
   - Versements de l'année `A` : les versements mensuels seulement, sans le reste réplacé.
   - Patrimoine immobilier : `acheter-residence-principale.md` B.11 et B.12 avec le prix payé, la valeur de l'année `a` étant prix payé × produit des `(1 + hausse)` des années `A` à `a`.
   - Charges du propriétaire : saisies en euros de l'année de départ, × `I(a)`.
9. **Régime par défaut.** `lmnp.md` B.9 (ADR 0016).
10. **Retraite.** Le coût du logement de chaque année de retraite (`retraite.md` B.13) suit l'occupation de cette année : un retour l'année de la retraite rend le ménage occupant dès cette année, et les échéances de crédit de la résidence principale occupée entrent dans le coût du logement. Les années de retraite appliquent `retraite.md` B.14 à la résidence principale qui a été louée : la réintégration de B.6 d'un retour l'année `R` est l'impôt foncier de l'année `R` ; l'impôt foncier de l'année `a − 1` est retranché des loyers nets de l'année `a`, même quand le bien n'est plus loué, si bien que les loyers nets sont négatifs l'année qui suit la fin de la location. Le patrimoine pendant la retraite suit `retraite.md` B.17 et B.18 (impôt foncier de l'année restant dû, fiscalité locative du point ; bien occupé, plus-value exonérée). Le retour est facultatif (story 25 de la spec) : une résidence principale encore louée au début de la retraite le reste jusqu'à la fin de la retraite, comme un bien locatif (`retraite.md` B.14) : loyers nets, impôt foncier sous le régime du scénario, échéances de son crédit hors du coût du logement, revente à l'horizon selon B.7. Le logement équivalent (B.2) reste exigé : le ménage loue alors le logement de son dernier déménagement.

## Points ouverts

1. **Rachat partiel** : l'achat différé liquide tous les placements, même quand un rachat partiel d'assurance vie aurait suffi et conservé l'ancienneté du contrat. Hypothèse prudente.
2. **Délai normal de vente** : un bien vendu peu après le départ du ménage, sans avoir été loué, reste exonéré. Le simulateur ne modélise pas ce délai : au déménagement, le propriétaire met sa résidence principale en location ou la revend le jour même (`scenarios-chaines.md` B.3 et B.13).
3. **Location meublée de l'ancienne résidence principale** : refusée (B.3).
4. **Revenus futurs** : les revenus du ménage pour le taux d'endettement d'un achat différé suivent l'inflation, convention qui ignore la progression de carrière.
5. **Reprise à la fin de la location** : comme `locatif-nu.md` (point ouvert 2), seule l'économie d'impôt est réintégrée.
