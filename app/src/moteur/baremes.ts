export type Valeur = { readonly valeur: number; readonly reference: string };

export type TrancheEmolument = { readonly plafond: number | null; readonly taux: number };

export type Abattement = { readonly de: number; readonly a: number; readonly taux: number };

export type PalierSurtaxe = { readonly plafond: number | null; readonly taux: number; readonly lissage: number };

export type Bareme = {
  readonly anneeApplication: number;
  readonly impotForfaitaire: Valeur;
  readonly impotAssuranceVieReduit: Valeur;
  readonly csgDeductible: Valeur;
  readonly prelevementsSociauxPlacements: Valeur;
  readonly prelevementsSociauxAssuranceVie: Valeur;
  readonly plafondVersementsPea: Valeur;
  readonly anneesExonerationPea: Valeur;
  readonly anneesAssuranceVie: Valeur;
  readonly abattementAssuranceVieSeul: Valeur;
  readonly abattementAssuranceVieCouple: Valeur;
  readonly seuilPrimesAssuranceVie: Valeur;
  readonly plafondLivretA: Valeur;
  readonly plafondLdds: Valeur;
  readonly taxeDepartementale: Valeur;
  readonly taxeCommunale: Valeur;
  readonly fraisAssiette: Valeur;
  readonly emolumentVente: { readonly tranches: readonly TrancheEmolument[]; readonly reference: string };
  readonly tvaEmoluments: Valeur;
  readonly contributionSecuriteImmobiliere: Valeur;
  readonly minimumContributionSecuriteImmobiliere: Valeur;
  readonly tauxEffortMaxHcsf: Valeur;
  readonly dureeMaxMoisHcsf: Valeur;
  readonly moisInteretsIndemnites: Valeur;
  readonly plafondIndemnitesCapital: Valeur;
  readonly majorationDepartementale: Valeur & { readonly derniereAnnee: number };
  readonly ponderationLoyersHcsf: Valeur;
  readonly plafondMicroFoncier: Valeur;
  readonly abattementMicroFoncier: Valeur;
  readonly forfaitGestionParLocal: Valeur;
  readonly plafondDeficitRevenuGlobal: Valeur;
  readonly anneesReportDeficitFoncier: Valeur;
  readonly anneesLocationApresImputation: Valeur;
  readonly prelevementsSociauxFonciers: Valeur;
  readonly impotPlusValueImmobiliere: Valeur;
  readonly prelevementsSociauxPlusValueImmobiliere: Valeur;
  readonly abattementsPlusValue: { readonly impot: readonly Abattement[]; readonly prelevements: readonly Abattement[]; readonly reference: string };
  readonly surtaxePlusValue: { readonly seuil: number; readonly paliers: readonly PalierSurtaxe[]; readonly reference: string };
  readonly forfaitFraisAcquisition: Valeur;
  readonly forfaitTravaux: Valeur;
  readonly anneesForfaitTravaux: Valeur;
  readonly plafondMicroBic: Valeur;
  readonly abattementMicroBic: Valeur;
  readonly abattementMinimumMicroBic: Valeur;
  readonly anneesDepassementMicroBic: Valeur;
  readonly prelevementsSociauxBic: Valeur;
  readonly tauxAmortissementLocaux: Valeur;
  readonly tauxAmortissementTourisme: Valeur;
  readonly plafondAmortissementFoyer: Valeur;
  readonly plafondAmortissementTourisme: Valeur;
  readonly seuilRecettesLmp: Valeur;
  readonly seuilRecettesCfe: Valeur;
  readonly anneesReferenceCfe: Valeur;
  readonly abattementRevenusActivite: Valeur;
  readonly abattementMinimumRevenusActivite: Valeur;
  readonly abattementMaximumRevenusActivite: Valeur;
  readonly abattementPensions: Valeur;
  readonly abattementMaximumPensions: Valeur;
  readonly anneesReportDeficitBic: Valeur;
};

export const BAREMES: readonly Bareme[] = [
  {
    anneeApplication: 2027,
    impotForfaitaire: { valeur: 0.128, reference: 'CGI art. 200 A' },
    impotAssuranceVieReduit: { valeur: 0.075, reference: 'CGI art. 125-0 A et 200 A ; BOI-RPPM-RCM-20-15' },
    csgDeductible: { valeur: 0.068, reference: 'CGI art. 154 quinquies ; BOI-IR-BASE-20-20' },
    prelevementsSociauxPlacements: { valeur: 0.186, reference: 'CSS art. L136-8 ; loi n° 2025-1403 du 30/12/2025 (LFSS 2026) art. 12' },
    prelevementsSociauxAssuranceVie: { valeur: 0.172, reference: 'CSS art. L136-8 ; loi n° 2025-1403 du 30/12/2025 (LFSS 2026) art. 12' },
    plafondVersementsPea: { valeur: 150000, reference: 'CMF art. L221-30' },
    anneesExonerationPea: { valeur: 5, reference: 'CGI art. 157 et 150-0 A ; BOI-RPPM-RCM-40-50' },
    anneesAssuranceVie: { valeur: 8, reference: 'CGI art. 125-0 A' },
    abattementAssuranceVieSeul: { valeur: 4600, reference: 'CGI art. 125-0 A' },
    abattementAssuranceVieCouple: { valeur: 9200, reference: 'CGI art. 125-0 A' },
    seuilPrimesAssuranceVie: { valeur: 150000, reference: 'CGI art. 125-0 A et 200 A, 1, B, 2° ; BOI-RPPM-RCM-20-15' },
    plafondLivretA: { valeur: 22950, reference: 'CMF art. R221-2' },
    plafondLdds: { valeur: 12000, reference: 'CMF art. L221-27 et D221-103' },
    taxeDepartementale: { valeur: 0.045, reference: 'CGI art. 1594 D ; loi n° 2025-127 du 14/02/2025 (LF 2025) art. 116, primo-accédant' },
    taxeCommunale: { valeur: 0.012, reference: 'CGI art. 1584' },
    fraisAssiette: { valeur: 0.0237, reference: 'CGI art. 1647, V' },
    emolumentVente: {
      tranches: [
        { plafond: 6500, taux: 0.0387 },
        { plafond: 17000, taux: 0.01596 },
        { plafond: 60000, taux: 0.01064 },
        { plafond: null, taux: 0.00799 },
      ],
      reference: 'C. com. art. A444-91 ; arrêté du 28/02/2020 art. 35, prolongé par l’arrêté du 25/02/2026',
    },
    tvaEmoluments: { valeur: 0.2, reference: 'CGI art. 278' },
    contributionSecuriteImmobiliere: { valeur: 0.001, reference: 'CGI art. 879' },
    minimumContributionSecuriteImmobiliere: { valeur: 15, reference: 'CGI art. 879' },
    tauxEffortMaxHcsf: { valeur: 0.35, reference: 'CMF art. L631-2-1 ; décision D-HCSF-2021-7' },
    dureeMaxMoisHcsf: { valeur: 300, reference: 'CMF art. L631-2-1 ; décision D-HCSF-2021-7' },
    moisInteretsIndemnites: { valeur: 6, reference: 'C. consommation art. R313-25' },
    plafondIndemnitesCapital: { valeur: 0.03, reference: 'C. consommation art. R313-25' },
    majorationDepartementale: { valeur: 0.005, derniereAnnee: 2028, reference: 'CGI art. 1594 D ; loi n° 2025-127 du 14/02/2025 (LF 2025) art. 116' },
    ponderationLoyersHcsf: { valeur: 0.7, reference: 'Pratique bancaire ; FAQ HCSF (calcul différentiel exclu)' },
    plafondMicroFoncier: { valeur: 15000, reference: 'CGI art. 32' },
    abattementMicroFoncier: { valeur: 0.3, reference: 'CGI art. 32' },
    forfaitGestionParLocal: { valeur: 20, reference: 'CGI art. 31, I, 1°, e' },
    plafondDeficitRevenuGlobal: { valeur: 10700, reference: 'CGI art. 156, I, 3° ; BOI-RFPI-BASE-30-20' },
    anneesReportDeficitFoncier: { valeur: 10, reference: 'CGI art. 156, I, 3° ; BOI-RFPI-BASE-30-20' },
    anneesLocationApresImputation: { valeur: 3, reference: 'CGI art. 156, I, 3° ; BOI-RFPI-BASE-30-20' },
    prelevementsSociauxFonciers: { valeur: 0.172, reference: 'CSS art. L136-6 et L136-8' },
    impotPlusValueImmobiliere: { valeur: 0.19, reference: 'CGI art. 200 B' },
    prelevementsSociauxPlusValueImmobiliere: { valeur: 0.172, reference: 'CSS art. L136-7 et L136-8' },
    abattementsPlusValue: {
      impot: [
        { de: 6, a: 21, taux: 0.06 },
        { de: 22, a: 22, taux: 0.04 },
      ],
      prelevements: [
        { de: 6, a: 21, taux: 0.0165 },
        { de: 22, a: 22, taux: 0.016 },
        { de: 23, a: 30, taux: 0.09 },
      ],
      reference: 'CGI art. 150 VC',
    },
    surtaxePlusValue: {
      seuil: 50000,
      paliers: [
        { plafond: 60000, taux: 0.02, lissage: 0.05 },
        { plafond: 100000, taux: 0.02, lissage: 0 },
        { plafond: 110000, taux: 0.03, lissage: 0.1 },
        { plafond: 150000, taux: 0.03, lissage: 0 },
        { plafond: 160000, taux: 0.04, lissage: 0.15 },
        { plafond: 200000, taux: 0.04, lissage: 0 },
        { plafond: 210000, taux: 0.05, lissage: 0.2 },
        { plafond: 250000, taux: 0.05, lissage: 0 },
        { plafond: 260000, taux: 0.06, lissage: 0.25 },
        { plafond: null, taux: 0.06, lissage: 0 },
      ],
      reference: 'CGI art. 1609 nonies G ; BOI-RFPI-TPVIE-20',
    },
    forfaitFraisAcquisition: { valeur: 0.075, reference: 'CGI art. 150 VB, II, 3°' },
    forfaitTravaux: { valeur: 0.15, reference: 'CGI art. 150 VB, II, 4°' },
    anneesForfaitTravaux: { valeur: 5, reference: 'CGI art. 150 VB, II, 4°' },
    plafondMicroBic: { valeur: 83600, reference: 'CGI art. 50-0' },
    abattementMicroBic: { valeur: 0.5, reference: 'CGI art. 50-0' },
    abattementMinimumMicroBic: { valeur: 305, reference: 'CGI art. 50-0' },
    anneesDepassementMicroBic: { valeur: 2, reference: 'CGI art. 50-0 ; FAQ LMNP de la DGFiP, mars 2026' },
    prelevementsSociauxBic: { valeur: 0.186, reference: 'CSS art. L136-6 et L136-8 ; loi n° 2025-1403 du 30/12/2025 (LFSS 2026) art. 12' },
    tauxAmortissementLocaux: { valeur: 0.025, reference: 'CGI art. 39 C, I, 2 ; LF 2027 art. 17' },
    tauxAmortissementTourisme: { valeur: 0.015, reference: 'CGI art. 39 C, I, 2 ; LF 2027 art. 17' },
    plafondAmortissementFoyer: { valeur: 10000, reference: 'CGI art. 39 C, I, 2 ; LF 2027 art. 17' },
    plafondAmortissementTourisme: { valeur: 5000, reference: 'CGI art. 39 C, I, 2 ; LF 2027 art. 17' },
    seuilRecettesLmp: { valeur: 23000, reference: 'CGI art. 155, IV, 2' },
    seuilRecettesCfe: { valeur: 5000, reference: 'CGI art. 1647 D, I, 1 ; BOI-IF-CFE-20-20-40-10' },
    anneesReferenceCfe: { valeur: 2, reference: 'CGI art. 1467 A ; BOI-IF-CFE-20-10' },
    abattementRevenusActivite: { valeur: 0.1, reference: 'CGI art. 83, 3°' },
    abattementMinimumRevenusActivite: { valeur: 509, reference: 'CGI art. 83, 3° ; revenus 2025' },
    abattementMaximumRevenusActivite: { valeur: 14555, reference: 'CGI art. 83, 3° ; revenus 2025' },
    abattementPensions: { valeur: 0.1, reference: 'CGI art. 158, 5, a' },
    abattementMaximumPensions: { valeur: 1000, reference: 'CGI art. 158, 5, a ; LF 2027 art. 7' },
    anneesReportDeficitBic: { valeur: 10, reference: 'CGI art. 156, I, 1° ter' },
  },
];
