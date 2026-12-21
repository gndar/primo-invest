import type { ValeurSourcee } from '../moteur/simuler';

export type Mesure = ValeurSourcee & { readonly precision: string };

type MontantsCfe = readonly [number, number, number];

export type EstimationCfe = { readonly territoire: string; readonly montants: MontantsCfe; readonly source: string; readonly date: string };

export const RECETTES_CFE = [10000, 32600, 100000] as const;

export type VilleType = { readonly prixM2: Mesure; readonly loyerM2: Mesure; readonly taxeM2: Mesure; readonly cfe: EstimationCfe };

const ville = (prix: number, loyerHorsCharges: number, taxeFonciere: number, territoire: string, communeCfe: string, montantsCfe: MontantsCfe): VilleType => ({
  prixM2: { valeur: prix, precision: 'médiane 2025', source: 'DGFiP, demandes de valeurs foncières (DVF) 2025', date: '2026-10-20' },
  loyerM2: {
    valeur: loyerHorsCharges,
    precision: 'hors charges, estimé',
    source: 'Estimations ANIL, à partir des données du Groupe SeLoger et de leboncoin, 3e trimestre 2025, ramenées hors charges par estimation',
    date: '2025-12-11',
  },
  taxeM2: {
    valeur: taxeFonciere,
    precision: 'à remplacer par celle de l’avis du bien',
    source: `DGFiP Statistiques n° 34, moyenne 2024, ${territoire}`,
    date: '2025-05',
  },
  cfe: { territoire: communeCfe, montants: montantsCfe, source: 'DGFiP, bases minimum (REI) revalorisées à 2027 et taux de CFE', date: '2025' },
});

export const VILLES: Readonly<Record<string, VilleType>> = {
  'Moyenne nationale': ville(3311, 14.5, 12.5, 'France entière', 'médiane nationale', [169, 324, 521]),
  Paris: ville(9712, 28.9, 19.96, 'intercommunalité Métropole du Grand Paris', 'Paris', [77, 77, 77]),
  Marseille: ville(3197, 14.7, 17.53, 'intercommunalité Métropole d’Aix-Marseille-Provence', 'Marseille', [208, 415, 734]),
  Toulouse: ville(3250, 12.7, 16.96, 'intercommunalité Toulouse Métropole', 'Toulouse', [242, 484, 783]),
  Lyon: ville(4462, 15.1, 13.24, 'intercommunalité Métropole de Lyon', 'Lyon', [188, 376, 677]),
  Nice: ville(4853, 18.6, 18.73, 'intercommunalité Métropole Nice Côte d’Azur', 'Nice', [180, 360, 756]),
  Nantes: ville(3389, 13.2, 15.35, 'intercommunalité Nantes Métropole', 'Nantes', [200, 399, 672]),
  Montpellier: ville(3393, 14.1, 20.69, 'intercommunalité Montpellier Méditerranée Métropole', 'Montpellier', [211, 369, 510]),
  Bordeaux: ville(4124, 14.6, 17.33, 'intercommunalité Bordeaux Métropole', 'Bordeaux', [229, 459, 916]),
  Lille: ville(3713, 14.3, 11.18, 'intercommunalité Métropole Européenne de Lille', 'Lille', [209, 418, 586]),
  Rennes: ville(3702, 13.5, 13.52, 'intercommunalité Rennes Métropole', 'Rennes', [179, 359, 687]),
  Reims: ville(2638, 11.9, 12.3, 'intercommunalité CU du Grand Reims', 'Reims', [152, 304, 513]),
  Toulon: ville(2701, 13.1, 20.35, 'intercommunalité Métropole Toulon-Provence-Méditerranée', 'Toulon', [227, 454, 636]),
};
