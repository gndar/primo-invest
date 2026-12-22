import type { ResteAVivre, ResultatRetraite } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { enAnnee, faisables, type Faisable, type Unite } from '../synthese/donnees';

export const MOYENNE_MENSUELLE = 'Moyenne mensuelle en euros constants';

export type ScenarioRetraite = { readonly scenario: Faisable; readonly retraite: ResultatRetraite };

export const scenariosRetraite = (simulation: Simulation): ScenarioRetraite[] =>
  faisables(simulation).flatMap((scenario) => (scenario.retraite ? [{ scenario, retraite: scenario.retraite }] : []));

export const sources = (r: ResteAVivre) => [r.pension, r.revenuPatrimoine, r.loyersNets] as const;

export const legende = (r: ResteAVivre) => [...sources(r), -r.coutLogement] as const;

export function periode(r: ResultatRetraite) {
  const fin = r.trajectoire.at(-1)?.annee;
  if (fin === undefined) throw new Error(`retraite de ${r.annee} sans aucune année`);
  return { debut: r.annee, fin };
}

export const capital = (r: ResultatRetraite, annee: number, unite: Unite): number => enAnnee(r.trajectoire, annee, 'capital restant').capital[unite];
