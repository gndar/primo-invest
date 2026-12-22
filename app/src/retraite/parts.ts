import type { ResteAVivre } from '../moteur/simuler';
import { palette } from '../tokens/tokens';
import type { Part } from '../ui/Classement';

export type Composante = Part & { readonly montant: (r: ResteAVivre) => number };

export const SOURCES: readonly Composante[] = [
  { libelle: 'Pension', couleur: palette.slate, montant: (r) => r.pension },
  { libelle: 'Revenu du patrimoine', couleur: palette.cyan, montant: (r) => r.revenuPatrimoine },
  { libelle: 'Loyers nets', couleur: palette.lavender, montant: (r) => r.loyersNets },
];

export const PRIS_SUR_L_EPARGNE: Composante = { libelle: 'Pris sur l’épargne', couleur: palette.yellow, montant: (r) => r.prelevementDeficitRetraite };

export const COUT_DU_LOGEMENT: Composante = { libelle: 'Coût du logement', couleur: palette.peach, montant: (r) => -r.coutLogement };
