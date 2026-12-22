import { marcheDuProfil, PROFIL_PAR_DEFAUT, type MarcheSaisi, type Valeur } from './marche';

export type { Valeur } from './marche';

type Groupe<C extends string> = Readonly<Record<C, Valeur>>;

const groupe = <const C extends string>(...cles: readonly C[]) => Object.fromEntries(cles.map((c) => [c, null])) as Groupe<C>;

const LOGEMENT = ['ville', 'surface', 'prix', 'loyer', 'charges', 'taxe', 'copropriete', 'entretien', 'assuranceHabitation'] as const;
const PRET = ['taux', 'dureePret', 'assurance', 'garantie', 'formalites'] as const;
const LOCATION = ['recuperables', 'assuranceBailleur', 'relocation', 'bail'] as const;

const MENAGE_VIDE = groupe('personnes', 'age', 'revenu1', 'revenu2', 'tranche', 'epargne', 'precaution', 'budget', 'pension', 'depart', 'duree', 'mode', 'enveloppe');
const LOGEMENT_A_ACQUERIR_VIDE = groupe(...LOGEMENT, 'apport', ...PRET, 'attente', 'tauxFutur', ...LOCATION);
const SUIVANTE_VIDE = groupe('demenagement', ...LOGEMENT, 'age');
const LOCATIF_VIDE = groupe('nom', 'ville', 'surface', 'prix', 'loyer', 'apport', 'regime', 'taxe', 'cfe', 'copropriete', 'entretien', ...PRET, ...LOCATION, 'terrain');

export type Menage = typeof MENAGE_VIDE;
export type LogementAAcquerir = typeof LOGEMENT_A_ACQUERIR_VIDE;
export type Suivante = typeof SUIVANTE_VIDE;
export type Locatif = typeof LOCATIF_VIDE;

export type Saisie = {
  readonly menage: Menage;
  readonly logementAAcquerir: LogementAAcquerir;
  readonly suivante: Suivante;
  readonly locatifs: readonly Locatif[];
  readonly marche: MarcheSaisi;
};

export const LOCATIFS_MAX = 3;

export const SAISIE_VIDE: Saisie = { menage: MENAGE_VIDE, logementAAcquerir: LOGEMENT_A_ACQUERIR_VIDE, suivante: SUIVANTE_VIDE, locatifs: [], marche: marcheDuProfil(PROFIL_PAR_DEFAUT) };

const estGroupe = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === 'object' && v !== null;

const memeContenu = (a: unknown, b: unknown): boolean =>
  estGroupe(a) && estGroupe(b) ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((c) => Object.hasOwn(b, c) && memeContenu(a[c], b[c])) : a === b;

export const identiques = (a: Saisie, b: Saisie): boolean => memeContenu(a, b);

export const estVide = (s: Saisie): boolean => identiques(s, SAISIE_VIDE);

export function ajouterLocatif(s: Saisie, locatif: Partial<Locatif> = {}): Saisie {
  if (s.locatifs.length >= LOCATIFS_MAX) throw new Error(`${LOCATIFS_MAX} biens locatifs au plus`);
  return { ...s, locatifs: [...s.locatifs, { ...LOCATIF_VIDE, ...locatif }] };
}

export const retirerLocatif = (s: Saisie, rang: number): Saisie => ({ ...s, locatifs: s.locatifs.filter((_, i) => i !== rang) });
