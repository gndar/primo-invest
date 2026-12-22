import { describe, expect, it } from 'vitest';
import { compteLaRetraite, horizonParDefaut } from '../src/synthese/donnees';
import { ecrire, SAISIE_ESSENTIELLE, simulationDe } from './exemples';

const retraiteA = (departALaRetraite: number, age: number) => {
  const s = [['menage.age', age], ['menage.enveloppe', 'compte-titres'], ['menage.departALaRetraite', departALaRetraite]] as const;
  return simulationDe(s.reduce((x, [id, v]) => ecrire(x, id, v), SAISIE_ESSENTIELLE), 2027);
};

describe('horizon proposé', () => {
  it.each([
    ['la dernière année d’activité', 64, 32, 2058],
    ['l’année suivante pour une retraite dans deux ans', 64, 62, 2028],
    ['l’année en cours pour une retraite l’an prochain', 64, 63, 2027],
  ])('%s', (_, depart, age, attendu) => {
    expect(horizonParDefaut(retraiteA(depart, age))).toBe(attendu);
  });

  it('distingue la dernière année d’activité de la première année de retraite', () => {
    const simulation = retraiteA(64, 32);
    expect([2027, 2058, 2059, 2083].map((annee) => compteLaRetraite(simulation, annee))).toEqual([false, false, true, true]);
  });
});
