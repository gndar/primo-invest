import { FRAIS_REVENTE, GESTION, GROS_TRAVAUX_M2, MOBILIER, VACANCE, valeursDuProfil, type HypothesesMarcheAnnee, type NomProfil, type EvenementMarche } from '../moteur/simuler';

export type Valeur = number | string | null;

export type Avancees = { readonly fraisRevente: number; readonly vacance: number; readonly gestion: number; readonly grosTravauxM2: number; readonly mobilier: number };

export type Marche = Avancees & { readonly valeurs: HypothesesMarcheAnnee; readonly evenementsMarche: readonly EvenementMarche[] };

type Saisi<T> = { readonly [C in keyof T]: Valeur };

export type MarcheSaisi = Saisi<Avancees> & { readonly valeurs: Saisi<HypothesesMarcheAnnee>; readonly evenementsMarche: readonly EvenementMarche[] };

const AVANCEES: Avancees = { fraisRevente: FRAIS_REVENTE.valeur, vacance: VACANCE.valeur, gestion: GESTION.valeur, grosTravauxM2: GROS_TRAVAUX_M2.valeur, mobilier: MOBILIER.valeur };

const NOMS: readonly NomProfil[] = ['prudent', 'central', 'favorable'];

export const marcheDuProfil = (profil: NomProfil): Marche => ({ ...AVANCEES, valeurs: valeursDuProfil(profil), evenementsMarche: [] });

export function profilDe(marche: MarcheSaisi): NomProfil | null {
  const { valeurs } = marche;
  if ((Object.keys(AVANCEES) as (keyof Avancees)[]).some((c) => marche[c] !== AVANCEES[c])) return null;
  const cles = Object.keys(valeurs) as (keyof HypothesesMarcheAnnee)[];
  return NOMS.find((nom) => cles.every((c) => valeursDuProfil(nom)[c] === valeurs[c])) ?? null;
}
