import { FRAIS_REVENTE, GESTION, GROS_TRAVAUX_M2, MOBILIER, VACANCE, valeursDuProfil, type HypothesesMarcheAnnee, type NomProfil, type EvenementMarche } from '../moteur/simuler';
import type { MarcheAffiche } from './champsMarche';

export type Valeur = number | string | null;

export type Avancees = { readonly fraisRevente: number; readonly vacance: number; readonly gestion: number; readonly grosTravauxM2: number; readonly mobilier: number };

export type EvenementMarcheSaisi = EvenementMarche<Valeur>;

export type Marche = Avancees & { readonly valeurs: HypothesesMarcheAnnee; readonly evenementsMarche: readonly EvenementMarche[] };

type Saisi<T> = { readonly [C in keyof T]: Valeur };

export type MarcheSaisi = Saisi<Avancees> & { readonly valeurs: Saisi<HypothesesMarcheAnnee>; readonly evenementsMarche: readonly EvenementMarcheSaisi[] };

const AVANCEES: Avancees = { fraisRevente: FRAIS_REVENTE.valeur, vacance: VACANCE.valeur, gestion: GESTION.valeur, grosTravauxM2: GROS_TRAVAUX_M2.valeur, mobilier: MOBILIER.valeur };

const NOMS: readonly NomProfil[] = ['pessimiste', 'prudent', 'favorable'];

export const PROFIL_PAR_DEFAUT: NomProfil = 'prudent';

export const marcheDuProfil = (profil: NomProfil): Marche => ({ ...AVANCEES, valeurs: valeursDuProfil(profil), evenementsMarche: [] });

const CLES_TAUX = Object.keys(valeursDuProfil('prudent')) as (keyof HypothesesMarcheAnnee)[];

const distinguePar = (cle: keyof HypothesesMarcheAnnee) => new Set(NOMS.map((nom) => valeursDuProfil(nom)[cle])).size > 1;

const TAUX_DU_PROFIL = CLES_TAUX.filter(distinguePar);
const TAUX_COMMUNS = CLES_TAUX.filter((cle) => !distinguePar(cle));

export function changerProfil(marche: MarcheSaisi, profil: NomProfil): MarcheSaisi {
  const valeurs = valeursDuProfil(profil);
  return { ...marche, valeurs: { ...marche.valeurs, ...Object.fromEntries(TAUX_DU_PROFIL.map((cle) => [cle, valeurs[cle]])) } };
}

export const profilDesTaux = ({ valeurs }: MarcheSaisi): NomProfil | null => NOMS.find((nom) => TAUX_DU_PROFIL.every((cle) => valeursDuProfil(nom)[cle] === valeurs[cle])) ?? null;

export type CleMarche = keyof HypothesesMarcheAnnee | keyof Avancees;

const CLES_AVANCEES = Object.keys(AVANCEES) as (keyof Avancees)[];

export function avancesModifies({ marche, champs }: MarcheAffiche): readonly CleMarche[] {
  const communs = valeursDuProfil('prudent');
  const modifiees = [...TAUX_COMMUNS.filter((cle) => marche.valeurs[cle] !== communs[cle]), ...CLES_AVANCEES.filter((cle) => marche[cle] !== AVANCEES[cle])];
  return modifiees.filter((cle) => champs.some((c) => c.cle === cle));
}

function profilLePlusProche({ valeurs }: MarcheSaisi): HypothesesMarcheAnnee {
  const ecarts = (nom: NomProfil) => TAUX_DU_PROFIL.filter((cle) => valeursDuProfil(nom)[cle] !== valeurs[cle]).length;
  return valeursDuProfil(NOMS.reduce((proche, nom) => (ecarts(nom) < ecarts(proche) ? nom : proche), PROFIL_PAR_DEFAUT));
}

export function tauxPersonnalises(affiche: MarcheAffiche): readonly CleMarche[] {
  const profil = profilLePlusProche(affiche.marche);
  return [...TAUX_DU_PROFIL.filter((cle) => affiche.marche.valeurs[cle] !== profil[cle]), ...avancesModifies(affiche)];
}

export const profilDe = (affiche: MarcheAffiche): NomProfil | null => (avancesModifies(affiche).length > 0 ? null : profilDesTaux(affiche.marche));

export const estParDefaut = (affiche: MarcheAffiche): boolean => profilDe(affiche) === PROFIL_PAR_DEFAUT && affiche.marche.evenementsMarche.length === 0;

export function retablirMarche({ marche, champs }: MarcheAffiche): MarcheSaisi {
  const defaut: MarcheSaisi = marcheDuProfil(PROFIL_PAR_DEFAUT);
  const source = (cle: CleMarche) => (champs.some((c) => c.cle === cle) ? defaut : marche);
  return {
    ...defaut,
    ...Object.fromEntries(CLES_AVANCEES.map((cle) => [cle, source(cle)[cle]])),
    valeurs: { ...defaut.valeurs, ...Object.fromEntries(CLES_TAUX.map((cle) => [cle, source(cle).valeurs[cle]])) },
  };
}
