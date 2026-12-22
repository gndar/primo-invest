import type { ResteAVivre, ResultatRetraite } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { enAnnee, faisables, type Faisable, type Unite } from '../synthese/donnees';
import { COUT_DU_LOGEMENT, PRIS_SUR_L_EPARGNE, SOURCES, type Composante } from './parts';

export const MOYENNE_MENSUELLE = 'Moyenne mensuelle en euros constants';

export type ScenarioRetraite = { readonly scenario: Faisable; readonly retraite: ResultatRetraite };

export const scenariosRetraite = (simulation: Simulation): ScenarioRetraite[] =>
  faisables(simulation).flatMap((scenario) => (scenario.retraite ? [{ scenario, retraite: scenario.retraite }] : []));

const prelevementAffiche = ({ prelevementDeficitRetraite }: ResteAVivre) => Math.round(prelevementDeficitRetraite);

export const puiseDansLEpargne = (r: ResteAVivre) => prelevementAffiche(r) > 0;

export const sources = (restes: readonly ResteAVivre[]): readonly Composante[] => (restes.some(puiseDansLEpargne) ? [...SOURCES, PRIS_SUR_L_EPARGNE] : SOURCES);

export const composantes = (restes: readonly ResteAVivre[]): readonly Composante[] => [...sources(restes), COUT_DU_LOGEMENT];

export const classer = <T extends { readonly resteAVivre: ResteAVivre }>(scenarios: readonly T[]): readonly T[] =>
  [...scenarios].sort(
    ({ resteAVivre: a }, { resteAVivre: b }) => Math.round(b.total) - Math.round(a.total) || prelevementAffiche(a) - prelevementAffiche(b) || b.total - a.total,
  );

export function periode(r: ResultatRetraite) {
  const fin = r.trajectoire.at(-1)?.annee;
  if (fin === undefined) throw new Error(`retraite de ${r.annee} sans aucune année`);
  return { debut: r.annee, fin };
}

export const capital = (r: ResultatRetraite, annee: number, unite: Unite): number => enAnnee(r.trajectoire, annee, 'capital restant').capital[unite];
