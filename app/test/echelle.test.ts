import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { echelle } from '../src/charts/echelle';
import { axe } from '../src/format';

const montants = fc.oneof(fc.integer({ min: 0, max: 20_000 }), fc.integer({ min: 0, max: 2_000_000 }), fc.integer({ min: 0, max: 90_000_000 }));
const etendues = fc.oneof(
  fc.record({ min: montants, max: montants }).map(({ min, max }) => ({ min: -min, max })),
  fc.tuple(montants, montants).map(([a, b]) => ({ min: Math.min(a, b), max: Math.max(a, b) })),
  fc.tuple(montants, montants).map(([a, b]) => ({ min: -Math.max(a, b), max: -Math.min(a, b) })),
);

const chiffresSignificatifs = (v: number) => String(Math.abs(v)).replace(/0+$/, '').length;

describe('échelle des montants', () => {
  it.each([
    [0, 3_000, ['0', '1k', '2k', '3k']],
    [0, 867_000, ['0', '200k', '400k', '600k', '800k']],
    [0, 5_000_000, ['0', '2M', '4M']],
    [0, 45_000_000, ['0', '10M', '20M', '30M', '40M']],
    [-1_200_000, 2_300_000, ['−1M', '0', '1M', '2M']],
    [-60_000, -5_000, ['−60k', '−40k', '−20k', '0']],
  ])('gradue de %d à %d', (min, max, attendu) => {
    expect(echelle(min, max).graduations.map(axe)).toEqual(attendu);
  });

  it('garde de 2 à 5 graduations rondes, distinctes une fois écrites, zéro compris', async () => {
    await fc.assert(
      fc.asyncProperty(etendues, async ({ min, max }) => {
        const { graduations } = echelle(min, max);
        expect(graduations.length).toBeGreaterThanOrEqual(2);
        expect(graduations.length).toBeLessThanOrEqual(5);
        expect(graduations).toContain(0);
        expect(new Set(graduations.map(axe)).size).toBe(graduations.length);
        for (const v of graduations) expect(chiffresSignificatifs(v)).toBeLessThanOrEqual(2);
      }),
    );
  });

  it('contient toutes les valeurs et laisse aux courbes l’essentiel de la hauteur', async () => {
    await fc.assert(
      fc.asyncProperty(etendues, async ({ min, max }) => {
        const { domaine } = echelle(min, max);
        const [bas, haut] = domaine;
        expect(bas).toBeLessThanOrEqual(min);
        expect(haut).toBeGreaterThanOrEqual(max);
        if (Math.max(max, -min) >= 1_000) expect((Math.max(max, 0) - Math.min(min, 0)) / (haut - bas)).toBeGreaterThan(0.8);
      }),
    );
  });
});
