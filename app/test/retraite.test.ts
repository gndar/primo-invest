import { expect, test } from 'vitest';
import { eurosParMois } from '../src/format';
import { legende } from '../src/retraite/donnees';

const reste = { pension: 2000, revenuPatrimoine: 500, loyersNets: 0, coutLogement: 0, total: 2500 };

test('retranche le coût du logement dans la légende, sans signe moins s’il est nul', () => {
  expect(legende({ ...reste, coutLogement: 800, total: 1700 }).map(eurosParMois)).toEqual(['2\u202f000€/mois', '500€/mois', '0€/mois', '−800€/mois']);
  expect(legende(reste).map(eurosParMois)).toEqual(['2\u202f000€/mois', '500€/mois', '0€/mois', '0€/mois']);
});
