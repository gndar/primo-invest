import { describe, expect, it } from 'vitest';
import { serieHypotheses, TAUX_KRACH, tauxImposes } from '../src/moteur/hypotheses';

const prudent = { rendementPlacements: 0.06, haussePrixImmobilier: 0.02, hausseLoyers: 0.02, inflation: 0.02, tauxLivret: 0.017 };

const TAUX = { rendementPlacements: -0.6, haussePrixImmobilier: -0.25 };

describe('série d’hypothèses par année', () => {
  it('répète les valeurs du profil Prudent chaque année', () => {
    expect(serieHypotheses({ profil: 'prudent', anneeDepart: 2027, annees: 3, evenementsMarche: [] })).toEqual([prudent, prudent, prudent]);
  });

  it('impose les deux taux du krach l’année choisie, loyers, inflation et Livret A inchangés', () => {
    const pessimiste = { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025, tauxLivret: 0.017 };
    const krach = { ...pessimiste, rendementPlacements: -0.6, haussePrixImmobilier: -0.25 };
    expect(serieHypotheses({ profil: 'pessimiste', anneeDepart: 2027, annees: 4, evenementsMarche: [{ type: 'krach', annee: 2029, ...TAUX }] })).toEqual([
      pessimiste,
      pessimiste,
      krach,
      pessimiste,
    ]);
  });

  it('annule rendement et hausse des prix pendant une stagnation longue', () => {
    const favorable = { rendementPlacements: 0.07, haussePrixImmobilier: 0.03, hausseLoyers: 0.025, inflation: 0.015, tauxLivret: 0.017 };
    const stagnation = { ...favorable, rendementPlacements: 0, haussePrixImmobilier: 0 };
    expect(
      serieHypotheses({ profil: 'favorable', anneeDepart: 2027, annees: 5, evenementsMarche: [{ type: 'stagnation', debut: 2028, duree: 3 }] }),
    ).toEqual([favorable, stagnation, stagnation, stagnation, favorable]);
  });

  it('remplace toutes les hypothèses pendant les dix ans d’une crise à la japonaise\u202f: trois ans de chute, sept ans de suite', () => {
    const chute = { rendementPlacements: -0.242, haussePrixImmobilier: -0.035, hausseLoyers: 0.026, inflation: 0.027, tauxLivret: 0.046 };
    const suite = { rendementPlacements: 0, haussePrixImmobilier: -0.024, hausseLoyers: 0.012, inflation: 0.006, tauxLivret: 0.01 };
    expect(serieHypotheses({ profil: 'prudent', anneeDepart: 2027, annees: 12, evenementsMarche: [{ type: 'crise-japonaise', debut: 2028 }] })).toEqual([
      prudent,
      ...Array.from({ length: 3 }, () => chute),
      ...Array.from({ length: 7 }, () => suite),
      prudent,
    ]);
  });
});

describe('taux imposés par un événement de marché', () => {
  it('impose bourse et prix immobiliers l’année d’un krach', () => {
    expect(tauxImposes({ type: 'krach', annee: 2030, ...TAUX })).toEqual([{ debut: 2030, fin: 2030, taux: { rendementPlacements: -0.6, haussePrixImmobilier: -0.25 } }]);
  });

  it('propose par défaut un krach proche de 2008, arrondi à −45% et −10%', () => {
    expect(TAUX_KRACH).toEqual({ rendementPlacements: -0.45, haussePrixImmobilier: -0.1 });
  });

  it('impose bourse et prix immobiliers pendant toute une stagnation', () => {
    expect(tauxImposes({ type: 'stagnation', debut: 2030, duree: 10 })).toEqual([{ debut: 2030, fin: 2039, taux: { rendementPlacements: 0, haussePrixImmobilier: 0 } }]);
  });

  it('distingue les deux périodes d’une crise à la japonaise', () => {
    expect(tauxImposes({ type: 'crise-japonaise', debut: 2030 })).toEqual([
      { debut: 2030, fin: 2032, taux: { rendementPlacements: -0.242, haussePrixImmobilier: -0.035, hausseLoyers: 0.026, inflation: 0.027, tauxLivret: 0.046 } },
      { debut: 2033, fin: 2039, taux: { rendementPlacements: 0, haussePrixImmobilier: -0.024, hausseLoyers: 0.012, inflation: 0.006, tauxLivret: 0.01 } },
    ]);
  });
});

describe('événements de marché refusés', () => {
  const base = { profil: 'prudent', anneeDepart: 2027, annees: 10 } as const;

  it('refuse deux événements de marché sur une même année', () => {
    const evenementsMarche = [
      { type: 'stagnation', debut: 2028, duree: 4 },
      { type: 'krach', annee: 2030, ...TAUX },
    ] as const;
    expect(() => serieHypotheses({ ...base, evenementsMarche })).toThrow(/2030 : deux événements de marché/);
  });

  it('refuse un krach hors de la période simulée', () => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'krach', annee: 2037, ...TAUX }] })).toThrow(/2037 : hors de 2027-2036/);
  });

  it('refuse une stagnation qui déborde de la période simulée', () => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'stagnation', debut: 2033, duree: 5 }] })).toThrow(/2037 : hors de 2027-2036/);
  });

  it('refuse une crise à la japonaise qui déborde ou qui chevauche un krach', () => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'crise-japonaise', debut: 2028 }] })).toThrow(/2037 : hors de 2027-2036/);
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'crise-japonaise', debut: 2027 }, { type: 'krach', annee: 2036, ...TAUX }] })).toThrow(/2036 : deux événements/);
  });

  it('refuse une stagnation de durée nulle', () => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'stagnation', debut: 2030, duree: 0 }] })).toThrow(/durée 0/);
  });

  it('refuse une année de krach non entière', () => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'krach', annee: 2030.5, ...TAUX }] })).toThrow(/2030.5 : doit être une année entière/);
  });

  it.each([-1, -1.2, Number.NaN])('refuse un krach au taux %s', (rendementPlacements) => {
    expect(() => serieHypotheses({ ...base, evenementsMarche: [{ type: 'krach', annee: 2030, ...TAUX, rendementPlacements }] })).toThrow(/rendementPlacements .* : doit être un taux fini supérieur à −100%/);
  });

  it('refuse une période sans année', () => {
    expect(() => serieHypotheses({ ...base, annees: 0, evenementsMarche: [] })).toThrow(/aucune année/);
  });
});

describe('hypothèses personnalisées', () => {
  const valeurs = { rendementPlacements: 0.05, haussePrixImmobilier: -0.01, hausseLoyers: 0.01, inflation: 0.03, tauxLivret: 0.02 };

  it('répète les valeurs saisies chaque année et y applique les événements de marché', () => {
    const krach = { ...valeurs, rendementPlacements: -0.6, haussePrixImmobilier: -0.25 };
    expect(serieHypotheses({ valeurs, anneeDepart: 2027, annees: 3, evenementsMarche: [{ type: 'krach', annee: 2028, ...TAUX }] })).toEqual([valeurs, krach, valeurs]);
  });

  it('refuse une valeur non finie ou une baisse de 100% ou plus', () => {
    expect(() => serieHypotheses({ valeurs: { ...valeurs, inflation: Number.NaN, hausseLoyers: -1 }, anneeDepart: 2027, annees: 3, evenementsMarche: [] })).toThrow(
      /hausseLoyers -1 : .*inflation NaN : /,
    );
  });
});
