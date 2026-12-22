# Scénarios chaînés : revendre, racheter, garder et racheter, plusieurs prêts, plusieurs biens loués

État au 22 décembre 2026. Complète `acheter-residence-principale.md`, `locatif-nu.md`, `lmnp.md`, `demenagement.md` et `retraite.md` pour les modèles « Investir avant d'habiter », « Résidence principale puis locatif » et « Acheter, louer mon logement, puis y revenir », et pour les suites « revendre et racheter », « revendre et louer » (B.3) et « garder son logement en location et en acheter un autre » (A.5, B.13). Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 2 à 5) : elles s'appliquent à toutes les années simulées (ADR 0007). Légifrance refuse l'accès automatisé : les articles sont cités d'après le BOFiP, service-public.fr et les notes déjà publiées.

La partie A rassemble les règles de droit, la partie B les conventions de modèle. L'oracle et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 Revente de la résidence principale

| Règle | Valeur | Source |
|---|---|---|
| Plus-value | Exonérée si le logement est la résidence principale du cédant au jour de la cession | CGI 150 U, II, 1° ; `demenagement.md` A.1 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F10864 |
| Frais du vendeur | Commission de l'agent immobilier quand elle est à la charge du vendeur (tarif libre), diagnostics obligatoires | `hypotheses-marche.md` (frais de revente, 6% du prix) |
| Remboursement anticipé | Capital restant dû exigible à la vente ; indemnités au plus égales au moins élevé de 6 mois d'intérêts et 3% du capital restant dû | C. consommation L313-47 à L313-49, R313-25 ; `acheter-residence-principale.md` A.5 |

### A.2 Droits de mutation d'un second achat

| Règle | Valeur | Source |
|---|---|---|
| Primo-accédant | La majoration départementale temporaire (actes du 01/04/2025 au 31/03/2028) ne s'applique pas à l'acquisition d'une première résidence principale au sens du PTZ : l'acquéreur n'a pas été propriétaire de sa résidence principale au cours des deux années précédentes | CGI 1594 D ; LF 2025, art. 116 ; CCH L31-10-3 ; `acheter-residence-principale.md` A.1 |
| Bien locatif détenu | Être propriétaire d'un bien loué n'empêche pas d'être primo-accédant : la condition ne porte que sur la résidence principale | CCH L31-10-3 |
| Rachat après revente | Le ménage était propriétaire de sa résidence principale : la majoration s'applique si l'acte est passé avant le 01/04/2028 | idem |
| Achat en gardant le premier logement | La majoration s'applique aussi : le ménage a été propriétaire de sa résidence principale « au cours des 2 années précédant » l'achat, qu'il l'ait vendue ou mise en location | https://www.service-public.gouv.fr/particuliers/vosdroits/F10871 (vérifié le 15/09/2026), condition du PTZ à laquelle CGI 1594 D renvoie |

### A.3 Taux d'effort d'un second prêt (HCSF)

| Règle | Valeur | Source |
|---|---|---|
| Numérateur | Toutes les charges de crédit en cours de l'emprunteur, assurance comprise, plus celles du nouveau prêt | D-HCSF-2021-7 ; `acheter-residence-principale.md` A.4 |
| Revenus | Revenus nets avant impôt, plus les loyers perçus pondérés, en pratique à 70% | `acheter-residence-principale.md` A.4 ; `locatif-nu.md` B.4 |
| Prêt remboursé par la vente | Ne compte plus | Capital exigible à la vente (A.1) |

### A.4 Revenus fonciers de plusieurs biens loués nus

| Règle | Valeur | Source |
|---|---|---|
| Foyer | Le revenu foncier est déterminé pour l'ensemble des immeubles du foyer : recettes et charges de tous les biens loués nus sont additionnées | CGI 28 et 31 ; BOI-RFPI-BASE-10 |
| Frais de gestion | 20€ par local | CGI 31, I, 1°, e ; `locatif-nu.md` A.1 |
| Micro-foncier | Seuil de 15 000€ apprécié sur le revenu brut foncier du foyer | CGI 32 ; `locatif-nu.md` A.1 |
| Déficit | Imputation sur le revenu global dans la limite de 10 700€ par foyer ; report dans les mêmes conditions | CGI 156, I, 3° ; `locatif-nu.md` A.2 |
| Fin de location | L'imputation est remise en cause si le bien qui a produit le déficit cesse d'être loué avant le 31 décembre de la troisième année suivante | CGI 156, I, 3° ; `demenagement.md` A.2 |

### A.5 Garder son logement en location et en acheter un autre pour l'habiter

| Règle | Valeur | Source |
|---|---|---|
| Charges du taux d'effort | « Le taux d'effort est calculé en incluant toutes les mensualités de crédit (y compris crédit à la consommation), rapportées au revenu de l'emprunteur » : les deux prêts comptent | Réponse du ministre de l'économie à la question écrite AN n° 11983 (JO du 28/04/2026), https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE11983.pdf |
| Loyers du logement gardé | Ajoutés aux revenus, avec « une décote de la part des établissements de crédit » ; jamais retirés des mensualités (calcul différentiel exclu). Le taux de la décote n'est fixé par aucun texte : 70% est une pratique bancaire | Même réponse ; `locatif-nu.md` A.4 et point ouvert 1 |
| Intérêts du premier prêt | Déductibles du loyer du logement gardé, « sans limitation de durée ou de montant » ; la doctrine vise le propriétaire qui quitte son logement « pour trouver un emploi dans une autre région » (point ouvert 9) | BOI-RFPI-BASE-20-80 (§ 50, version du 01/09/2017, en vigueur), https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-BASE-20-80 ; `demenagement.md` A.2 |
| Intérêts du second prêt | Le second logement ne produit aucun loyer : ni revenu foncier ni charge déductible | CGI 28 et 31 ; BOI-RFPI-BASE-20-80 |
| Plus-value du logement gardé | Imposable : l'exonération exclut les immeubles « qui, bien qu'ayant été antérieurement la résidence principale du propriétaire, n'ont plus cette qualité au moment de la vente », dont ceux qui « sont donnés en location ». Durée de détention comptée depuis l'achat, années d'occupation comprises | BOI-RFPI-PVI-10-40-10 (version du 27/06/2023, en vigueur), https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-PVI-10-40-10 ; `locatif-nu.md` A.3 |
| Exonération de la première cession | Inapplicable : « Dès lors que le cédant est propriétaire de sa résidence principale au jour de la cession [...] ou l'a été à un moment quelconque au cours des quatre années qui précèdent la cession, l'exonération n'est pas applicable » | CGI 150 U, II, 1° bis ; BOI-RFPI-PVI-10-40-30 (version du 07/07/2021), https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-PVI-10-40-30 |
| Plus-value du second logement | Exonérée tant qu'il est la résidence principale au jour de la cession | A.1 |

## B. Conventions du simulateur

Notations : `I(a)` indice des prix et `L(a)` indice des loyers de l'année `a`, produits des `(1 + inflation)` et des `(1 + hausse des loyers)` des années de départ à `a − 1` (`retraite.md` B.4) ; `H(x, a)` produit des `(1 + hausse des prix immobiliers)` des années `x` à `a`, 1 si `a < x`.

1. **Événements.** S'ajoute `revendre` (`{type: "revendre", annee: R, bien}`), daté au 1er janvier de `R`. Un achat est dit « de résidence » s'il n'est pas mis en location la même année : le ménage occupe le bien dès son achat. Il est dit « locatif » s'il est mis en location la même année.

2. **Revente.** Le 1er janvier de `R` :
   - valeur = prix payé × `H(année d'achat, R − 1)` ; prix de cession net = valeur × (1 − frais de revente du bien) ;
   - solde du prêt = capital restant dû après l'échéance de décembre de `R − 1` + indemnités de remboursement anticipé (`acheter-residence-principale.md` B.12) ;
   - plus-value exonérée (A.1) : le bien est occupé jusqu'au 31 décembre de `R − 1` ;
   - produit net = prix de cession net − solde du prêt, négatif si la vente ne couvre pas le prêt.
   À partir de `R`, le bien ne compte plus : ni charges, ni échéance, ni valeur. Il reste dans les faits (B.10). Le produit net est donc le patrimoine immobilier du bien au point de `R − 1`.

3. **Après la revente : racheter ou louer.** La revente de `R` s'accompagne la même année soit d'un achat de résidence d'un autre bien, soit d'un déménagement vers un logement loué.

   **Racheter.** L'achat suit `demenagement.md` B.8 (achat différé), sauf :
   - épargne disponible = valeur liquidative des placements (`demenagement.md` B.8) + produit net de la revente ;
   - si l'épargne disponible est négative, l'apport est nul et l'achat infaisable (`apport-inferieur-aux-frais`, année `R`) ; avec l'option de `acheter-residence-principale.md` B.14, le montant manquant est frais − épargne disponible, solde du prêt compris, et l'achat n'est infaisable que s'il dépasse le solde des livrets ;
   - taux d'effort selon B.5.
   La garantie du second emprunt vient de sa propre règle (`regleGarantie`), jamais du montant payé pour le premier.

   **Louer.** Le ménage est locataire dès le 1er janvier de `R` : loyer et charges du logement du déménagement (`rester-locataire.md` B.5), pendant la retraite aussi (`retraite.md` B.13). Selon le signe du produit net de B.2 :

   *Produit net positif ou nul.* Il est versé le 1er janvier de `R`, avant le premier versement mensuel, dans les placements existants, après avoir reconstitué l'épargne de précaution prélevée (`acheter-residence-principale.md` B.14). Ceux-ci ne sont pas vendus : aucun impôt n'est dû à cette date et l'ancienneté de l'enveloppe est conservée. Il compte dans le plafond du PEA, l'excédent va sur le compte-titres (`rester-locataire.md` B.6).

   *Produit net négatif.* Le ménage solde le prêt avec ses placements, comme pour un rachat :
   - tous les placements sont liquidés le 1er janvier de `R` (`demenagement.md` B.8) : impôt à la liquidation avec l'ancienneté de l'enveloppe, `R − année de départ` ou `R − A` après un achat différé de l'année `A` ; l'épargne de précaution reste sur les livrets, même si le ménage peut l'utiliser pour un achat : solder un prêt n'est pas un apport ;
   - épargne disponible = valeur liquidative + produit net ;
   - positive ou nulle, elle est placée le 1er janvier de `R` dans des placements neufs de la même enveloppe, ouverts ce jour-là : ancienneté comptée depuis `R`, plafond du PEA de nouveau disponible. L'année du plafond du PEA reste la première atteinte ;
   - négative, le scénario est infaisable : `vente-inferieure-au-pret`, année `R`, bien revendu, montant = ce qui manque après la liquidation, en euros de l'année de départ (opposé de l'épargne disponible / `I(R)`, `acheter-residence-principale.md` B.13).

   Dans les deux cas, la somme placée n'entre ni dans les versements de l'année `R`, ni dans le versement mensuel moyen (`impots-payes.md`).

4. **Achat locatif différé.** Un bien acheté et mis en location nue la même année `A` > année de départ suit `demenagement.md` B.8 (prix indexé, liquidation de tous les placements, achat comptant ou emprunt avec toute l'épargne disponible pour apport, frais de formalités × `I(A)`, garantie calculée par `regleGarantie` sur l'emprunt de cet achat, taux futur, placements neufs pour le reste), avec :
   - frais de notaire au taux départemental de 5% si `A` ≤ 2028, 4,50% ensuite (`locatif-nu.md` B.3) ;
   - taux d'effort selon B.5 ;
   - épargne de précaution utilisable pour les frais non couverts, comme pour une résidence (`acheter-residence-principale.md` B.14) ;
   - location nue dès `A` : loyer, charges récupérables, assurance propriétaire non occupant et frais de relocation saisis en euros de l'année de départ et indexés depuis l'année de départ (`demenagement.md` B.5) ; relocation les années `a` telles que `(a − A + 1)` est un multiple de la durée du bail ; frais de garantie de l'achat déduits l'année `A` ;
   - durée de détention à la revente `d = a − A + 1`, prix d'acquisition = prix payé, frais de notaire = ceux payés.
   Un achat différé meublé est refusé.

5. **Taux d'effort d'un achat différé (A.3).** Pour un achat le 1er janvier de `A` :
   - charges en cours = somme des mensualités et assurances des prêts des biens encore détenus le 1er janvier de `A` (après une revente de `A`) dont il reste au moins une échéance à payer en `A` ;
   - loyers retenus = 70% × somme, sur les biens loués l'année `A` (location commencée au plus tard en `A` et non terminée par un retour au plus tard en `A`, y compris le bien acheté s'il est mis en location en `A`), du loyer mensuel saisi × `L(A)` ;
   - taux d'effort = (charges en cours + mensualité + assurance du nouveau prêt) / (revenus mensuels saisis × `I(A)` + loyers retenus). Infaisable au-delà de 35% (`taux-endettement-hcsf`, année `A`).
   Sans autre prêt ni bien loué, on retrouve `demenagement.md` B.8.

6. **Majoration des droits de mutation (A.2).** Un achat de résidence est majoré (taux de 5%) si un autre achat de résidence le précède dans le scénario et si l'année d'achat est au plus tard 2028. Un achat locatif suit `locatif-nu.md` B.3, achat l'année de départ compris.

7. **Revenus fonciers du foyer (A.4).** Les biens loués nus d'un scénario forment un seul revenu foncier. Pour l'année `a` :
   - recettes = somme des recettes (`locatif-nu.md` B.6) des biens loués en `a` ;
   - intérêts et frais d'emprunt = somme, sur ces biens, des intérêts et de l'assurance des échéances de l'année, plus les frais de garantie l'année `a` d'un bien acheté et mis en location la même année `a` ;
   - autres charges = somme, sur ces biens, des autres charges de `locatif-nu.md` B.6 hors forfait, + 20€ × nombre de ces biens ;
   - régime, imputation, report et impôt : `locatif-nu.md` B.6 à B.8, au niveau du foyer (seuil du micro-foncier sur les recettes du foyer).
   Un bien loué meublé du même ménage est imposé à part, en BIC (`lmnp.md` B.9).

8. **Fin de la location d'un bien.** Lors d'un retour l'année `R` (`demenagement.md` B.6), la réintégration des imputations n'a lieu que si aucun autre bien du foyer n'est loué en `R` : tant qu'un bien reste loué, le foyer reste bailleur et les imputations restent acquises.

9. **Revente à l'horizon.** Au point de l'année `a`, chaque bien détenu est revendu selon `locatif-nu.md` B.9 et B.10 s'il est loué au 31 décembre de `a`, exonéré sinon. La reprise des imputations des années `a − 2` à `a` est comptée une seule fois pour le foyer, si au moins un bien est loué au 31 décembre de `a`.

10. **Faits.** `faits.biens` décrit chaque bien acheté, revendu compris, dans l'ordre des achats (ceux de l'année de départ dans l'ordre des événements, puis les achats différés par année), avec les faits de location de sa première année louée, ou aucun s'il n'a jamais été loué. Il n'y a pas de `faits.achat` ni de `faits.location` : tout scénario, même sans location, décrit ses achats dans `faits.biens`.
    - `revente`, pour un bien revendu avant l'horizon (B.2), aucune sinon : l'année `R` ; `prix`, la valeur du bien ; `frais` = valeur × frais de revente ; `capitalRembourse`, le capital restant dû après l'échéance de décembre de `R − 1` ; `indemnites` de remboursement anticipé ; `produitNet` = `prix` − `frais` − `capitalRembourse` − `indemnites`.
    - `origineApport`, pour un achat différé, aucune pour un achat de l'année de départ dont l'apport est saisi : `placementsVendus`, la valeur liquidative de tous les placements, impôt déduit ; `produitRevente`, le `produitNet` du bien revendu la même année, 0 sans revente ; `replace`, ce que l'achat laisse : il reconstitue l'épargne de précaution s'il le faut, puis ouvre des placements neufs. `placementsVendus` + `produitRevente` + `epargnePrecaution.montantPreleve` (0 sans l'option) = `apport` + `replace`.

11. **Suites refusées à la saisie.** Cette note lève les refus de `demenagement.md` B.3 et `lmnp.md` B.1 qui limitent un scénario à un seul achat ou laissent un bien loué nu seul dans son scénario ; les autres restent. S'y ajoutent :
    - une revente sans achat de résidence d'un autre bien ni déménagement vers un logement loué la même année ; un achat de résidence une année qui suit une revente sans rachat ; la revente d'un bien non acheté, loué en `R − 1`, acheté en `R`, déjà revendu ; une revente pendant la retraite ;
    - un bien acheté deux fois ; deux achats différés la même année ; plus de trois biens locatifs ;
    - un achat de résidence pendant que le ménage occupe un autre bien qu'il ne revend pas et ne met pas en location (B.13) la même année ;
    - un achat différé meublé ; deux régimes forcés différents dans la même catégorie, nue ou meublée (`lmnp.md` B.9) ;
    - un événement concernant un bien revendu après sa revente ;
    - un scénario en PEA dont le dernier achat différé rouvre le PEA moins de 5 ans avant la retraite ;
    - un scénario en PEA dont une revente suivie d'une location (B.3) a lieu moins de 5 ans avant la retraite, quel que soit le produit net : la liquidation qui rouvrirait le PEA dépend du prix de vente, inconnu à la saisie.
    Les règles de `demenagement.md` B.3 sur la résidence principale louée (déménagement ou achat d'une autre résidence la même année, un seul retour, une seule mise en location, retour vers un bien loué l'année précédente) s'appliquent à chaque achat de résidence.

12. **Modèles de scénario.** Les modèles produisent des suites d'événements à partir de la saisie (ADR 0005). Ils sont rangés en groupes (ADR 0029) ; le déménagement et le retour d'un groupe s'appliquent à tous ses scénarios (ADR 0004).

    Groupe « Je reste », sans aucun déménagement :
    - « Rester locataire » : aucun événement.
    - « Acheter et y vivre » : achat de la résidence principale l'année de départ, gardée jusqu'à la fin de la retraite.
    - « Louer puis acheter » : achat de la résidence principale après le nombre d'années saisi, au plus tard 5 ans avant la retraite en PEA.
    - « Locataire + bien locatif » : achat et mise en location d'un bien l'année de départ ; un scénario par bien saisi.
    - « Investir avant d'habiter » : achat locatif l'année de départ ; achat de la résidence principale la première année où le scénario est faisable (taux d'effort et budget), à partir du nombre d'années avant l'achat saisi et au plus tard 5 ans avant la retraite en PEA.
    - « Résidence principale puis locatif » : achat de la résidence principale l'année de départ ; achat locatif nu la première année où le scénario est faisable, au plus tard 5 ans avant la retraite en PEA.

    Groupe « Je pars, je reviens à la retraite », avec un départ prévu (suites en B.14) :
    - « Rester locataire » : déménagement l'année du départ, retour au logement de départ l'année de la retraite.
    - « Acheter, louer mon logement, puis y revenir » : achat de la résidence principale l'année de départ ; mise en location l'année du départ ; retour l'année de la retraite.
    - « Locataire + bien locatif » : achat et mise en location d'un bien l'année de départ, puis les déménagements du locataire.

    Groupe « Je pars pour de bon », avec le même départ et sans retour (suites en B.14) :
    - « Rester locataire » : déménagement l'année du départ.
    - « Acheter, revendre, racheter là-bas » : achat de la résidence principale l'année de départ ; revente et achat du logement après le départ l'année du départ.
    - « Acheter, garder et louer mon logement, acheter là-bas » : achat de la résidence principale l'année de départ ; mise en location et achat du logement après le départ l'année du départ (B.13).

    Groupe « Plus-value », avec un logement plus grand prévu, avec ou sans départ (suites en B.14) :
    - « Rester locataire » : déménagement l'année du logement plus grand.
    - « Acheter, revendre, racheter plus grand » : achat de la résidence principale l'année de départ ; revente et achat du logement plus grand la même année.
    - « Acheter, garder et louer mon logement, acheter plus grand » : achat de la résidence principale l'année de départ ; mise en location et achat du logement plus grand la même année (B.13).

    L'épargne de précaution utilisable (`acheter-residence-principale.md` B.14) compte dans cette faisabilité : elle peut avancer l'année d'achat des modèles qui cherchent la première année faisable.

    Si aucune année ne convient, le scénario est simulé à la première année possible et signalé infaisable avec sa raison. Un modèle que la saisie ne permet pas de construire (bien manquant, retraite trop proche) n'est pas simulé et porte sa raison.

    Suites sans modèle : revendre au déménagement puis louer le logement d'arrivée (B.3), ou garder la résidence louée pendant la retraite (`demenagement.md` B.10). Le moteur les calcule et l'oracle les couvre ; aucun groupe ne les propose.

13. **Garder et racheter.** Le 1er janvier de `A` > année de départ, le ménage met en location nue le logement qu'il occupe et achète une autre résidence. La suite est `mettre-en-location` (premier logement, année `A`) et `acheter` (second logement, année `A`, sans apport saisi), sans événement `demenager` : l'achat déplace le ménage, comme pour un rachat (B.3). L'ordre des deux événements dans la liste est sans effet. Aucune règle de calcul ne s'ajoute :
    - **Financement.** Achat différé de `demenagement.md` B.8 : tous les placements sont liquidés, l'épargne disponible sert d'apport, le reste ouvre des placements neufs. Aucun produit de revente ne s'ajoute.
    - **Taux d'effort.** B.5 : (mensualité et assurance du premier prêt, s'il reste une échéance à payer en `A`, + mensualité et assurance du second) / (revenus × `I(A)` + 70% × loyer mensuel saisi du premier logement × `L(A)`). Le loyer compte dès `A`, avant vacance et gestion. Au-delà de 35%, le scénario est écarté : `taux-endettement-hcsf`, année `A`, bien = le second logement.
    - **Frais de notaire du second logement.** Taux de 5% si `A` ≤ 2028 (B.6), 4,50% ensuite.
    - **Premier logement à partir de `A`.** `demenagement.md` B.5 : loyers et charges d'un bien loué nu, intérêts et assurance de son prêt déduits au réel, frais de garantie jamais déduits, relocations comptées depuis `A`. Son prêt continue sans changement.
    - **Second logement.** Résidence principale : charges du propriétaire, aucun revenu foncier, intérêts jamais déduits.
    - **Budget.** Versement du mois = budget − charges du second logement − échéances des deux prêts + flux du premier logement (`locatif-nu.md` B.5) − gros travaux des deux biens (`gros-travaux.md`). Négatif, le scénario est écarté (`cout-logement-superieur-au-budget`) ; le bien désigné est le premier logement si la même suite sans lui (rester locataire puis acheter le second en `A`) tient le budget cette année-là, aucun sinon.
    - **Revente à l'horizon.** B.9 : premier logement imposé avec `d = a − année de son achat + 1`, reprise des imputations comprise ; second exonéré.
    - **Retraite.** `retraite.md` B.13 et B.14 : coût du logement = charges, gros travaux et échéances du second logement ; loyers nets = ceux du premier, après ses échéances, ses gros travaux et l'impôt foncier de l'année précédente. Le premier reste loué et le second occupé jusqu'à la fin de la retraite.
    - **Suites refusées.** Mise en location et achat séparés d'une année ou plus ; `demenager` la même année ; achat à partir de l'année de la retraite, ou moins de 5 ans avant elle en PEA ; retour dans le premier logement tant que le ménage occupe le second ; revente du premier logement après `A` (bien loué, B.11).

14. **Suites des groupes de scénarios.** « Départ » et « Logement plus grand » suivent les mêmes règles : seuls changent la date, le prix, le loyer et les charges du logement d'arrivée. Pour que les scénarios d'un groupe restent comparables (ADR 0004), le locataire déménage l'année `A` vers le logement équivalent à celui que les autres achètent.

    | Situation | Suite | Cas de l'oracle |
    |---|---|---|
    | Départ puis retour à la retraite, locataire | `demenager` (départ), `demenager` (logement de départ, année de la retraite) | `demenagement/demenagement-retraite`, `demenagement/retour-a-la-retraite`, `locatif/depart-et-retour-a-la-retraite` |
    | Départ puis retour à la retraite, locataire avec un bien locatif | Achat et mise en location du bien, puis les deux mêmes `demenager` | `locatif/depart-et-retour-a-la-retraite` |
    | Départ puis retour à la retraite, propriétaire | `acheter`, `demenager` et `mettre-en-location`, puis `demenager` vers le bien | `demenagement/demenagement-retraite`, `demenagement/retour-a-la-retraite` |
    | Départ définitif ou logement plus grand, locataire | Un seul `demenager` | `locataire/demenagement`, `chaines/depart-definitif-retraite`, `chaines/plus-grand-retraite` |
    | Départ définitif ou logement plus grand, revente et rachat | `acheter`, `revendre` et `acheter` la même année | `chaines/revendre-et-racheter-plus-grand`, `chaines/revendre-comptant`, `chaines/depart-definitif-retraite`, `chaines/plus-grand-retraite` |
    | Départ définitif ou logement plus grand, garder et racheter | `acheter`, `mettre-en-location` et `acheter` la même année | `chaines/garder-et-racheter`, `chaines/garder-et-racheter-infaisables`, `chaines/depart-definitif-retraite`, `chaines/plus-grand-retraite` |

## Points ouverts

1. **Fin de location en foyer (B.8)** : le droit vise le bien qui a produit le déficit ; le simulateur raisonne au niveau du foyer, faute de répartir le déficit entre biens. L'écart n'existe que si un bien cesse d'être loué dans les trois ans d'une imputation pendant qu'un autre reste loué.
2. **Reprise à l'horizon (B.9)** : une seule fois pour le foyer, pour la même raison.
3. **Logement équivalent après un rachat** : un ménage qui a revendu puis racheté garde le bien racheté jusqu'à la fin de la retraite. Le moteur refuse un ensemble de scénarios où les autres reviennent au logement de départ (ADR 0004) ; le modèle n'est alors pas proposé. Le rachat pendant la retraite n'est pas modélisé. La recherche de l'année de revente la plus intéressante est prévue pour plus tard.
4. **Racheter plus grand sans déménagement commun** : une revente suivie d'un rachat plus grand à une date où les autres scénarios ne déménagent pas logerait mieux ce scénario (ADR 0004) ; elle n'est proposée que si le locataire déménage la même année vers un logement équivalent (B.14). C'est ce que fait le groupe « Plus-value ».
5. **Vente inférieure au prêt (B.3)** : tous les placements sont liquidés même quand une partie suffirait, comme pour un achat différé (`demenagement.md`, point ouvert 1). Hypothèse prudente.
6. **Apport d'un achat locatif différé** : toute l'épargne liquidée sert d'apport, comme pour la résidence principale (`demenagement.md` B.8) ; un investisseur garderait souvent une partie placée.
7. **Majoration après le 31/03/2028** : achats datés au 1er janvier, l'acte de 2028 est réputé majoré.
8. Délai de deux ans du PTZ (A.2) : une revente suivie d'un rachat plus de deux ans plus tard rendrait l'acquéreur de nouveau primo-accédant ; le rachat a toujours lieu l'année de la revente, un rachat plus tardif est refusé (B.11).
9. **Intérêts du logement gardé sans changement de région (A.5)** : la doctrine n'écrit la règle que pour un départ lié à l'emploi. Aucun texte lu ne traite le ménage qui reste dans la même ville pour un logement plus grand. Le simulateur déduit les intérêts dans tous les cas, au titre de la règle générale (CGI 31, I, 1°, d : dettes contractées pour l'acquisition du bien loué). À confirmer avant la publication.
10. **Loyer retenu avant la signature d'un bail (B.13)** : aucun texte lu ne dit si la banque peut compter le loyer d'un logement encore occupé au moment de la demande de prêt. Le ministre l'admet pour les « revenus futurs » d'un investissement locatif (A.5), pas expressément pour une ancienne résidence principale. Le simulateur le retient à 70% dès `A` ; une banque plus stricte refuserait certains scénarios acceptés ici.
11. **Contrat du premier prêt** : une clause peut limiter la mise en location (prêt réglementé, taux réservé à une résidence principale). Non modélisé : le prêt continue sans changement.
12. **Double charge** : le locataire entre et le ménage déménage le 1er janvier de `A`, sans mois vide autre que la vacance saisie.
13. **Retraité à revenu modeste** : la plus-value peut être exonérée sous condition de ressources (https://www.service-public.gouv.fr/particuliers/vosdroits/F10864, vérifié le 15/04/2026). Non modélisée : le revenu fiscal de référence n'est pas saisi. Hypothèse prudente.
14. **FAQ du HCSF** : accès refusé ; la règle des deux prêts est citée d'après la réponse ministérielle (A.5).
