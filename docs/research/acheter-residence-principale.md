# Acheter la résidence principale : frais, prêt, règles HCSF

État au 21 décembre 2026. Complète `rester-locataire.md` et `fiscalite-2027.md` (§ 5) pour le scénario « Acheter et y vivre ». Ni la loi de finances ni la LFSS pour 2027 ne modifient les règles ci-dessous (`fiscalite-2027.md`, § 4 et § 5) : les valeurs en vigueur fin 2026 s'appliquent à toutes les années simulées (ADR 0007). Légifrance, economie.gouv.fr et le site de la Banque de France refusent l'accès automatisé : les textes sont cités tels que les fiches officielles ou des sources secondaires les donnent ; chaque source secondaire est signalée.

La partie A rassemble les règles de droit, la partie B les conventions de modèle propres au simulateur. L'oracle (`oracle/oracle/achat.py`) et le moteur appliquent toutes deux.

## A. Règles de droit

### A.1 Droits de mutation (bien ancien)

| Règle | Valeur | Source |
|---|---|---|
| Taxe départementale | 3,80% de droit commun, modulable de 1,20% à 4,50% par le département | CGI 1594 D ; https://www.legifiscal.fr/reperes-fiscaux/droits-mutation-titre-onereux-dmto-taux.html (source secondaire, mise à jour du 04/12/2026) |
| Majoration temporaire | Jusqu'à 5% sur délibération du département, pour les actes passés entre le 01/04/2025 et le 31/03/2028 | CGI 1594 D ; loi n° 2025-127 du 14/02/2025 de finances pour 2025, art. 116 ; legifiscal (idem) |
| Primo-accédant | La majoration ne s'applique pas à l'acquisition d'une première résidence principale au sens du prêt à taux zéro (CCH L31-10-3) ; le taux de base reste dû. Le département peut aussi réduire ou exonérer, aucun ne l'avait voté au 01/06/2026 | LF 2025, art. 116 ; question écrite AN n° 4883 (https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE4883.pdf) ; legifiscal |
| Taxe communale additionnelle | 1,20% | CGI 1584 ; legifiscal |
| Frais d'assiette et de recouvrement | 2,37% du montant de la taxe départementale | CGI 1647, V ; legifiscal |
| Assiette | Prix stipulé du bien (hors mobilier) | CGI 683 |

Au taux de 4,50%, les droits valent 4,50% + 1,20% + 2,37% × 4,50% = 5,80665% du prix.

### A.2 Émoluments et contribution de sécurité immobilière

| Règle | Valeur | Source |
|---|---|---|
| Émolument proportionnel de vente (HT), par tranche du prix | 3,870% de 0 à 6 500€ ; 1,596% de 6 500 à 17 000€ ; 1,064% de 17 000 à 60 000€ ; 0,799% au-delà | C. com. A444-91, rédaction de l'arrêté du 28/02/2020, art. 35 (NOR ECOC2003886A), en vigueur depuis le 01/03/2020 : base officielle LEGI de la DILA, export du 08/11/2026, LEGIARTI000041684370, https://echanges.dila.gouv.fr/OPENDATA/LEGI/. Tarif prolongé jusqu'au 29/02/2028 par l'arrêté du 25/02/2026, art. 2 (NOR ECOC2604872A, JO du 28/02/2026), qui ne modifie pas A444-91 : base officielle JORF, même date, JORFTEXT000053593921, https://echanges.dila.gouv.fr/OPENDATA/JORF/ |
| TVA sur les émoluments | 20% | CGI 278 |
| Remise | Facultative, sur la part d'émolument afférente à une assiette d'au moins 100 000€ | C. com. L444-2 ; non appliquée (B.3) |
| Contribution de sécurité immobilière | 0,10% du prix, minimum 15€ | CGI 879 |
| Émoluments de formalités et débours | Montants fixes par formalité et frais avancés par le notaire (cadastre, état hypothécaire, syndic) | C. com. A444-1 et suivants ; saisis (B.3) |

Exemple de contrôle : émolument proportionnel sur 200 000€ = 251,55 + 167,58 + 457,52 + 1 118,60 = 1 995,25€ HT (https://www.empruntis.com/financement/simulation-frais-notaire/frais-d-acquisition/frais-notaire-honoraires/, source secondaire).

### A.3 Garantie et assurance emprunteur

| Règle | Valeur | Source |
|---|---|---|
| Garantie | Caution d'un organisme (tarif libre), hypothèque ou privilège de prêteur de deniers (émoluments réglementés, taxe de publicité foncière). Pas de barème unique | C. com. A444-103 et suivants (hypothèque) ; tarif des sociétés de caution |
| Assurance emprunteur | Non obligatoire légalement, exigée en pratique ; tarif libre, par tête, quotité par emprunteur ; résiliable à tout moment depuis la loi Lemoine | C. consommation L313-30 ; loi n° 2022-270 du 28/02/2022 |

### A.4 Règles du HCSF (décision D-HCSF-2021-7)

| Règle | Valeur | Source |
|---|---|---|
| Fondement et date | Décision du 29/09/2021, en vigueur le 01/01/2022, juridiquement contraignante pour les établissements de crédit | CMF L631-2-1 ; https://www.economie.gouv.fr/hcsf/mesures/mesure-relative-loctroi-de-credits-immobiliers (accès refusé ; repris des extraits de recherche) |
| Taux d'effort | Charges d'emprunt rapportées aux revenus nets de l'emprunteur, au plus 35%, assurance emprunteur comprise | D-HCSF-2021-7 ; question écrite AN n° 13695 (https://www.assemblee-nationale.fr/dyn/16/questions/QANR5L16QE13695.pdf) |
| Numérateur | Charges des crédits seulement : le loyer n'en fait pas partie ; un ménage qui achète sa résidence principale ne paie plus de loyer | D-HCSF-2021-7 (même source) |
| Revenus | Revenus nets avant impôt sur le revenu (avant prélèvement à la source) ; loyers perçus pondérés, en pratique à 70% | Pratique bancaire : https://www.cafpi.fr/credit-immobilier/simulateur/hcsf ; https://e-immobilier.credit-agricole.fr/conseils/financement/comment-calculer-son-taux-d-endettement (sources secondaires) |
| Durée | 25 ans au plus ; 27 ans quand l'entrée en jouissance est différée (neuf, travaux d'au moins 10% du coût total de l'opération) avec un différé d'amortissement de 2 ans au plus | D-HCSF-2021-7, modifiée par D-HCSF-2023-6 du 18/12/2023 (25% auparavant) ; rapport AN n° 2983, https://www.assemblee-nationale.fr/dyn/opendata/RINFANR5L17B2983.html ; question écrite AN n° 13695 |
| Flexibilité | Jusqu'à 20% de la production trimestrielle peut déroger, dont au moins 70% réservés aux résidences principales et 30% aux primo-accédants | D-HCSF-2023 (juin 2023) ; question écrite AN (idem) |

### A.5 Revente et remboursement anticipé

| Règle | Valeur | Source |
|---|---|---|
| Plus-value de la résidence principale | Exonérée d'impôt sur le revenu et de prélèvements sociaux | CGI 150 U, II, 1° ; https://www.service-public.gouv.fr/particuliers/vosdroits/F10864 |
| Indemnités de remboursement anticipé, prêt à taux fixe | Au plus le moins élevé de : 6 mois d'intérêts sur le capital remboursé au taux moyen du prêt ; 3% du capital restant dû avant le remboursement | C. consommation L313-47 à L313-49 et R313-25 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F1669 (vérifié le 16/09/2026) |
| Exonération des indemnités | Vente liée à une mutation professionnelle, à la cessation forcée de l'activité ou au décès de l'emprunteur ou de son conjoint | C. consommation L313-48 ; F1669 |

## B. Conventions du simulateur

1. **Date de l'achat.** Le bien est acheté le 1er janvier de l'année de départ, avant le placement de l'épargne. Un achat à une autre date (« Louer puis acheter ») suppose de liquider des placements en cours et n'est pas traité dans cette note : la saisie est refusée. Un déménagement dans un scénario qui achète est refusé pour la même raison (revente).
2. **Logement équivalent.** Le bien acheté est le logement que le ménage occupe : le scénario « Rester locataire » loue ce même logement au loyer saisi (ADR 0004). Le loyer et les charges locatives disparaissent du budget de l'acheteur.
3. **Frais de notaire.** Droits de mutation (A.1) au taux départemental de 4,50% pour un primo-accédant (le taux réel peut être plus bas dans quelques départements), émolument proportionnel (A.2) sans remise, TVA de 20%, contribution de sécurité immobilière, plus les émoluments de formalités et débours saisis en euros, toutes taxes comprises. Un couple est supposé primo-accédant pour la totalité.
4. **Garantie.** Aucun barème ne fixe les frais de garantie. Ils dépendent de l'emprunt, donc l'achat les porte sous une forme qui dépend de sa date :
   - **achat l'année de départ**, dont l'apport et l'emprunt sont connus à la saisie : `fraisGarantie`, montant en euros ;
   - **achat différé**, dont l'emprunt n'est connu qu'au calcul : `regleGarantie`, avec `partFixe` (euros de l'année de départ, au moins 0) et `taux` (part de l'emprunt, de 0 inclus à 1 exclu). La règle est appliquée à l'emprunt réel de cet achat (`demenagement.md` B.8).
   Un achat différé avec `fraisGarantie`, un achat de l'année de départ avec `regleGarantie`, ou l'absence du champ attendu sont refusés à la saisie. Un montant calculé pour un emprunt ne peut donc pas servir à un autre. Un montant de garantie que le ménage a modifié pour son premier achat ne vaut que pour cet achat.
5. **Apport et emprunt.** Apport saisi. Emprunt = prix + frais de notaire + frais de garantie − apport. Infaisable si l'apport est inférieur aux frais (notaire et garantie) : `apport-inferieur-aux-frais` ; infaisable si l'apport dépasse l'épargne diminuée de l'épargne de précaution : `apport-superieur-a-l-epargne`. La raison porte le montant à corriger (B.13). Avec l'option de B.14, l'épargne de précaution complète l'apport avant ce refus. Un apport supérieur au coût total est refusé à la saisie. Un emprunt nul est un achat comptant.
6. **Prêt.** Taux fixe, mensualités constantes, première échéance fin janvier de l'année d'achat. Capital restant dû après chaque échéance : capital × (1 + taux/12) − mensualité, ramené à zéro à la dernière échéance.
7. **Assurance emprunteur.** Une ligne par personne : taux annuel sur le capital emprunté et quotité (entre 0 et 100%). Cotisation mensuelle constante pendant la durée du prêt = emprunt × Σ (taux × quotité) / 12.
8. **HCSF.** Taux d'endettement = (mensualité + cotisation d'assurance) / somme des revenus nets mensuels avant impôt des personnes du ménage, saisis en euros de l'année de départ. Infaisable au-delà de 35% (`taux-endettement-hcsf`, avec le taux atteint et ce maximum ; sans revenu, aucun taux) ou au-delà de 300 mois (`duree-hcsf`). Le simulateur n'utilise ni la marge de flexibilité ni le différé : un achat dans l'ancien entre en jouissance tout de suite.
9. **Charges du propriétaire.** Taxe foncière, copropriété, entretien et assurance habitation sont saisis par an en euros de l'année de départ, indexés sur l'inflation comme le budget, et payés par douzièmes.
10. **Budget égal.** Chaque mois : versement = budget − mensualité − cotisation d'assurance (tant que le prêt court) − charges du propriétaire. Un versement négatif rend le scénario infaisable (`cout-logement-superieur-au-budget`, première année concernée, avec le montant à corriger de B.13). Le versement est placé selon `rester-locataire.md` (B.1), l'épargne de départ diminuée de l'apport et de l'épargne de précaution aussi.
11. **Valeur du bien.** Prix × produit des `(1 + hausse des prix immobiliers)` des années 0 à `a` au 31 décembre de l'année `a`.
12. **Patrimoine immobilier.** Valeur × (1 − frais de revente) − capital restant dû − indemnités de remboursement anticipé, avec indemnités = min(capital restant dû × taux / 2 ; 3% × capital restant dû), le plafond légal (A.5) sans exonération. Plus-value exonérée (A.5). Patrimoine net liquidable = patrimoine liquide (`rester-locataire.md`, B.11) + patrimoine immobilier. Euros constants : `rester-locataire.md`, B.12.
13. **Montant à corriger.** Une raison d'infaisabilité porte, pour sa première année, ce qui manque ou ce qui dépasse, en euros de l'année de départ (montant de l'année divisé par le produit des `(1 + inflation)` des années 0 à `n − 1`) : frais − apport pour `apport-inferieur-aux-frais` (l'épargne disponible tient lieu d'apport pour un achat différé) ; apport − épargne disponible, ou apports et mobilier − épargne disponible, pour `apport-superieur-a-l-epargne` ; l'opposé du premier versement mensuel négatif pour `cout-logement-superieur-au-budget`. Le budget étant indexé sur l'inflation, l'augmenter de ce montant rend le versement de ce mois nul.
14. **Épargne de précaution utilisable (ADR 0030).** Option du ménage, `menage.epargnePrecautionUtilisable`, vraie ou fausse ; absente, elle est fausse et rien ne change. Vraie, les règles suivantes s'appliquent à tous les achats de tous les scénarios.
    - **Solde mobilisable** `S` : le solde des livrets au 1er janvier de l'année de l'achat, intérêts du 31 décembre précédent compris, après les prélèvements déjà faits ce jour-là.
    - **Épargne disponible** `E`, mesurée le même jour, avant l'achat : au départ, épargne − épargne de précaution − apports et mobilier déjà payés (jamais négative) ; pour un achat différé, celle de `demenagement.md` B.8 ou `scenarios-chaines.md` B.3.
    - **Montant manquant** `M`, jamais négatif : apport saisi − `E` pour un achat au départ ; mobilier − `E` pour un bien loué meublé (`lmnp.md` B.3) ; frais de notaire et de garantie − `E` pour un achat différé qui n'est pas payé comptant. Le montant prélevé est `M`, rien de plus. L'épargne de précaution ne sert ni à réduire l'emprunt d'un achat différé, ni à passer sous 35% d'endettement, ni à payer le logement, ni à compléter un apport saisi inférieur aux frais.
    - **Apport proposé** (saisie, pas moteur) : quand le ménage n'a pas saisi d'apport et que l'épargne disponible ne couvre pas les frais de notaire et de garantie, l'apport proposé est le montant de ces frais, arrondi à l'euro supérieur, dans la limite de l'épargne totale. L'emprunt vaut alors le prix, à quelques euros près. Les frais d'un bien loué comptent la majoration des droits de mutation. Un apport saisi n'est jamais modifié.
    - **Mobilier et apport proposé** (saisie, avec ou sans l'option) : le mobilier d'un bien qui peut être meublé est gardé hors de l'apport proposé. Régime « Automatique » : si l'achat est alors refusé, faute de couvrir les frais ou au-delà de 35% d'endettement, rien n'est gardé et l'apport proposé est celui d'une location nue. Régime meublé choisi : le mobilier est toujours gardé, il faut le payer. La proposition ne vérifie pas le budget mensuel, que seule la simulation connaît : avec un budget tout juste suffisant pour la location nue, l'emprunt plus élevé qui laisse de quoi meubler peut le dépasser (`cout-logement-superieur-au-budget`).
    - **Achat différé** : si `M > 0`, l'apport vaut exactement les frais de notaire et de garantie, et l'emprunt le prix du bien ; la garantie est donc celle d'un emprunt égal au prix (`demenagement.md` B.8).
    - **Faisabilité** : si `M > S`, rien n'est prélevé et le scénario est infaisable avec la raison habituelle, `apport-superieur-a-l-epargne` au départ, `apport-inferieur-aux-frais` pour un achat différé. Le montant à corriger (B.13) devient `M − S`. Aucune raison nouvelle ; les contrôles de durée, d'endettement et de budget restent les mêmes, dans le même ordre.
    - **Reconstitution** : tant qu'un montant prélevé n'est pas entièrement revenu sur les livrets, toute somme qui serait placée y va d'abord, dans la limite de ce qui reste à reconstituer ; seul l'excédent est placé, le même jour. Cela vaut pour le versement mensuel (B.10) et, le 1er janvier, pour le reste d'un achat différé ou le produit d'une revente suivie d'une location. Pendant une reconstitution, les placements sont donc vides. Une reconstitution est achevée quand il reste moins d'un demi-centime.
    - **Cible** : le montant prélevé, en euros courants, sans inflation ni intérêts perdus. L'épargne de précaution n'est pas non plus indexée quand elle reste sur les livrets.
    - **Achats successifs** : un second prélèvement s'ajoute au premier. Les sommes reconstituent les prélèvements dans l'ordre où ils ont été faits.
    - **Intérêts des livrets** au 31 décembre = taux de l'année × (solde de fin d'année avant intérêts − somme des (dépôt du mois `m` × (2`m` − 1) / 24)), `m` de 1 à 12 : un dépôt fait le 1er du mois compte à partir du 16, un retrait fait le 1er janvier ne coûte aucun intérêt de l'année précédente (https://www.service-public.gouv.fr/particuliers/vosdroits/F2365, vérifié le 01/08/2026). Un dépôt du 1er janvier hors versement mensuel suit la règle de `m` = 1. Sans prélèvement, on retrouve `rester-locataire.md` B.8.
    - **Nombre de mois** `moisReconstitution`, par bien : nombre de mois de janvier de l'année de l'achat au mois du versement qui achève la reconstitution, tous deux compris ; achevée par une somme du 1er janvier, nombre de mois écoulés avant elle. 0 sans prélèvement. Avec deux prélèvements pour un même bien (apport et mobilier), le plus grand des deux.
    - **Budget insuffisant** : un versement mensuel nul ou faible ralentit la reconstitution sans rendre le scénario infaisable ; seul un versement négatif le fait (B.10). Le budget mensuel cesse à la retraite, la reconstitution aussi. Inachevée à la dernière année d'activité, `moisReconstitution` est nul (« aucun » dans les cas) : le ménage finit avec moins d'épargne de précaution et aucun placement, ce que le patrimoine liquide montre déjà.
    - **Budget égal (ADR 0004)** : chaque mois, dépenses du logement et des biens + reconstitution + placement = budget. La reconstitution est de l'épargne : elle reste dans le patrimoine liquide.
    - **Ancienneté** : le PEA et le contrat d'assurance vie gardent la date d'ouverture de `rester-locataire.md` B.2 ou de `demenagement.md` B.8, même si leur premier versement attend la fin de la reconstitution.
    - **Sortie**, seulement si l'option est active : `faits.biens[].epargnePrecaution` (`montantPreleve`, `moisReconstitution`) et, à chaque point de la trajectoire, `reconstitution`, part des versements mensuels de l'année allée aux livrets (0 pendant la retraite et sans prélèvement). `versements` et `versementMensuelMoyen` ne comptent que ce qui est placé. Les sommes du 1er janvier n'entrent dans aucun des deux.
    - **Exemple** : épargne 50 000€ dont 10 000€ de précaution, apport 45 000€, 500€ de surplus par mois : 5 000€ prélevés, reconstitués en 10 mois ; les deux derniers versements de l'année, 1 000€, sont placés. Livret à 2,4% : intérêts de 190€, livrets à 10 190€.

## Points ouverts

1. **Texte du HCSF** : décision, FAQ et définition exacte des revenus non lues à la source (accès refusé). Assurance comprise et revenus avant impôt viennent de sources secondaires concordantes.
2. **Taux départemental** : 4,50% retenu pour tous ; quelques départements appliquent moins (3,80%), aucun département n'exonérait les primo-accédants au 01/06/2026. À rendre saisissable si une ville type l'exige.
3. **Indemnités de remboursement anticipé** : le plafond légal est retenu ; beaucoup de contrats les réduisent ou les suppriment en cas de vente. Hypothèse prudente.
4. **Remise sur émoluments** : facultative, non appliquée.
5. **Articles du CGI** non lus sur Légifrance (accès refusé). Le tarif des notaires est tranché : l'arrêté du 25/02/2026, lu dans la base JORF de la DILA, prolonge le tarif de 2020 (art. 2) et ne remplace que deux tableaux propres à l'Alsace-Moselle (art. 3 et 4). La baisse de 2% annoncée par une source privée (Hagnère Patrimoine) n'y figure pas.
6. **Assurance habitation du locataire** : obligatoire (loi n° 89-462, art. 7, g) ; à inclure dans les charges locatives saisies pour que la comparaison reste à coût égal, le simulateur ne l’ajoute pas de lui-même.
7. **Endettement au-delà de 35% (B.14)** : l'épargne de précaution pourrait réduire l'emprunt d'un achat différé jusqu'au maximum. Le simulateur ne le fait pas : hypothèse prudente, qui prélève le moins possible.
8. **Plafond des livrets (B.14)** : après plusieurs années d'intérêts, un solde peut dépasser le plafond ; un dépôt n'est alors plus possible en droit. Le simulateur laisse la reconstitution ramener le solde à son niveau d'avant le prélèvement. L'écart n'existe que pour une épargne de précaution saisie près du plafond et ne porte que sur les intérêts déjà acquis.
