import { champsDe } from '../src/saisie/champs';
import { ajouterLocatif, SAISIE_VIDE, type Saisie, type Valeur } from '../src/saisie/saisie';
import type { HypothesesMarcheAnnee, NomProfil } from '../src/moteur/simuler';
import { marcheDuProfil, type Marche, type MarcheSaisi } from '../src/saisie/marche';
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

export const avecTaux = (m: MarcheSaisi, cle: keyof HypothesesMarcheAnnee, v: Valeur): MarcheSaisi => ({ ...m, valeurs: { ...m.valeurs, [cle]: v } });

export function ecrire(s: Saisie, id: string, v: Valeur): Saisie {
  const champ = champsDe(s).find((c) => c.id === id);
  if (!champ) throw new Error(`champ absent\u202f: ${id}`);
  return champ.ecrire(s, v);
}

export function simulerExemple(anneeDepart: number, choix: NomProfil | Marche, retraite?: ChoixRetraite): Simulation {
  const { menage: m } = SAISIE_COMPLETE;
  const calcul = calculer(
    {
      ...SAISIE_COMPLETE,
      menage: retraite ? { ...m, mode: retraite.mode, depart: retraite.ageDepart, duree: retraite.duree } : m,
      marche: typeof choix === 'string' ? marcheDuProfil(choix) : choix,
    },
    anneeDepart,
  );
  if ('erreurs' in calcul) throw new Error(calcul.erreurs.map((e) => `${e.libelle}\u202f: ${e.message}`).join('\u202f; '));
  return calcul.simulation;
}
