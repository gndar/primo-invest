# Retraite et reste à vivre

État au 22 décembre 2026. Complète `rester-locataire.md` (enveloppes, partie A) et `acheter-residence-principale.md` pour la phase de retraite. L'oracle (`oracle/oracle/retraite.py`) et le moteur appliquent la partie A et la partie B. Légifrance refuse l'accès automatisé : les articles sont cités tels que les fiches officielles et le BOFiP les donnent.

## A. Règles de droit

### A.1 Pension

| Règle | Valeur | Source |
|---|---|---|
| Revalorisation des pensions de base | Chaque 1er janvier, selon l'évolution des prix à la consommation hors tabac (moyenne sur douze mois) : la pension suit l'inflation | CSS L161-25 ; circulaire Cnav 2025-29 du 22/12/2025 (https://legislation.lassuranceretraite.fr/Pdf/circulaire_cnav_2025_29_22122025.pdf) ; DREES, fiche 04 « La revalorisation des pensions individuelles » (2025) |
| Revalorisations récentes | +5,3% au 01/01/2024, +2,2% au 01/01/2025, +0,9% au 01/01/2026 | service-public.gouv.fr, actualité A17919 ; circulaires Cnav 2024-39 et 2025-29 |

### A.2 Retrait partiel d'un PEA de plus de 5 ans

| Règle | Valeur | Source |
|---|---|---|
| Clôture | Un retrait partiel après 5 ans ne clôture pas le plan ; seul un retrait total le clôture | https://www.service-public.gouv.fr/particuliers/vosdroits/F22449 (vérifié le 15/04/2026) ; F2385 (vérifié le 22/05/2026) ; BOI-RPPM-RCM-40-50-40 § 310 (26/10/2026) |
| Impôt sur le revenu | Gain net exonéré | CGI 157, 5° bis ; BOI-RPPM-RCM-40-50-40 § 310 |
| Prélèvements sociaux | 18,6% du gain net | CSS L136-7, II-5° ; BOI-RPPM-RCM-40-50-40 § 310 et 330 ; LFSS 2026, art. 12 |
| Gain net d'un retrait | Montant du retrait − versements × (montant du retrait / valeur liquidative totale du plan) | BOI-RPPM-RCM-40-50-40 § 240 |
| Retraits suivants | Les versements déjà retenus lors des retraits précédents sont retirés de la base | BOI-RPPM-RCM-40-50-40 § 240 et 330 |

Un retrait avant 5 ans clôt le plan (F22449).

### A.3 Rachat partiel d'assurance vie

| Règle | Valeur | Source |
|---|---|---|
| Produits compris dans un rachat partiel | Montant du rachat − primes non encore remboursées × (montant du rachat / valeur de rachat totale) | BOI-RPPM-RCM-20-10-20-50 (exemple : prime 15 245€, rachat 6 098€ sur une valeur de 18 294€, prime remboursée 5 081,67€, produit 1 016,33€) |
| Primes des rachats suivants | Primes non remboursées en capital lors des rachats antérieurs | BOI-RPPM-RCM-20-10-20-50 |
| Imposition des produits | Celle de `rester-locataire.md` A.2 : avant 8 ans 12,8% ; après 8 ans abattement annuel de 4 600€ ou 9 200€, puis 7,5% ou 12,8% selon les primes non remboursées au 31 décembre précédent ; ou barème sur option ; prélèvements sociaux 17,2% | https://www.service-public.gouv.fr/particuliers/vosdroits/F22414 (vérifié le 15/04/2026) ; CGI 125-0 A ; BOI-RPPM-RCM-20-15 |
| Abattement | Annuel, pour l'ensemble des contrats d'un même contribuable | F22414 |

La rente viagère d'un contrat d'assurance vie (CGI 158, 6) est hors périmètre : le simulateur modélise des rachats programmés, pas une conversion en rente auprès d'un assureur.

### A.4 Cession partielle sur un compte-titres

| Règle | Valeur | Source |
|---|---|---|
| Prix d'acquisition des titres cédés | Prix moyen pondéré d'acquisition, obligatoire pour des titres fongibles | CGI 150-0 D, 3 ; BOI-RPPM-PVBMI-20-10-20-40 (20/12/2019) |
| Imposition | PFU 12,8% + 18,6%, ou barème sur option globale | `rester-locataire.md` A.3 ; F21618 |

Pour un portefeuille diversifié vendu en proportion, le prix moyen pondéré revient à : plus-value d'une cession = montant cédé − versements restants × (montant cédé / valeur totale), comme pour le PEA et l'assurance vie.

## B. Conventions du simulateur

1. **Saisie.** Âge du ménage au 1er janvier de l'année de départ, âge de départ à la retraite (entier strictement supérieur à l'âge), durée de la retraite en années (entier, au moins 1), pension mensuelle en euros de l'année de départ (nette, montant que le ménage dépense), mode « Rente » ou « Capital préservé ». Âges et durée entiers.
2. **Année de la retraite.** `anneeRetraite = anneeDepart + ageDepart − age`. La retraite commence le 1er janvier de cette année et dure `duree` années. La série d'hypothèses doit couvrir exactement `anneeDepart` à `anneeRetraite + duree − 1` : une série plus courte ou plus longue est refusée.
3. **Phase d'activité.** Elle suit `rester-locataire.md` et `acheter-residence-principale.md` sur les années `anneeDepart` à `anneeRetraite − 1`. Le budget mensuel cesse à la retraite : plus aucun versement. La trajectoire du patrimoine continue pendant la retraite (B.18) : elle couvre toute la série d'hypothèses.
4. **Indice des prix.** `I(a)` = produit des `(1 + inflation)` des années `anneeDepart` à `a − 1` (1 pour l'année de départ). Un flux de l'année `a` exprimé en euros de l'année de départ vaut `montant × I(a)` en euros courants ; un flux courant de l'année `a` vaut `flux / I(a)` en euros constants.
5. **Pension.** Indexée sur l'inflation (A.1) : `pension × I(a)` en euros courants, constante en euros constants.
6. **Retrait annuel.** Le retrait brut de l'année, fixé par le mode (B.9, B.10) et complété en cas de déficit (B.19), est fait le 1er janvier, puis versé en douze mensualités égales sans rendement. Le capital restant croît ensuite sur l'année d'un facteur `1 + rendementPlacements` de l'année (pas de flux mensuel pendant la retraite).
7. **Répartition du retrait.** Proportionnelle à la valeur de chaque poche (PEA et compte-titres de débordement, ou contrat seul). Part retirée `φ = retrait / valeur des placements`, plafonnée à 1. Dans chaque poche : gain retiré = `φ × (valeur − versements)` ; puis valeur et versements sont multipliés par `1 − φ` (A.2, A.3, A.4).
8. **Impôt d'un retrait.** Celui de `rester-locataire.md` B.10, appliqué aux gains retirés (`φ ×` gain de chaque poche), avec l'ancienneté `anneeRetrait − anneeDepart` :
   - PEA : ancienneté d'au moins 5 ans exigée (B.11) ; prélèvements sociaux 18,6% × max(0, gain retiré) ;
   - compte-titres : gain retiré dans l'assiette des plus-values mobilières ;
   - assurance vie : produits = max(0, gain retiré) ; avant 8 ans 12,8% ; après 8 ans abattement annuel entier puis 7,5% sur la fraction `min(1, seuil / primes)` où `primes` sont les primes non remboursées avant le retrait, 12,8% au-delà ;
   - impôt sur le revenu retenu = min(PFU, barème), barème au taux de la tranche marginale saisie × (1 − 6,8%).
   Un gain retiré négatif ne crée pas de crédit d'impôt ; les moins-values ne sont pas reportées.
9. **Mode Rente.** Retrait brut de l'année `a` = `R × I(a)`, indexé sur l'inflation, tel que le capital soit épuisé par le dernier retrait. Avec `C` la valeur des placements au 1er janvier de `anneeRetraite` et `g(a) = 1 + rendementPlacements(a)` :
   `R = C / Σ_{k=0}^{duree−1} [ I(anneeRetraite + k) / Π_{j=0}^{k−1} g(anneeRetraite + j) ]`.
   Après une année de déficit (B.19), la rente est recalculée au 1er janvier suivant sur le capital et les années qui restent : retrait brut de l'année `a` = `C(a) / Σ_{k=0}^{n−1} [ (I(a + k) / I(a)) / Π_{j=0}^{k−1} g(a + j) ]`, où `n` est le nombre d'années de retraite restantes, `a` comprise. Sans déficit, cette formule redonne `R × I(a)` chaque année.
   Le dernier retrait prend toute la valeur restante.
10. **Mode Capital préservé.** Retrait brut de l'année `a` = `max(0, C(a) × (1 − (1 + inflation(a)) / g(a)))` où `C(a)` est la valeur des placements au 1er janvier de `a` : le capital restant suit l'inflation de l'année. Une année où le rendement est inférieur à l'inflation, le mode ne retire rien et la perte n'est pas rattrapée. Un déficit (B.19) réduit aussi `C` : le capital préservé ensuite est celui qui reste, jamais reconstitué.
11. **PEA de moins de 5 ans.** Une retraite qui commence moins de 5 ans après l'ouverture du PEA (`ageDepart − age < 5`) est refusée pour un scénario en PEA : le premier retrait clôturerait le plan.
12. **Épargne de précaution.** Elle reste placée sur les livrets et continue de produire des intérêts ; elle n'entre pas dans le revenu du patrimoine. Elle ne sert, en dernier recours, qu'à couvrir un déficit (B.19). Prélevée pour un achat et non reconstituée avant la retraite (`acheter-residence-principale.md` B.14), elle garde son solde : plus rien ne la reconstitue.
13. **Coût du logement.** Mensuel, en euros courants de l'année `a` :
    - locataire : loyer × produit des `(1 + hausseLoyers)` des années `anneeDepart` à `a − 1` + charges × `I(a)` ; un déménagement daté pendant la retraite s'applique ;
    - propriétaire de la résidence principale : (taxe foncière + copropriété + entretien + assurance habitation) × `I(a)` / 12, plus la moyenne mensuelle des échéances de crédit (mensualité et assurance) payées dans l'année si le prêt court encore. Une résidence principale payée ne coûte plus que ses charges.
14. **Loyers nets.** Composante du reste à vivre réservée aux biens locatifs, nulle sans bien locatif. Les biens loués sont conservés pendant toute la retraite, sous le régime fiscal retenu pour le scénario (`locatif-nu.md` B.8, `lmnp.md` B.9). Chaque année de retraite `a` applique, bien par bien, les flux et la fiscalité de la phase d'activité (`locatif-nu.md` B.5 à B.7, `lmnp.md` B.4 à B.7) : mêmes indexations, même rotation des locataires, même stock de déficits, mêmes dotations d'amortissement, échéances de crédit tant que le prêt court. Loyers nets courants de l'année = somme sur les biens de 12 × (loyer encaissé + charges récupérées − gestion) − charges du propriétaire − relocation − échéances de crédit (mensualité et assurance) payées dans l'année − impôt foncier ou BIC de l'année `a − 1` − cotisation foncière des entreprises de l'année `a` (`lmnp.md` B.13). Ils sont dépensés dans l'année : ils ne s'ajoutent pas aux placements. Ils peuvent être négatifs et créer un déficit (B.19). Le reste à vivre les prend en euros constants : loyers nets courants / 12 / `I(a)`.
15. **Reste à vivre de l'année.** Par mois en euros constants : `pension + revenu du patrimoine + loyers nets + prélèvement du déficit − coût du logement`, où revenu du patrimoine = (retrait brut du mode − son impôt) / 12 / `I(a)`, prélèvement du déficit = montant de B.19, nul sans déficit, et coût du logement = coût courant / `I(a)`.
16. **Reste à vivre à la retraite.** Moyenne des restes à vivre des années de retraite ; chaque composante est la moyenne de ses valeurs annuelles. Il n'est jamais négatif : une année de déficit vaut 0 une fois le manque prélevé, ou écarte le scénario (B.19).
17. **Capital restant.** Au 31 décembre de chaque année de retraite : patrimoine liquide = valeur des placements − impôt à la liquidation (`rester-locataire.md` B.10, ancienneté `a − anneeDepart + 1`) − impôt foncier ou BIC de l'année `a` restant dû (`locatif-nu.md` B.10) + épargne de précaution, en euros courants et en euros constants (divisé par `I(a + 1)`, `rester-locataire.md` B.12).
18. **Trajectoire du patrimoine pendant la retraite.** Le point de l'année de retraite `a` est pris au 31 décembre, après le retrait de l'année (`rester-locataire.md` B.9) :
    - versements : 0 ;
    - impôts : impôt à la liquidation des placements restants, ancienneté `a − anneeDepart + 1`, plus, pour les biens locatifs, impôt foncier ou BIC de l'année `a` et impôt de revente ;
    - patrimoine liquide : le capital restant de B.17, au centime près ; la trajectoire du patrimoine et celle du capital restant ne divergent pas ;
    - patrimoine immobilier : celui de `acheter-residence-principale.md` B.11 et B.12, avec le capital restant dû après les échéances payées jusqu'au 31 décembre de `a` (B.13) ; pour un bien locatif, moins l'impôt de revente de `locatif-nu.md` B.9 ou `lmnp.md` B.10, durée de détention `a − anneeDepart + 1` ; nul pour un locataire sans bien ;
    - fiscalité locative du point : celle de `locatif-nu.md` B.11 et `lmnp.md` B.12 ;
    - patrimoine net liquidable : patrimoine liquide + patrimoine immobilier ; euros constants divisés par `I(a + 1)`.
    Le patrimoine net liquidable existe ainsi à l'année de la retraite et au-delà : un événement de marché peut tomber sur une année de retraite. L'horizon proposé pour comparer est la dernière année d'activité, `anneeRetraite − 1` : au 31 décembre de `anneeRetraite`, le premier retrait est déjà dépensé, et le scénario qui a le plus de placements paraîtrait perdre le plus. Au-delà, la Synthèse dit que l'argent dépensé à la retraite n'est pas compté.
19. **Déficit à la retraite (ADR 0031).** Tout se calcule au 1er janvier de l'année de retraite `a`, en euros courants, avant le rendement et les intérêts de l'année :
    - **Besoin** `B` = coût du logement de l'année (B.13) − loyers nets de l'année (B.14) − 12 × pension × `I(a)`. Retrait du mode `W` (B.9, B.10), impôt `T(W)` (B.8). Déficit `D = B − (W − T(W))`. En dessous d'un demi-centime, il n'y a pas de déficit.
    - **Placements d'abord.** Le retrait total `X` de l'année, `X ≥ W`, est le plus petit tel que `X − T(X) = B`. `T(X)` est l'impôt de B.8 calculé une seule fois sur le retrait total : un seul abattement annuel d'assurance vie, une seule comparaison entre PFU et barème, un prélèvement proportionnel dans chaque poche (B.7). `X − T(X)` croît avec `X` : la solution est unique. Si tous les placements `C(a)` ne suffisent pas, `X = C(a)`.
    - **Livrets ensuite.** Le reste, `B − (X − T(X))`, est pris sur le solde des livrets, intérêts du 31 décembre précédent compris, sans impôt. La somme prélevée ne produit pas d'intérêts en `a`.
    - **Sinon infaisable.** S'il manque encore au moins un demi-centime, le scénario est infaisable : `deficit-retraite-non-finance`, année `a`, aucun bien désigné, montant = ce qui manque après avoir tout pris / 12 / `I(a)`, par mois en euros de l'année de départ. Une pension saisie plus haute de ce montant couvre l'année `a`, pas forcément les suivantes. Si le refus `statut-lmp` (`lmnp.md` B.8) tombe la même année, il l'emporte.
    - **Années suivantes.** Elles partent du capital qui reste : la rente est recalculée (B.9), le capital préservé est le capital réduit (B.10). Un excédent ultérieur est dépensé, comme tout reste à vivre : il ne reconstitue ni les placements ni les livrets.
    - **Krach.** Le prélèvement précède la baisse de l'année, comme tout retrait (B.6). En capital préservé, l'année du krach ne donne aucun retrait du mode : si la pension ne couvre pas le logement, tout le manque est un déficit. En rente, la série connue d'avance fixe la rente recalculée (B.9).
    - **Épargne de précaution utilisable (ADR 0030).** L'option ne porte que sur les achats. Un déficit prend les livrets qu'elle soit active ou non, dans la limite du solde réel, même si une reconstitution est inachevée. Il ne change ni `montantPreleve`, ni `moisReconstitution`, et n'est jamais reconstitué.
    - **Régime par défaut (ADR 0016).** Le critère ne change pas : le patrimoine final baisse du déficit et le reste à vivre de l'année vaut 0, donc le manque compte une seule fois. Une combinaison infaisable est écartée comme les autres.
    - **Sortie.** Par année de retraite : `retrait` et `impots` restent ceux du mode seul ; `deficitRetraite` donne, en euros courants, `retrait` = `X − W`, `impots` = `T(X) − T(W)` et `livrets` ; `prelevementDeficitRetraite` = (`deficitRetraite.retrait` − `deficitRetraite.impots` + `deficitRetraite.livrets`) / 12 / `I(a)`, par mois en euros constants. `resteAVivre.prelevementDeficitRetraite` en est la moyenne sur la retraite. Les impôts payés (`impots-payes.md`) comptent `T(X)`. Ces champs valent 0 sans déficit ; un cas de l'oracle ne les écrit que pour un scénario qui a au moins une année de déficit.
    - **Exemple.** Compte-titres de 120 000€ dont 60 000€ de gain, tranche à 30%, aucun retrait du mode, besoin de 6 000€ : impôt = 31,4% × 50% × `X`, donc `X` = 6 000 / 0,843 = 7 117,44€, dont 1 117,44€ d'impôt.

## Points ouverts

1. **Tranche marginale à la retraite** : la tranche saisie s'applique aux retraits (ADR 0007), alors qu'elle baisse souvent à la retraite.
2. **Pension nette d'impôt** : la pension saisie est le montant dépensable ; l'impôt sur la pension n'est pas recalculé. Pour le statut de loueur professionnel, elle est prise telle quelle, ce qui est prudent (`lmnp.md` B.8, ADR 0017).
3. **Rendement à la retraite** : les placements gardent le rendement des hypothèses de marché, sans désensibilisation vers des actifs moins risqués.
4. **Reste à vivre moyen** : une moyenne sur la durée de la retraite lisse la fin d'un prêt ou une hausse des loyers plus rapide que l'inflation ; la trajectoire annuelle donne le détail.
5. **Prélèvements sociaux annuels du fonds en euros** : l'assurance vie est taxée au rachat seulement, comme pendant la phase d'activité.
6. **Biens locatifs à la retraite** : conservés et loués jusqu'à la fin de la retraite ; ni revente ni reprise du bien pour l'habiter. La tranche marginale saisie s'applique aussi aux revenus fonciers et BIC de la retraite (point 1).
7. **Prélèvement en une fois au 1er janvier (B.19)** : le déficit de toute l'année perd un an de rendement, ce qui est prudent une année ordinaire. L'année d'un krach, il échappe à la baisse, ce qui est favorable ; c'est déjà la convention de tout retrait (B.6).
8. **Excédent puis déficit (B.19)** : le mode Rente verse la même rente en euros constants même si un déficit est prévisible plus tard. Un ménage prudent garderait l'excédent des premières années ; le simulateur le compte comme dépensé.
9. **Livrets avant ou après les placements (B.19)** : prendre les livrets d'abord éviterait un impôt. L'ordre retenu garde l'épargne de précaution le plus longtemps possible.
10. Articles du CGI et du CSS non lus sur Légifrance : à revérifier avant la publication.
