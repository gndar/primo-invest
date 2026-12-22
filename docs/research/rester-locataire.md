# Rester locataire : enveloppes de placement et règles de calcul

État au 21 décembre 2026. Complète `fiscalite-2027.md` (§ 3 et § 6) pour le scénario « Rester locataire ». Sources : service-public.fr (fiches vérifiées entre avril et août 2026) et BOFiP. Légifrance refuse l'accès automatisé : les articles du CGI, du CMF et du CSS sont cités tels que les fiches officielles les donnent. Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 3 et § 6) : les valeurs 2026 s'appliquent à toutes les années simulées (ADR 0007).

La partie A rassemble les règles de droit, la partie B les conventions de modèle propres au simulateur. L'oracle (`oracle/oracle/locataire.py`) et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 PEA

| Règle | Valeur | Source |
|---|---|---|
| Plafond des versements, PEA classique | 150 000€ par plan ; les gains n'entrent pas dans le plafond | CMF L221-30 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F2385 (vérifié le 22/05/2026) |
| Titulaire | Un PEA par personne, pas de compte joint ; chaque époux ou partenaire de Pacs soumis à imposition commune peut ouvrir le sien | F2385 |
| Point de départ de l'ancienneté | Date du premier versement | F2385 |
| Retrait avant 5 ans | Clôture du plan. Gain net = valeur liquidative − total des versements, imposé à 12,8% (CGI 200 A) ou, sur option, au barème ; il suit le régime des plus-values de cession de valeurs mobilières (CGI 150-0 A à 150-0 F) | https://www.service-public.gouv.fr/particuliers/vosdroits/F22449 (vérifié le 15/04/2026) ; BOI-RPPM-RCM-40-50 |
| Retrait après 5 ans | Gain exonéré d'impôt sur le revenu (CGI 157) | F22449 |
| Prélèvements sociaux | Dus quelle que soit la date du retrait, au taux des revenus du patrimoine et produits de placement : 18,6% (CSG 10,6%, CRDS 0,5%, solidarité 7,5%) | F22449 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F2329 (vérifié le 30/06/2026) ; LFSS 2026 (loi n° 2025-1403), art. 12 ; CSS L136-8 |

Le PEA PME-ETI (225 000€ cumulés) est hors périmètre : il ne reçoit que des titres de PME et d'ETI.

### A.2 Assurance vie (primes versées depuis le 27/09/2017)

| Règle | Valeur | Source |
|---|---|---|
| Rachat avant 8 ans | Produits imposés à 12,8% ou, sur option, au barème | CGI 125-0 A ; https://www.service-public.gouv.fr/particuliers/vosdroits/F22414 (vérifié le 15/04/2026) |
| Rachat après 8 ans | Abattement annuel de 4 600€ (personne seule) ou 9 200€ (couple soumis à imposition commune), tous contrats confondus ; puis 7,5% sur la fraction des produits attachée aux primes dans la limite de 150 000€, 12,8% au-delà ; ou barème sur option | F22414 ; CGI 125-0 A ; BOI-RPPM-RCM-20-10-20-50 (30/06/2022) |
| Seuil de 150 000€ | Seuil personnel, par bénéficiaire. Pour des époux ou partenaires de Pacs, il est admis de retenir la moitié du total des primes. Primes non remboursées au 31 décembre de l'année précédant le rachat | https://bofip.impots.gouv.fr/doctrine/BOI-RPPM-RCM-20-15 (21/06/2021) |
| Fraction à 7,5% | Produits imposables × 150 000 / primes versées depuis le 27/09/2017, si ces primes dépassent 150 000€ ; sinon tous les produits | BOI-RPPM-RCM-20-15 |
| Ordre d'imputation de l'abattement | D'abord sur la fraction à 7,5%, puis sur la fraction à 12,8% (pour un contrat sans prime antérieure au 27/09/2017) | BOI-RPPM-RCM-20-10-20-50, § 287 et 288 |
| Prélèvements sociaux | 17,2% : l'assurance vie est exclue de la hausse de CSG de la LFSS 2026 | F22414 ; F2329 |

### A.3 Compte-titres

| Règle | Valeur | Source |
|---|---|---|
| Plus-value | Prix de vente − prix d'achat | https://www.service-public.gouv.fr/particuliers/vosdroits/F21618 (vérifié le 15/04/2026) ; CGI 150-0 A à 150-0 F |
| Imposition par défaut | PFU 31,4% : 12,8% d'impôt sur le revenu, 18,6% de prélèvements sociaux | F21618 ; CGI 200 A ; LFSS 2026, art. 12 |
| Option pour le barème | Option globale, annuelle ; depuis les revenus 2026, on peut y renoncer si elle est défavorable. Abattement pour durée de détention réservé aux titres acquis avant 2018 | F21618 |
| Moins-values | Imputables sur les plus-values de même nature de l'année, puis des 10 années suivantes ; jamais sur le revenu global | F21618 |

### A.4 CSG déductible

| Règle | Valeur | Source |
|---|---|---|
| Revenus imposés au barème | 6,8 points de CSG déductibles du revenu imposable de l'année de paiement | F2329 ; CGI 154 quinquies |
| Revenus au PFU, exonérés ou partiellement exonérés | Aucune CSG déductible | F2329 ; https://bofip.impots.gouv.fr/doctrine/BOI-IR-BASE-20-20 (24/07/2017) |

### A.5 Épargne de précaution

| Règle | Valeur | Source |
|---|---|---|
| Livret A | Plafond 22 950€ par personne ; intérêts calculés par quinzaine, ajoutés au capital le 31 décembre, même au-delà du plafond ; exonérés d'impôt sur le revenu et de prélèvements sociaux | https://www.service-public.gouv.fr/particuliers/vosdroits/F2365 (vérifié le 01/08/2026) ; CMF R221-2 ; CGI 157, 7° |
| LDDS | Plafond 12 000€ par personne ; mêmes règles d'intérêts et d'exonération | https://www.service-public.gouv.fr/particuliers/vosdroits/F2368 (vérifié le 01/08/2026) ; CMF L221-27, D221-103 ; CGI 157, 9° quater |

## B. Conventions du simulateur

1. **Pas de temps.** Le calcul est mensuel. Le rendement annuel `r` de l'année est converti en taux mensuel équivalent `(1 + r)^(1/12) − 1`. Chaque mois : le versement est placé en début de mois, puis tout le capital placé croît d'un mois.
2. **Départ.** L'épargne, diminuée de l'épargne de précaution, est placée le 1er janvier de l'année de départ, avant le premier versement. Le PEA et le contrat d'assurance vie sont ouverts ce jour-là.
3. **Budget et logement.** Le budget mensuel est indexé sur l'inflation, le loyer sur la hausse des loyers, les charges locatives sur l'inflation. Les montants saisis sont en euros de l'année de départ ; la revalorisation a lieu chaque 1er janvier à partir de la deuxième année : montant de l'année `n` = montant saisi × produit des `(1 + taux)` des années 0 à `n − 1`.
4. **Surplus.** Versement mensuel = budget − loyer − charges. Un versement négatif rend le scénario infaisable, avec la raison `cout-logement-superieur-au-budget` et la première année concernée : le simulateur ne puise pas dans l'épargne pour se loger pendant l'activité. À la retraite, un déficit est pris sur l'épargne (`retraite.md` B.19).
5. **Déménager.** Un événement daté remplace, à partir du 1er janvier de son année, le loyer et les charges par ceux du nouveau logement. Ces montants sont saisis en euros de l'année de départ et indexés comme ceux du logement initial.
6. **Plafond du PEA.** Un PEA par personne : plafond total 150 000€ × nombre de personnes. Les versements au-delà vont sur un compte-titres ; l'année où le plafond est atteint est un fait du scénario.
7. **Couple.** Versements répartis à parts égales : le seuil de 150 000€ de l'assurance vie devient 150 000€ × nombre de personnes, l'abattement est celui du foyer.
8. **Épargne de précaution.** Placée sur Livret A puis LDDS, exonérée. Intérêts du 31 décembre = solde × taux de l'année (solde constant dans l'année, les quinzaines donnent ce montant). Une épargne de précaution supérieure à (22 950 + 12 000)€ × nombre de personnes est refusée ; une épargne inférieure à l'épargne de précaution aussi. Un achat peut en prélever une partie si le ménage l'a choisi (`acheter-residence-principale.md` B.14) ; rester locataire n'y touche jamais.
9. **Point de trajectoire.** Le point de l'année `a` est le patrimoine au 31 décembre de `a`, liquidé le 1er janvier de `a + 1`. Ancienneté du PEA et du contrat : `a − année de départ + 1` années révolues. Le PEA est exonéré d'impôt sur le revenu à partir de 5 ans, le contrat bénéficie du régime des 8 ans à partir de 8 ans.
10. **Impôt à la liquidation.**
    - Plus-values mobilières de l'année = gain du compte-titres + gain du PEA s'il a moins de 5 ans, compensés entre eux ; assiette = max(0, somme).
    - Prélèvements sociaux = 18,6% × assiette mobilière + 18,6% × max(0, gain du PEA de 5 ans ou plus) + 17,2% × max(0, produits de l'assurance vie).
    - Impôt au PFU = 12,8% × assiette mobilière + impôt forfaitaire de l'assurance vie (12,8% avant 8 ans ; après 8 ans, A.2 avec l'abattement).
    - Impôt au barème = tranche marginale × (1 − 6,8%) × (assiette mobilière + produits de l'assurance vie diminués de l'abattement s'il s'applique, sans descendre sous zéro). La CSG déductible ne porte que sur la part imposée au barème, après abattement (A.4).
    - Impôt sur le revenu retenu = le plus petit des deux : l'option est globale et révocable si défavorable (A.3). La tranche marginale saisie s'applique à tout le revenu (ADR 0007).
    - Aucun arrondi intermédiaire ; les montants sont arrondis au centime à l'affichage.
11. **Patrimoine.** Patrimoine liquide = valeur des placements − impôt à la liquidation + épargne de précaution. Pas de bien immobilier : patrimoine net liquidable = patrimoine liquide.
12. **Euros constants.** Montant de l'année `a` divisé par le produit des `(1 + inflation)` des années 0 à `a` : il est ramené au pouvoir d'achat du 1er janvier de l'année de départ.

## Points ouverts

1. **CSG déductible et abattement de l'assurance vie** : le BOFiP exclut la déduction pour les produits « partiellement exonérés » sans viser l'abattement. Le simulateur ne déduit la CSG que sur la part imposée après abattement.
2. **Option pour le barème** : la tranche marginale saisie est supposée inchangée par l'ajout du gain de liquidation (ADR 0007). Un gain important ferait monter la tranche réelle.
3. **Taux du Livret A** : hypothèse de marché (1,7% du 01/08/2026 au 31/01/2027, F2365), pas un barème.
4. Articles du CGI, du CMF et du CSS non lus sur Légifrance (refus d'accès automatisé) : à revérifier avant la publication.
