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

export type CleMarche = keyof HypothesesMarcheAnnee | keyof Avancees;

type Affiches = readonly { readonly cle: CleMarche }[];

const CLES_AVANCEES = Object.keys(AVANCEES) as (keyof Avancees)[];

export function avancesModifies(marche: MarcheSaisi, affiches: Affiches): readonly CleMarche[] {
  const communs = valeursDuProfil('central');
  const modifiees = [...TAUX_COMMUNS.filter((cle) => marche.valeurs[cle] !== communs[cle]), ...CLES_AVANCEES.filter((cle) => marche[cle] !== AVANCEES[cle])];
  return modifiees.filter((cle) => affiches.some((c) => c.cle === cle));
}

export const profilDe = (marche: MarcheSaisi, affiches: Affiches): NomProfil | null => (avancesModifies(marche, affiches).length > 0 ? null : profilDesTaux(marche));

export const PROFIL_PAR_DEFAUT: NomProfil = 'central';

export const estParDefaut = (marche: MarcheSaisi, affiches: Affiches): boolean => profilDe(marche, affiches) === PROFIL_PAR_DEFAUT && marche.evenementsMarche.length === 0;

export function retablirMarche(marche: MarcheSaisi, affiches: Affiches): MarcheSaisi {
  const defaut: MarcheSaisi = marcheDuProfil(PROFIL_PAR_DEFAUT);
  const source = (cle: CleMarche) => (affiches.some((c) => c.cle === cle) ? defaut : marche);
  return {
    ...defaut,
    ...Object.fromEntries(CLES_AVANCEES.map((cle) => [cle, source(cle)[cle]])),
    valeurs: { ...defaut.valeurs, ...Object.fromEntries(CLES_TAUX.map((cle) => [cle, source(cle).valeurs[cle]])) },
  };
}
