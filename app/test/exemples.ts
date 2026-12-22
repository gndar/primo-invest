import { champsDe } from '../src/saisie/champs';
import { ajouterLocatif, SAISIE_VIDE, type Saisie, type Valeur } from '../src/saisie/saisie';
import type { HypothesesMarcheAnnee, NomProfil } from '../src/moteur/simuler';
import { marcheDuProfil, type Marche, type MarcheSaisi } from '../src/saisie/marche';
import type { NomGroupe } from '../src/saisie/groupes';
import { calculer, type ChoixRetraite, type Simulation } from '../src/saisie/simulation';

const menage = { ...SAISIE_VIDE.menage, personnes: '2', age: 32, revenu1: 3000, revenu2: 2800, tranche: '30', epargne: 60000, precaution: 15000, budget: 2400, pension: 2800, duree: 25 };

export const SAISIE_ESSENTIELLE: Saisie = {
  ...SAISIE_VIDE,
  menage,
  logementAAcquerir: { ...SAISIE_VIDE.logementAAcquerir, ville: 'Moyenne nationale', surface: 60, prix: 280000, loyer: 1100, taxe: 1300 },
  depart: { ...SAISIE_VIDE.depart, prevu: 'non' },
  logementPlusGrand: { ...SAISIE_VIDE.logementPlusGrand, prevu: 'non' },
  locatifs: [],
};

export const SAISIE_COMPLETE: Saisie = ajouterLocatif(
  {
    ...SAISIE_ESSENTIELLE,
    logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, apport: 40000 },
    depart: { ...SAISIE_VIDE.depart, prevu: 'oui', ville: 'Rennes', surface: 75, age: 40, prix: 320000, loyer: 1250, taxe: 1450 },
  },
  { nom: 'Studio', ville: 'Moyenne nationale', surface: 25, prix: 150000, loyer: 700, apport: 20000, taxe: 800 },
);

export const LOGEMENT_PLUS_GRAND: Saisie['logementPlusGrand'] = { ...SAISIE_VIDE.logementPlusGrand, prevu: 'oui', surface: 90, age: 45 };

const avecLogementPlusGrand = (s: Saisie): Saisie => ({ ...s, logementPlusGrand: LOGEMENT_PLUS_GRAND });

export const SAISIE_DEUX_PRETS: Saisie = { ...SAISIE_COMPLETE, menage: { ...SAISIE_COMPLETE.menage, revenu1: 4500, budget: 3000 } };

export const avecTaux = (m: MarcheSaisi, cle: keyof HypothesesMarcheAnnee, v: Valeur): MarcheSaisi => ({ ...m, valeurs: { ...m.valeurs, [cle]: v } });

export function ecrire(s: Saisie, id: string, v: Valeur): Saisie {
  const champ = champsDe(s).find((c) => c.id === id);
  if (!champ) throw new Error(`champ absent\u202f: ${id}`);
  return champ.ecrire(s, v);
}

export function simulations(s: Saisie, anneeDepart: number): readonly Simulation[] {
  const calcul = calculer(s, anneeDepart);
  if ('erreurs' in calcul) throw new Error(calcul.erreurs.map((e) => `${e.libelle}\u202f: ${e.message}`).join('\u202f; '));
  return calcul.simulations;
}

export function simulationDe(s: Saisie, anneeDepart: number, groupe: NomGroupe = 'Je reste'): Simulation {
  const simulation = simulations(s, anneeDepart).find((x) => x.groupe === groupe);
  if (!simulation) throw new Error(`groupe non proposé\u202f: ${groupe}`);
  return simulation;
}

export function simulerExemple(anneeDepart: number, choix: NomProfil | Marche, { retraite, groupe, base = SAISIE_COMPLETE }: { readonly retraite?: ChoixRetraite; readonly groupe?: NomGroupe; readonly base?: Saisie } = {}): Simulation {
  const { menage: m } = base;
  const saisie = {
    ...(groupe === 'Plus-value' ? avecLogementPlusGrand(base) : base),
    menage: retraite ? { ...m, mode: retraite.mode, departALaRetraite: retraite.ageDepart, duree: retraite.duree } : m,
    marche: typeof choix === 'string' ? marcheDuProfil(choix) : choix,
  };
  return simulationDe(saisie, anneeDepart, groupe);
}
