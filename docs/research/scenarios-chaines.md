# Scénarios chaînés : revendre, racheter, plusieurs prêts, plusieurs biens loués

État au 21 décembre 2026. Complète `acheter-residence-principale.md`, `locatif-nu.md`, `lmnp.md`, `demenagement.md` et `retraite.md` pour les modèles « Investir avant d'habiter », « Résidence principale puis locatif », « Acheter puis redevenir locataire », et pour « Acheter la résidence principale » quand la saisie contient un déménagement. Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 2 à 5) : elles s'appliquent à toutes les années simulées (ADR 0007). Légifrance refuse l'accès automatisé : les articles sont cités d'après le BOFiP, service-public.fr et les notes déjà publiées.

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
   - si l'épargne disponible est négative, l'apport est nul et l'achat infaisable (`apport-inferieur-aux-frais`, année `R`) ;
   - taux d'effort selon B.5.

   **Louer.** Le ménage est locataire dès le 1er janvier de `R` : loyer et charges du logement du déménagement (`rester-locataire.md` B.5), pendant la retraite aussi (`retraite.md` B.13). Selon le signe du produit net de B.2 :

   *Produit net positif ou nul.* Il est versé le 1er janvier de `R`, avant le premier versement mensuel, dans les placements existants. Ceux-ci ne sont pas vendus : aucun impôt n'est dû à cette date et l'ancienneté de l'enveloppe est conservée. Il compte dans le plafond du PEA, l'excédent va sur le compte-titres (`rester-locataire.md` B.6).

   *Produit net négatif.* Le ménage solde le prêt avec ses placements, comme pour un rachat :
   - tous les placements sont liquidés le 1er janvier de `R` (`demenagement.md` B.8) : impôt à la liquidation avec l'ancienneté de l'enveloppe, `R − année de départ` ou `R − A` après un achat différé de l'année `A` ; l'épargne de précaution reste sur les livrets ;
   - épargne disponible = valeur liquidative + produit net ;
   - positive ou nulle, elle est placée le 1er janvier de `R` dans des placements neufs de la même enveloppe, ouverts ce jour-là : ancienneté comptée depuis `R`, plafond du PEA de nouveau disponible. L'année du plafond du PEA reste la première atteinte ;
   - négative, le scénario est infaisable : `vente-inferieure-au-pret`, année `R`, bien revendu, montant = ce qui manque après la liquidation, en euros de l'année de départ (opposé de l'épargne disponible / `I(R)`, `acheter-residence-principale.md` B.13) ;
   - en PEA, si le scénario est faisable et que la retraite commence moins de 5 ans après `R`, il est refusé comme pour un achat différé (B.11). Sans liquidation, le PEA n'est pas rouvert et rien n'est refusé.

   Dans les deux cas, la somme placée n'entre ni dans les versements de l'année `R`, ni dans le versement mensuel moyen (`impots-payes.md`).

4. **Achat locatif différé.** Un bien acheté et mis en location nue la même année `A` > année de départ suit `demenagement.md` B.8 (prix indexé, liquidation de tous les placements, achat comptant ou emprunt avec toute l'épargne disponible pour apport, frais de formalités et de garantie × `I(A)`, taux futur, placements neufs pour le reste), avec :
   - frais de notaire au taux départemental de 5% si `A` ≤ 2028, 4,50% ensuite (`locatif-nu.md` B.3) ;
   - taux d'effort selon B.5 ;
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

11. **Suites refusées à la saisie.** Cette note lève les refus de `demenagement.md` B.3 et `lmnp.md` B.1 qui limitent un scénario à un seul achat ou laissent un bien loué nu seul dans son scénario ; les autres restent. S'y ajoutent :
    - une revente sans achat de résidence d'un autre bien ni déménagement vers un logement loué la même année ; un achat de résidence une année qui suit une revente sans rachat ; la revente d'un bien non acheté, loué en `R − 1`, acheté en `R`, déjà revendu ; une revente pendant la retraite ;
    - un bien acheté deux fois ; deux achats différés la même année ; plus de trois biens locatifs ;
    - un achat de résidence pendant que le ménage occupe un autre bien qu'il ne revend pas la même année ;
    - un achat différé meublé ; deux régimes forcés différents dans la même catégorie, nue ou meublée (`lmnp.md` B.9) ;
    - un événement concernant un bien revendu après sa revente ;
    - un scénario en PEA dont le dernier achat différé, ou la liquidation qui solde le prêt d'un bien revendu puis loué ailleurs (B.3), rouvre le PEA moins de 5 ans avant la retraite. Le second cas dépend du prix de vente : il n'est connu qu'en cours de simulation.
    Les règles de `demenagement.md` B.3 sur la résidence principale louée (déménagement la même année, un seul retour, une seule mise en location, retour vers un bien loué l'année précédente) s'appliquent à chaque achat de résidence.

12. **Modèles de scénario.** Les modèles produisent des suites d'événements à partir de la saisie (ADR 0005). Le déménagement commun s'applique à tous (ADR 0004) :
    - « Acheter la résidence principale » : achat de la résidence principale l'année de départ ; au déménagement, revente et rachat du bien équivalent au logement d'arrivée. Sans déménagement, il garde le bien.
    - « Acheter puis redevenir locataire » : achat de la résidence principale l'année de départ ; au déménagement, revente et location du logement d'arrivée, gardé à la retraite (B.3). Sans déménagement, il n'est pas proposé.
    - « Investir avant d'habiter » : achat locatif l'année de départ ; achat de la résidence principale la première année où le scénario est faisable (taux d'effort et budget), à partir du nombre d'années avant l'achat saisi et au plus tard l'année qui précède le déménagement ; au déménagement, mise en location de la résidence principale et retour à la retraite.
    - « Résidence principale puis locatif » : achat de la résidence principale l'année de départ ; achat locatif nu la première année où le scénario est faisable, au plus tard 5 ans avant la retraite en PEA ; au déménagement, mise en location de la résidence principale et retour à la retraite.
    - Sans retour saisi, « Louer puis acheter », « Investir avant d'habiter » et « Résidence principale puis locatif » font au déménagement comme « Acheter la résidence principale » : revente de la résidence et rachat du bien équivalent au logement d'arrivée, gardé à la retraite. « Acheter puis louer la résidence principale » garde la résidence louée pendant la retraite (`demenagement.md` B.10) ; « Résidence principale puis locatif » n'achète pas le locatif l'année du rachat.
    Si aucune année ne convient, le scénario est simulé à la première année possible et signalé infaisable avec sa raison.
    Un modèle que la saisie ne permet pas de construire (bien manquant, déménagement manquant, même suite qu'un modèle déjà proposé) n'est pas simulé et porte sa raison.

## Points ouverts

1. **Fin de location en foyer (B.8)** : le droit vise le bien qui a produit le déficit ; le simulateur raisonne au niveau du foyer, faute de répartir le déficit entre biens. L'écart n'existe que si un bien cesse d'être loué dans les trois ans d'une imputation pendant qu'un autre reste loué.
2. **Reprise à l'horizon (B.9)** : une seule fois pour le foyer, pour la même raison.
3. **Logement équivalent après un rachat** : un ménage qui a revendu puis racheté garde le bien racheté jusqu'à la fin de la retraite. Le moteur refuse un ensemble de scénarios où les autres reviennent au logement de départ (ADR 0004) ; le modèle n'est alors pas proposé. Le rachat pendant la retraite n'est pas modélisé. Le modèle « Revendre pour monter en gamme » est retiré de la v1 : le choix de l'année de revente et la recherche d'une plus-value sont prévus pour plus tard.
4. **Monter en gamme sans déménagement commun** : une revente suivie d'un rachat plus grand à une date où les autres scénarios ne déménagent pas logerait mieux ce scénario (ADR 0004) ; elle n'est pas proposée. Le modèle « Revendre pour monter en gamme » qui l'aurait portée est retiré de la v1 et prévu pour plus tard.
5. **Vente inférieure au prêt (B.3)** : tous les placements sont liquidés même quand une partie suffirait, comme pour un achat différé (`demenagement.md`, point ouvert 1). Hypothèse prudente.
6. **Apport d'un achat locatif différé** : toute l'épargne liquidée sert d'apport, comme pour la résidence principale (`demenagement.md` B.8) ; un investisseur garderait souvent une partie placée.
7. **Majoration après le 31/03/2028** : achats datés au 1er janvier, l'acte de 2028 est réputé majoré.
8. Délai de deux ans du PTZ (A.2) : une revente suivie d'un rachat plus de deux ans plus tard rendrait l'acquéreur de nouveau primo-accédant ; le rachat a toujours lieu l'année de la revente, un rachat plus tardif est refusé (B.11).
