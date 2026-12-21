import { FRAIS_REVENTE, GESTION, GROS_TRAVAUX_M2, MOBILIER, VACANCE, valeursDuProfil, type HypothesesMarcheAnnee, type NomProfil, type EvenementMarche } from '../moteur/simuler';

export type Valeur = number | string | null;

export type Avancees = { readonly fraisRevente: number; readonly vacance: number; readonly gestion: number; readonly grosTravauxM2: number; readonly mobilier: number };

export type Marche = Avancees & { readonly valeurs: HypothesesMarcheAnnee; readonly evenementsMarche: readonly EvenementMarche[] };

type Saisi<T> = { readonly [C in keyof T]: Valeur };

export type MarcheSaisi = Saisi<Avancees> & { readonly valeurs: Saisi<HypothesesMarcheAnnee>; readonly evenementsMarche: readonly EvenementMarche[] };

const AVANCEES: Avancees = { fraisRevente: FRAIS_REVENTE.valeur, vacance: VACANCE.valeur, gestion: GESTION.valeur, grosTravauxM2: GROS_TRAVAUX_M2.valeur, mobilier: MOBILIER.valeur };

const NOMS: readonly NomProfil[] = ['prudent', 'central', 'favorable'];

export const marcheDuProfil = (profil: NomProfil): Marche => ({ ...AVANCEES, valeurs: valeursDuProfil(profil), evenementsMarche: [] });

const CLES_TAUX = Object.keys(valeursDuProfil('central')) as (keyof HypothesesMarcheAnnee)[];

const distinguePar = (cle: keyof HypothesesMarcheAnnee) => new Set(NOMS.map((nom) => valeursDuProfil(nom)[cle])).size > 1;

const TAUX_DU_PROFIL = CLES_TAUX.filter(distinguePar);
const TAUX_COMMUNS = CLES_TAUX.filter((cle) => !distinguePar(cle));

export function changerProfil(marche: MarcheSaisi, profil: NomProfil): MarcheSaisi {
  const valeurs = valeursDuProfil(profil);
  return { ...marche, valeurs: { ...marche.valeurs, ...Object.fromEntries(TAUX_DU_PROFIL.map((cle) => [cle, valeurs[cle]])) } };
}

export const profilDesTaux = ({ valeurs }: MarcheSaisi): NomProfil | null => NOMS.find((nom) => TAUX_DU_PROFIL.every((cle) => valeursDuProfil(nom)[cle] === valeurs[cle])) ?? null;

export function avancesModifies(marche: MarcheSaisi): readonly (keyof HypothesesMarcheAnnee | keyof Avancees)[] {
  const communs = valeursDuProfil('central');
  return [...TAUX_COMMUNS.filter((cle) => marche.valeurs[cle] !== communs[cle]), ...(Object.keys(AVANCEES) as (keyof Avancees)[]).filter((cle) => marche[cle] !== AVANCEES[cle])];
}

export const profilDe = (marche: MarcheSaisi): NomProfil | null => (avancesModifies(marche).length > 0 ? null : profilDesTaux(marche));

export const estParDefaut = (marche: MarcheSaisi): boolean => profilDe(marche) === 'central' && marche.evenementsMarche.length === 0;
