import type { ResteAVivre, ResultatRetraite } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { enAnnee, faisables, type Faisable, type Unite } from '../synthese/donnees';

export const MOYENNE_MENSUELLE = 'Moyenne mensuelle en euros constants';

export type ScenarioRetraite = { readonly scenario: Faisable; readonly retraite: ResultatRetraite };

export const scenariosRetraite = (simulation: Simulation): ScenarioRetraite[] =>
  faisables(simulation).flatMap((scenario) => (scenario.retraite ? [{ scenario, retraite: scenario.retraite }] : []));

export const puiseDansLEpargne = ({ prelevementDeficitRetraite }: ResteAVivre) => prelevementDeficitRetraite > 0;

export const sources = (r: ResteAVivre, avecPrelevement: boolean): readonly number[] => [r.pension, r.revenuPatrimoine, r.loyersNets, ...(avecPrelevement ? [r.prelevementDeficitRetraite] : [])];

export const legende = (r: ResteAVivre, avecPrelevement: boolean): readonly number[] => [...sources(r, avecPrelevement), -r.coutLogement];

export const classer = <T extends { readonly resteAVivre: ResteAVivre }>(scenarios: readonly T[]): readonly T[] =>
  [...scenarios].sort(
    ({ resteAVivre: a }, { resteAVivre: b }) => Math.round(b.total) - Math.round(a.total) || a.prelevementDeficitRetraite - b.prelevementDeficitRetraite || b.total - a.total,
  );

export function periode(r: ResultatRetraite) {
  const fin = r.trajectoire.at(-1)?.annee;
  if (fin === undefined) throw new Error(`retraite de ${r.annee} sans aucune année`);
  return { debut: r.annee, fin };
}

export const capital = (r: ResultatRetraite, annee: number, unite: Unite): number => enAnnee(r.trajectoire, annee, 'capital restant').capital[unite];
