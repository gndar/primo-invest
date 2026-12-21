import { describe, expect, it } from 'vitest';
import { chargerCas, ecartsAuCentime, executer } from './oracle/harnais';

const tous = chargerCas();

describe('cas de référence de l’oracle', () => {
  it('trouve au moins un cas', () => {
    expect(tous.length).toBeGreaterThan(0);
  });

  it.each(tous.map((c) => [c.fichier, c] as const))('%s', (_, cas) => {
    expect(ecartsAuCentime(cas.attendu, executer(cas)), cas.nom).toEqual([]);
  });
});

describe('harnais de l’oracle', () => {
  it('décrit un écart avec le champ, la valeur attendue et la valeur obtenue', () => {
    expect(ecartsAuCentime({ mensualite: '1001.25' }, { mensualite: 1001.2449 })).toEqual([
      'mensualite\u202f: attendu 1001.25€, obtenu 1001.24€, écart -0.01€',
    ]);
  });

  it('accepte une valeur qui arrondit au même centime', () => {
    expect(ecartsAuCentime({ mensualite: '1001.25' }, { mensualite: 1001.2549 })).toEqual([]);
  });

  it('arrondit le demi-centime loin de zéro, montants négatifs compris (ADR 0014)', () => {
    expect(ecartsAuCentime({ a: '-0.01', b: '0.01', c: '-2.35' }, { a: -0.005, b: 0.005, c: -2.345 })).toEqual([]);
  });

  it('corrige l’erreur flottante avant l’arrondi au centime (ADR 0014)', () => {
    expect(ecartsAuCentime({ a: '1.01', b: '99767.24', c: '-1.01' }, { a: 1.005, b: 99767.23499999999, c: -1.005 })).toEqual([]);
  });

  it('signale un champ attendu absent du résultat', () => {
    expect(ecartsAuCentime({ mensualite: '1001.25' }, {})).toEqual(['mensualite\u202f: attendu 1001.25€, absent du résultat']);
  });

  it('compare un champ textuel à l’identique', () => {
    expect(ecartsAuCentime({ 'a.raison.code': 'x' }, { 'a.raison.code': 'y' })).toEqual(['a.raison.code\u202f: attendu « x », obtenu « y »']);
    expect(ecartsAuCentime({ 'a.raison.code': 'x' }, { 'a.raison.code': 'x' })).toEqual([]);
  });

  it('refuse un format de cas inconnu', () => {
    expect(() => chargerCas('test/fixtures/oracle-format-inconnu')).toThrow(/format 99 inconnu/);
  });

  it('refuse une fonction sans exécuteur', () => {
    expect(() => executer({ fichier: 'x.json', format: 1, nom: 'x', fonction: 'inconnue', entree: {}, attendu: {} })).toThrow(
      /aucun exécuteur pour « inconnue »/,
    );
  });
});
