import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BAREMES } from '../src/moteur/baremes';
import { mensualite } from '../src/moteur/pret';
import { simuler, type Entree } from '../src/moteur/simuler';

const pret = fc.record({
  capital: fc.integer({ min: 1_000, max: 2_000_000 }),
  tauxAnnuel: fc.integer({ min: 0, max: 1_000 }).map((pdb) => pdb / 10_000),
  dureeMois: fc.integer({ min: 12, max: 360 }),
});

describe('invariants du prêt', () => {
  it('à taux nul, la somme des mensualités rembourse exactement le capital', async () => {
    await fc.assert(
      fc.property(pret, ({ capital, dureeMois }) => {
        expect(mensualite({ capital, tauxAnnuel: 0, dureeMois }) * dureeMois).toBeCloseTo(capital, 6);
      }),
    );
  });

  it('la somme des mensualités ne rembourse jamais moins que le capital', async () => {
    await fc.assert(
      fc.property(pret, (p) => {
        expect(mensualite(p) * p.dureeMois).toBeGreaterThanOrEqual(p.capital - 1e-6);
      }),
    );
  });
});

const taux = (min: number, max: number) => fc.integer({ min, max }).map((pdb) => pdb / 10_000);

const entreeSansInflation: fc.Arbitrary<Entree> = fc
  .record({
    anneeDepart: fc.integer({ min: 2026, max: 2040 }),
    personnes: fc.constantFrom(1 as const, 2 as const),
    trancheMarginale: fc.constantFrom(0, 0.11, 0.3, 0.41, 0.45),
    budgetMensuel: fc.integer({ min: 0, max: 8_000 }),
    epargne: fc.integer({ min: 0, max: 500_000 }),
    partPrecaution: fc.integer({ min: 0, max: 100 }),
    loyerMensuel: fc.integer({ min: 0, max: 3_000 }),
    chargesMensuelles: fc.integer({ min: 0, max: 300 }),
    annees: fc.array(fc.record({ rendementPlacements: taux(-4_000, 1_500), hausseLoyers: taux(-200, 600), tauxLivret: taux(0, 400) }), {
      minLength: 1,
      maxLength: 40,
    }),
    enveloppe: fc.constantFrom('pea' as const, 'assurance-vie' as const, 'compte-titres' as const),
  })
  .map((x) => ({
    anneeDepart: x.anneeDepart,
    menage: {
      personnes: x.personnes,
      trancheMarginale: x.trancheMarginale,
      budgetMensuel: x.budgetMensuel,
      epargne: x.epargne,
      epargnePrecaution: Math.min(x.epargne, Math.floor((x.epargne * x.partPrecaution) / 100), 34_950 * x.personnes),
    },
    logement: { loyerMensuel: x.loyerMensuel, chargesMensuelles: x.chargesMensuelles },
    hypotheses: x.annees.map((a) => ({ ...a, inflation: 0 })),
    baremes: BAREMES,
    scenarios: [{ nom: 'Rester locataire', enveloppe: x.enveloppe, evenements: [] }],
  }));

describe('invariants de la simulation', () => {
  it('à inflation nulle, les euros constants égalent les euros courants', async () => {
    await fc.assert(
      fc.property(entreeSansInflation, (entree) => {
        for (const scenario of simuler(entree).scenarios) {
          if (!scenario.faisable) continue;
          for (const point of scenario.trajectoire) expect(point.constants).toEqual(point.courants);
        }
      }),
    );
  });

  it('en mode Rente, le dernier retrait épuise les placements', async () => {
    const avecRetraite = fc.record({
      entree: entreeSansInflation,
      age: fc.integer({ min: 20, max: 60 }),
      activite: fc.integer({ min: 5, max: 20 }),
      duree: fc.integer({ min: 1, max: 20 }),
      inflation: taux(-100, 600),
    });
    await fc.assert(
      fc.property(avecRetraite, ({ entree, age, activite, duree, inflation }) => {
        const annees = activite + duree;
        const hypotheses = Array.from({ length: annees }, (_, i) => ({ ...entree.hypotheses[i % entree.hypotheses.length]!, inflation }));
        const menage = { ...entree.menage, epargnePrecaution: 0 };
        const retraite = { age, ageDepart: age + activite, duree, pensionMensuelle: 1000, mode: 'rente' as const };
        for (const scenario of simuler({ ...entree, menage, hypotheses, retraite }).scenarios) {
          if (!scenario.faisable) continue;
          expect(scenario.retraite?.trajectoire.at(-1)?.capital.courants).toBeCloseTo(0, 6);
        }
      }),
    );
  });
});
