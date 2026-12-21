import { marcheDuProfil, type MarcheSaisi, type Valeur } from './marche';

export type { Valeur } from './marche';

type Groupe<C extends string> = Readonly<Record<C, Valeur>>;

const groupe = <const C extends string>(...cles: readonly C[]) => Object.fromEntries(cles.map((c) => [c, null])) as Groupe<C>;

const LOGEMENT = ['ville', 'surface', 'prix', 'loyer', 'charges', 'taxe', 'copropriete', 'entretien', 'assuranceHabitation'] as const;
const PRET = ['taux', 'dureePret', 'assurance', 'garantie', 'formalites'] as const;
const LOCATION = ['recuperables', 'assuranceBailleur', 'relocation', 'bail'] as const;

const MENAGE_VIDE = groupe('personnes', 'age', 'revenu1', 'revenu2', 'tranche', 'epargne', 'precaution', 'budget', 'pension', 'depart', 'duree', 'mode', 'enveloppe');
const RESIDENCE_VIDE = groupe(...LOGEMENT, 'apport', ...PRET, 'attente', 'tauxFutur', ...LOCATION);
const SUIVANTE_VIDE = groupe(...LOGEMENT, 'age');
const LOCATIF_VIDE = groupe('nom', 'ville', 'surface', 'prix', 'loyer', 'apport', 'regime', 'taxe', 'cfe', 'copropriete', 'entretien', ...PRET, ...LOCATION, 'terrain');

export type Menage = typeof MENAGE_VIDE;
export type Residence = typeof RESIDENCE_VIDE;
export type Suivante = typeof SUIVANTE_VIDE;
export type Locatif = typeof LOCATIF_VIDE;

export type Saisie = {
  readonly menage: Menage;
  readonly residence: Residence;
  readonly suivante: Suivante;
  readonly locatifs: readonly Locatif[];
  readonly marche: MarcheSaisi;
};

export const LOCATIFS_MAX = 3;

export const SAISIE_VIDE: Saisie = { menage: MENAGE_VIDE, residence: RESIDENCE_VIDE, suivante: SUIVANTE_VIDE, locatifs: [], marche: marcheDuProfil('central') };

export function ajouterLocatif(s: Saisie, locatif: Partial<Locatif> = {}): Saisie {
  if (s.locatifs.length >= LOCATIFS_MAX) throw new Error(`${LOCATIFS_MAX} biens locatifs au plus`);
  return { ...s, locatifs: [...s.locatifs, { ...LOCATIF_VIDE, ...locatif }] };
}

export const retirerLocatif = (s: Saisie, rang: number): Saisie => ({ ...s, locatifs: s.locatifs.filter((_, i) => i !== rang) });
