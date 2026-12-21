import { ajouterLocatif, SAISIE_VIDE, type Saisie } from '../src/saisie/saisie';
import type { NomProfil } from '../src/moteur/simuler';
import { marcheDuProfil, type Marche } from '../src/saisie/marche';
import { calculer, type ChoixRetraite, type Simulation } from '../src/saisie/simulation';

const menage = { ...SAISIE_VIDE.menage, personnes: '2', age: 32, revenu1: 3000, revenu2: 2800, tranche: '30', epargne: 60000, precaution: 15000, budget: 2400, pension: 2800, duree: 25 };

export const SAISIE_ESSENTIELLE: Saisie = {
  ...SAISIE_VIDE,
  menage,
  residence: { ...SAISIE_VIDE.residence, ville: 'Moyenne nationale', surface: 60, prix: 280000, loyer: 1100, taxe: 1300 },
};

export const SAISIE_COMPLETE: Saisie = ajouterLocatif(
  {
    ...SAISIE_ESSENTIELLE,
    residence: { ...SAISIE_ESSENTIELLE.residence, apport: 40000 },
    suivante: { ...SAISIE_VIDE.suivante, surface: 75, age: 40, prix: 320000, loyer: 1250, taxe: 1450 },
  },
  { nom: 'Studio', ville: 'Moyenne nationale', surface: 25, prix: 150000, loyer: 700, apport: 20000, taxe: 800 },
);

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
  if ('erreurs' in calcul) throw new Error(calcul.erreurs.map((e) => `${e.libelle} : ${e.message}`).join(' ; '));
  return calcul.simulation;
}
