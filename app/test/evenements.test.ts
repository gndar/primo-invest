import { describe, expect, it } from 'vitest';
import { TAUX_KRACH, type EvenementMarche } from '../src/moteur/simuler';
import { faisables } from '../src/synthese/donnees';
import { evenementsCommuns, evenementsDuScenario, textesEn } from '../src/synthese/evenements';
import { simulerExemple } from './exemples';

const simulation = simulerExemple(2027, 'prudent');

const scenario = (nom: string) => {
  const s = faisables(simulation).find((x) => x.nom === nom);
  if (!s) throw new Error(nom);
  return s;
};

const lister = (evenements: readonly { readonly annee: number; readonly texte: string }[]) => evenements.map(({ annee, texte }) => [annee, texte]);

describe('événements d’un scénario sur sa courbe', () => {
  it('date la revente et les achats', () => {
    expect(lister(evenementsDuScenario(simulation, scenario('Acheter la résidence principale')))).toEqual([
      [2027, 'Achat\u202f: Résidence principale'],
      [2035, 'Revente\u202f: Résidence principale'],
      [2035, 'Achat\u202f: Logement après le départ'],
    ]);
  });

  it('date la mise en location, sans le déménagement', () => {
    expect(lister(evenementsDuScenario(simulation, scenario('Acheter puis louer la résidence principale')))).toEqual([
      [2027, 'Achat\u202f: Résidence principale'],
      [2035, 'Mise en location\u202f: Résidence principale'],
    ]);
  });

  it('n’en donne aucun pour « Rester locataire »', () => {
    expect(evenementsDuScenario(simulation, scenario('Rester locataire'))).toEqual([]);
  });

  it('écarte un événement hors de la période affichée', () => {
    const s = scenario('Acheter puis louer la résidence principale');
    const hors = { ...s, faits: { ...s.faits, chronologie: [2026, 2027, 2083, 2084].map((annee) => ({ type: 'revendre' as const, annee, bien: 'Studio' })) } };
    expect(evenementsDuScenario(simulation, hors).map((e) => e.annee)).toEqual([2027, 2083]);
  });

  it('cite tous les événements d’une année', () => {
    const evenements = evenementsDuScenario(simulation, scenario('Acheter la résidence principale'));
    expect(textesEn(evenements, 2035)).toEqual(['Revente\u202f: Résidence principale', 'Achat\u202f: Logement après le départ']);
    expect(textesEn(evenements, 2036)).toEqual([]);
  });
});

describe('événements communs à tous les scénarios', () => {
  it('ne cite le déménagement qu’une fois', () => {
    expect(lister(evenementsCommuns(simulation, []))).toEqual([[2035, 'Déménagement']]);
  });

  it('cite le retour au logement de départ', () => {
    const [premier, ...autres] = simulation.entree.scenarios;
    const retour = { ...premier!, evenements: [...premier!.evenements, { type: 'demenager' as const, annee: 2059, bien: 'Résidence principale' }] };
    expect(lister(evenementsCommuns({ ...simulation, entree: { ...simulation.entree, scenarios: [retour, ...autres] } }, []))).toEqual([
      [2035, 'Déménagement'],
      [2059, 'Retour\u202f: Résidence principale'],
    ]);
  });

  it.each<[string, EvenementMarche, readonly (readonly [number, string])[]]>([
    ['un krach', { type: 'krach', annee: 2030, ...TAUX_KRACH }, [[2030, 'Krach']]],
    ['une stagnation de dix ans', { type: 'stagnation', debut: 2040, duree: 10 }, [[2040, 'Début de la stagnation'], [2049, 'Fin de la stagnation']]],
    ['une crise à la japonaise', { type: 'crise-japonaise', debut: 2050 }, [[2050, 'Début de la crise'], [2059, 'Fin de la crise']]],
    ['une stagnation qui finit après la période affichée', { type: 'stagnation', debut: 2080, duree: 10 }, [[2080, 'Début de la stagnation']]],
  ])('date %s', (_, evenement, attendus) => {
    expect(lister(evenementsCommuns(simulation, [evenement]))).toEqual([[2035, 'Déménagement'], ...attendus]);
  });

  it('cite ensemble le déménagement et un krach de la même année', () => {
    expect(textesEn(evenementsCommuns(simulation, [{ type: 'krach', annee: 2035, ...TAUX_KRACH }]), 2035)).toEqual(['Déménagement', 'Krach']);
  });
});
