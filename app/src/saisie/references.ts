import type { RegleGarantie } from '../moteur/simuler';

export const REFERENCES = {
  tauxPret: 3.72,
  dureePret: 25,
  assuranceEmprunteur: 0.21,
  garantieFixe: 650,
  garantieTaux: 0.01,
  formalites: 1260,
  coproprieteM2: 25,
  chargesLocataireM2: 13,
  entretienM2: 9,
  entretienBailleurM2: 9,
  assuranceProprietaire: 325,
  assuranceLocataire: 193,
  assuranceBailleur: 191,
  relocationM2: 13,
  terrain: 20,
  departALaRetraite: 64,
  dureeRetraite: 26,
} as const;

export const REGLE_GARANTIE: RegleGarantie = { partFixe: REFERENCES.garantieFixe, taux: REFERENCES.garantieTaux };

export const DUREE_BAIL = 2;
export const DUREE_MOBILIER = 10;
