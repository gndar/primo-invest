import { palette } from '../tokens/tokens';
import type { Part } from '../ui/Classement';

export const PARTS_RETRAITE: readonly [Part, Part, Part] = [
  { libelle: 'Pension', couleur: palette.slate },
  { libelle: 'Revenu du patrimoine', couleur: palette.cyan },
  { libelle: 'Loyers nets', couleur: palette.lavender },
];

export const PRIS_SUR_L_EPARGNE: Part = { libelle: 'Pris sur l’épargne', couleur: palette.yellow };

export const COUT_DU_LOGEMENT: Part = { libelle: 'Coût du logement', couleur: palette.peach };
