import { describe, expect, it } from 'vitest';
import { axe, euros, eurosCompacts, eurosParMois, nombreExact, pourcentage, taux } from '../src/format';

describe('montants affichés', () => {
  it.each([
    [412_345, '412k€'],
    [1_234_567, '1,23M€'],
    [-58_400, '−58k€'],
    [850, '850€'],
    [12_500_000, '12,50M€'],
  ])('compacte %d en %s', (v, attendu) => {
    expect(eurosCompacts(v)).toBe(attendu);
  });

  it('sépare les milliers par une espace fine insécable', () => {
    expect(euros(245_300)).toBe('245\u202f300€');
    expect(euros(-1_500)).toBe('−1\u202f500€');
  });

  it('écrit une mensualité sans espace avant l’unité', () => {
    expect(eurosParMois(1_187.6)).toBe('1\u202f188€/mois');
  });

  it('écrit un pourcentage sans espace avant le signe', () => {
    expect(pourcentage(0.034)).toBe('3,4%');
    expect(pourcentage(0.06)).toBe('6%');
    expect(pourcentage(0.3512)).toBe('35,1%');
  });

  it('écrit un taux et un nombre saisis sans les arrondir', () => {
    expect(taux(0.0372)).toBe('3,72%');
    expect(taux(0.03125)).toBe('3,125%');
    expect(nombreExact(0.125)).toBe('0,125');
    expect(nombreExact(2800.5)).toBe('2\u202f800,5');
  });

  it('gradue l’axe en milliers ou millions sans unité', () => {
    expect(axe(0)).toBe('0');
    expect(axe(250_000)).toBe('250k');
    expect(axe(1_500_000)).toBe('1,5M');
    expect(axe(-100_000)).toBe('−100k');
  });
});
