import { describe, expect, it, test } from 'vitest';
import { eurosParMois } from '../src/format';
import { classer, legende } from '../src/retraite/donnees';

const reste = { pension: 2000, revenuPatrimoine: 500, loyersNets: 0, prelevementDeficitRetraite: 0, coutLogement: 0, total: 2500 };

test('retranche le coût du logement dans la légende, sans signe moins s’il est nul', () => {
  expect(legende({ ...reste, coutLogement: 800, total: 1700 }, false).map(eurosParMois)).toEqual(['2\u202f000€/mois', '500€/mois', '0€/mois', '−800€/mois']);
  expect(legende(reste, false).map(eurosParMois)).toEqual(['2\u202f000€/mois', '500€/mois', '0€/mois', '0€/mois']);
});

test('ajoute à la légende ce qui est pris sur l’épargne, avant le coût du logement', () => {
  expect(legende({ ...reste, prelevementDeficitRetraite: 300, coutLogement: 2800, total: 0 }, true).map(eurosParMois)).toEqual(['2\u202f000€/mois', '500€/mois', '0€/mois', '300€/mois', '−2\u202f800€/mois']);
});

describe('classement de la Retraite', () => {
  const ordre = (...scenarios: readonly (readonly [string, number, number])[]) =>
    classer(scenarios.map(([nom, total, prelevementDeficitRetraite]) => ({ nom, resteAVivre: { ...reste, total, prelevementDeficitRetraite } }))).map((s) => s.nom);

  it('suit le reste à vivre, même s’il a fallu puiser dans l’épargne', () => {
    expect(ordre(['faible', 100, 0], ['fort', 900, 50])).toEqual(['fort', 'faible']);
  });

  it('à reste à vivre affiché nul, place d’abord celui qui puise le moins dans l’épargne', () => {
    expect(ordre(['puise beaucoup', 0, 1200], ['puise peu', 0, 80], ['presque nul', 0.4, 600])).toEqual(['puise peu', 'presque nul', 'puise beaucoup']);
  });

  it('sans déficit, garde l’ordre des restes à vivre à moins d’un euro près', () => {
    expect(ordre(['b', 1500.1, 0], ['a', 1500.3, 0])).toEqual(['a', 'b']);
  });
});
