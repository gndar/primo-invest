import { periodeEvenementMarche, type Evenement } from '../moteur/simuler';
import { EVENEMENTS_MARCHE } from '../saisie/libellesMarche';
import type { EvenementMarcheSaisi } from '../saisie/marche';
import type { Simulation } from '../saisie/simulation';
import { fenetre, type Faisable } from './donnees';

export type EvenementDate = { readonly annee: number; readonly texte: string };

const EVENEMENTS: Record<Exclude<Evenement['type'], 'demenager'>, string> = { acheter: 'Achat', 'mettre-en-location': 'Mise en location', revendre: 'Revente' };

const estDemenagement = (e: Evenement) => e.type === 'demenager';

const nommer = (e: Evenement, evenements: readonly Evenement[]) => {
  if (e.type !== 'demenager') return EVENEMENTS[e.type];
  return evenements.some((x) => estDemenagement(x) && x.annee < e.annee) ? 'Retour' : 'Déménagement';
};

export const dater = (evenements: readonly Evenement[]): readonly EvenementDate[] =>
  evenements.map((e) => ({ annee: e.annee, texte: 'bien' in e ? `${nommer(e, evenements)}\u202f: ${e.bien}` : nommer(e, evenements) }));

const daterDemenagements = (evenements: readonly Evenement[]): readonly EvenementDate[] => evenements.filter(estDemenagement).map((e) => ({ annee: e.annee, texte: nommer(e, evenements) }));

function daterMarche(e: EvenementMarcheSaisi): readonly EvenementDate[] {
  const { debut, fin } = periodeEvenementMarche(e);
  const textes = EVENEMENTS_MARCHE[e.type];
  return [{ annee: debut, texte: textes.debut }, ...(textes.fin === null ? [] : [{ annee: fin, texte: textes.fin }])];
}

function dansLaFenetre(simulation: Simulation, evenements: readonly EvenementDate[]): readonly EvenementDate[] {
  const { debut, fin } = fenetre(simulation);
  return evenements.filter(({ annee }) => debut <= annee && annee <= fin);
}

export const evenementsDuScenario = (simulation: Simulation, scenario: Faisable) => dansLaFenetre(simulation, dater(scenario.faits.chronologie.filter((e) => !estDemenagement(e))));

export function evenementsCommuns(simulation: Simulation, evenementsMarche: readonly EvenementMarcheSaisi[]): readonly EvenementDate[] {
  const demenagements = simulation.entree.scenarios.flatMap((s) => daterDemenagements(s.evenements));
  const uniques = new Map([...demenagements, ...evenementsMarche.flatMap(daterMarche)].map((e) => [`${e.annee} ${e.texte}`, e]));
  return dansLaFenetre(simulation, [...uniques.values()]);
}

export const textesEn = (evenements: readonly EvenementDate[], annee: number | null): readonly string[] => evenements.filter((e) => e.annee === annee).map((e) => e.texte);

export const textesParAnnee = (evenements: readonly EvenementDate[]): readonly (readonly string[])[] => [...new Set(evenements.map((e) => e.annee))].map((annee) => textesEn(evenements, annee));
