import { marcheDuProfil, PROFIL_PAR_DEFAUT, type MarcheSaisi, type Valeur } from './marche';

export type { Valeur } from './marche';

type ValeursDe<C extends string> = Readonly<Record<C, Valeur>>;

const sansReponse = <const C extends string>(...cles: readonly C[]) => Object.fromEntries(cles.map((c) => [c, null])) as ValeursDe<C>;

const LOGEMENT_SANS_VILLE = ['surface', 'prix', 'loyer', 'charges', 'taxe', 'copropriete', 'entretien', 'assuranceHabitation'] as const;
const LOGEMENT = ['ville', ...LOGEMENT_SANS_VILLE] as const;
const PRET = ['taux', 'dureePret', 'assurance', 'garantie', 'formalites'] as const;
const LOCATION = ['recuperables', 'assuranceBailleur', 'relocation', 'bail'] as const;

const MENAGE_VIDE = sansReponse('personnes', 'age', 'revenu1', 'revenu2', 'tranche', 'epargne', 'precaution', 'epargnePrecautionUtilisable', 'budget', 'pension', 'departALaRetraite', 'duree', 'mode', 'enveloppe');
const LOGEMENT_A_ACQUERIR_VIDE = sansReponse(...LOGEMENT, 'apport', ...PRET, 'attente', 'tauxFutur', ...LOCATION);
const DEPART_VIDE = sansReponse('prevu', 'age', ...LOGEMENT);
const LOGEMENT_PLUS_GRAND_VIDE = sansReponse('prevu', 'age', ...LOGEMENT_SANS_VILLE);
export const LOCATIF_VIDE = sansReponse('nom', 'ville', 'surface', 'prix', 'loyer', 'apport', 'regime', 'taxe', 'cfe', 'copropriete', 'entretien', ...PRET, ...LOCATION, 'terrain');

export type Menage = typeof MENAGE_VIDE;
export type LogementAAcquerir = typeof LOGEMENT_A_ACQUERIR_VIDE;
export type Depart = typeof DEPART_VIDE;
export type LogementPlusGrand = typeof LOGEMENT_PLUS_GRAND_VIDE;
export type Locatif = typeof LOCATIF_VIDE;

export const PROJETS = ['depart', 'logementPlusGrand'] as const;

export type Projet = (typeof PROJETS)[number];

export type Habite = 'logementAAcquerir' | Projet;

export const estProjet = (groupe: string): groupe is Projet => PROJETS.some((p) => p === groupe);

export const estHabite = (groupe: string): groupe is Habite => groupe === 'logementAAcquerir' || estProjet(groupe);

export type Saisie = {
  readonly menage: Menage;
  readonly logementAAcquerir: LogementAAcquerir;
  readonly depart: Depart;
  readonly logementPlusGrand: LogementPlusGrand;
  readonly locatifs: readonly Locatif[] | null;
  readonly marche: MarcheSaisi;
};

export const LOCATIFS_MAX = 3;

export const SAISIE_VIDE: Saisie = { menage: MENAGE_VIDE, logementAAcquerir: LOGEMENT_A_ACQUERIR_VIDE, depart: DEPART_VIDE, logementPlusGrand: LOGEMENT_PLUS_GRAND_VIDE, locatifs: null, marche: marcheDuProfil(PROFIL_PAR_DEFAUT) };

const estGroupe = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === 'object' && v !== null;

const memeContenu = (a: unknown, b: unknown): boolean =>
  estGroupe(a) && estGroupe(b) ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((c) => Object.hasOwn(b, c) && memeContenu(a[c], b[c])) : a === b;

export const identiques = (a: Saisie, b: Saisie): boolean => memeContenu(a, b);

export const estVide = (s: Saisie): boolean => identiques(s, SAISIE_VIDE);

export const biensLocatifs = (s: Saisie): readonly Locatif[] => s.locatifs ?? [];

export function ajouterLocatif(s: Saisie, locatif: Partial<Locatif> = {}): Saisie {
  const biens = biensLocatifs(s);
  if (biens.length >= LOCATIFS_MAX) throw new Error(`${LOCATIFS_MAX} biens locatifs au plus`);
  return { ...s, locatifs: [...biens, { ...LOCATIF_VIDE, ...locatif }] };
}

export function retirerLocatif(s: Saisie, rang: number): Saisie {
  const restants = biensLocatifs(s).filter((_, i) => i !== rang);
  return { ...s, locatifs: restants.length > 0 ? restants : null };
}
