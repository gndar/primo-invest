import { describe, expect, it } from 'vitest';
import { serieHypotheses } from '../src/moteur/hypotheses';

const central = { rendementPlacements: 0.06, haussePrixImmobilier: 0.02, hausseLoyers: 0.02, inflation: 0.02, tauxLivret: 0.017 };

describe('série d’hypothèses par année', () => {
  it('répète les valeurs du profil Central chaque année', () => {
    expect(serieHypotheses({ profil: 'central', anneeDepart: 2027, annees: 3, stressTests: [] })).toEqual([central, central, central]);
  });

  it('impose le krach de 2008 l’année choisie, loyers, inflation et Livret A inchangés', () => {
    const prudent = { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025, tauxLivret: 0.017 };
    const krach = { ...prudent, rendementPlacements: -0.4268, haussePrixImmobilier: -0.093 };
    expect(serieHypotheses({ profil: 'prudent', anneeDepart: 2027, annees: 4, stressTests: [{ type: 'krach', annee: 2029 }] })).toEqual([
      prudent,
      prudent,
      krach,
      prudent,
    ]);
  });

  it('annule rendement et hausse des prix pendant une stagnation longue', () => {
    const favorable = { rendementPlacements: 0.07, haussePrixImmobilier: 0.03, hausseLoyers: 0.025, inflation: 0.015, tauxLivret: 0.017 };
    const stagnation = { ...favorable, rendementPlacements: 0, haussePrixImmobilier: 0 };
    expect(
      serieHypotheses({ profil: 'favorable', anneeDepart: 2027, annees: 5, stressTests: [{ type: 'stagnation', debut: 2028, duree: 3 }] }),
    ).toEqual([favorable, stagnation, stagnation, stagnation, favorable]);
  });
});

describe('stress tests refusés', () => {
  const base = { profil: 'central', anneeDepart: 2027, annees: 10 } as const;

  it('refuse deux stress tests sur une même année', () => {
    const stressTests = [
      { type: 'stagnation', debut: 2028, duree: 4 },
      { type: 'krach', annee: 2030 },
    ] as const;
    expect(() => serieHypotheses({ ...base, stressTests })).toThrow(/2030 : deux stress tests/);
  });

  it('refuse un krach hors de la période simulée', () => {
    expect(() => serieHypotheses({ ...base, stressTests: [{ type: 'krach', annee: 2037 }] })).toThrow(/2037 : hors de 2027-2036/);
  });

  it('refuse une stagnation qui déborde de la période simulée', () => {
    expect(() => serieHypotheses({ ...base, stressTests: [{ type: 'stagnation', debut: 2033, duree: 5 }] })).toThrow(/2037 : hors de 2027-2036/);
  });

  it('refuse une stagnation de durée nulle', () => {
    expect(() => serieHypotheses({ ...base, stressTests: [{ type: 'stagnation', debut: 2030, duree: 0 }] })).toThrow(/durée 0/);
  });

  it('refuse une année de krach non entière', () => {
    expect(() => serieHypotheses({ ...base, stressTests: [{ type: 'krach', annee: 2030.5 }] })).toThrow(/2030.5 : doit être une année entière/);
  });

  it('refuse une période sans année', () => {
    expect(() => serieHypotheses({ ...base, annees: 0, stressTests: [] })).toThrow(/aucune année/);
  });
});

describe('hypothèses personnalisées', () => {
  const valeurs = { rendementPlacements: 0.05, haussePrixImmobilier: -0.01, hausseLoyers: 0.01, inflation: 0.03, tauxLivret: 0.02 };

  it('répète les valeurs saisies chaque année et y applique les stress tests', () => {
    const krach = { ...valeurs, rendementPlacements: -0.4268, haussePrixImmobilier: -0.093 };
    expect(serieHypotheses({ valeurs, anneeDepart: 2027, annees: 3, stressTests: [{ type: 'krach', annee: 2028 }] })).toEqual([valeurs, krach, valeurs]);
  });

  it('refuse une valeur non finie ou une baisse de 100% ou plus', () => {
    expect(() => serieHypotheses({ valeurs: { ...valeurs, inflation: Number.NaN, hausseLoyers: -1 }, anneeDepart: 2027, annees: 3, stressTests: [] })).toThrow(
      /hausseLoyers -1 : .*inflation NaN : /,
    );
  });
});
