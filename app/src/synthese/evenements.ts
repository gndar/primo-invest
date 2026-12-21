import { periodeEvenementMarche, type Evenement } from '../moteur/simuler';
import type { EvenementMarcheSaisi } from '../saisie/marche';
import type { Simulation } from '../saisie/simulation';
import { fenetre, type Faisable } from './donnees';

export type EvenementDate = { readonly annee: number; readonly texte: string };

const EVENEMENTS: Record<Evenement['type'], string> = { acheter: 'Achat', 'mettre-en-location': 'Mise en location', revendre: 'Revente', demenager: 'Retour' };

const EVENEMENTS_MARCHE: Record<EvenementMarcheSaisi['type'], { readonly debut: string; readonly fin?: string }> = {
  krach: { debut: 'Krach' },
  stagnation: { debut: 'Début de la stagnation', fin: 'Fin de la stagnation' },
  'crise-japonaise': { debut: 'Début de la crise', fin: 'Fin de la crise' },
};

export const dater = (e: Evenement): EvenementDate => ({ annee: e.annee, texte: 'bien' in e ? `${EVENEMENTS[e.type]}\u202f: ${e.bien}` : 'Déménagement' });

function daterMarche(e: EvenementMarcheSaisi): readonly EvenementDate[] {
  const { debut, fin } = periodeEvenementMarche(e);
  const textes = EVENEMENTS_MARCHE[e.type];
  return [{ annee: debut, texte: textes.debut }, ...(textes.fin === undefined ? [] : [{ annee: fin, texte: textes.fin }])];
}

function dansLaFenetre(simulation: Simulation, evenements: readonly EvenementDate[]): readonly EvenementDate[] {
  const { debut, fin } = fenetre(simulation);
  return evenements.filter(({ annee }) => debut <= annee && annee <= fin);
}

export const evenementsDuScenario = (simulation: Simulation, scenario: Faisable) => dansLaFenetre(simulation, scenario.faits.chronologie.filter((e) => e.type !== 'demenager').map(dater));

export function evenementsCommuns(simulation: Simulation, evenementsMarche: readonly EvenementMarcheSaisi[]): readonly EvenementDate[] {
  const demenagements = simulation.entree.scenarios.flatMap((s) => s.evenements.filter((e) => e.type === 'demenager').map(dater));
  const uniques = new Map([...demenagements, ...evenementsMarche.flatMap(daterMarche)].map((e) => [`${e.annee} ${e.texte}`, e]));
  return dansLaFenetre(simulation, [...uniques.values()]);
}

export const textesEn = (evenements: readonly EvenementDate[], annee: number | null): readonly string[] => evenements.filter((e) => e.annee === annee).map((e) => e.texte);

export const textesParAnnee = (evenements: readonly EvenementDate[]): readonly (readonly string[])[] => [...new Set(evenements.map((e) => e.annee))].map((annee) => textesEn(evenements, annee));
