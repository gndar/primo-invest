import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

describe('environnement des tests', () => {
  it('fixe le fuseau horaire', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Europe/Paris');
    expect(new Date('2027-07-01T00:00:00Z').getHours()).toBe(2);
  });

  it('fixe la langue et le format des nombres', () => {
    expect(new Intl.NumberFormat().resolvedOptions().locale).toBe('fr-FR');
    expect((1234.5).toLocaleString()).toBe('1\u202F234,5');
  });

  it('tire toujours les mêmes valeurs générées', async () => {
    const tirage = () => fc.sample(fc.integer(), { numRuns: 5 });
    const premier = await tirage();
    await new Promise((fin) => setTimeout(fin, 20));
    expect(await tirage()).toEqual(premier);
  });
});
