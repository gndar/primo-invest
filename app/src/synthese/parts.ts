import { palette } from '../tokens/tokens';
import type { Part } from '../ui/Classement';

export const PARTS: readonly [Part, Part] = [
  { libelle: 'Liquide', couleur: palette.cyan },
  { libelle: 'Immobilier', couleur: palette.lavender },
];
