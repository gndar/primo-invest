export const RECETTES_CFE = [10000, 32600, 100000] as const;

export type VilleType = { readonly prixM2: number; readonly loyerM2: number; readonly taxeM2: number; readonly orduresM2: number; readonly cfe: readonly [number, number, number] };

export const VILLES: Readonly<Record<string, VilleType>> = {
  'Moyenne nationale': { prixM2: 3311, loyerM2: 14.5, taxeM2: 12.5, orduresM2: 2.75, cfe: [169, 324, 521] },
  Paris: { prixM2: 9712, loyerM2: 28.9, taxeM2: 19.96, orduresM2: 5.01, cfe: [77, 77, 77] },
  Marseille: { prixM2: 3197, loyerM2: 14.7, taxeM2: 17.53, orduresM2: 5.76, cfe: [208, 415, 734] },
  Toulouse: { prixM2: 3250, loyerM2: 12.7, taxeM2: 16.96, orduresM2: 2.74, cfe: [242, 484, 783] },
  Lyon: { prixM2: 4462, loyerM2: 15.1, taxeM2: 13.24, orduresM2: 2.01, cfe: [188, 376, 677] },
  Nice: { prixM2: 4853, loyerM2: 18.6, taxeM2: 18.73, orduresM2: 4.41, cfe: [180, 360, 756] },
  Nantes: { prixM2: 3389, loyerM2: 13.2, taxeM2: 15.35, orduresM2: 2.46, cfe: [200, 399, 672] },
  Montpellier: { prixM2: 3393, loyerM2: 14.1, taxeM2: 20.69, orduresM2: 5.31, cfe: [211, 369, 510] },
  Bordeaux: { prixM2: 4124, loyerM2: 14.6, taxeM2: 17.33, orduresM2: 2.84, cfe: [229, 459, 916] },
  Lille: { prixM2: 3713, loyerM2: 14.3, taxeM2: 11.18, orduresM2: 3.42, cfe: [209, 418, 586] },
  Rennes: { prixM2: 3702, loyerM2: 13.5, taxeM2: 13.52, orduresM2: 3.1, cfe: [179, 359, 687] },
  Reims: { prixM2: 2638, loyerM2: 11.9, taxeM2: 12.3, orduresM2: 2.82, cfe: [152, 304, 513] },
  Toulon: { prixM2: 2701, loyerM2: 13.1, taxeM2: 20.35, orduresM2: 4.02, cfe: [227, 454, 636] },
};
