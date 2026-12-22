import { describe, expect, it, test } from 'vitest';
import { eurosParMois } from '../src/format';
import { classer, composantes } from '../src/retraite/donnees';

const reste = { pension: 2000, revenuPatrimoine: 500, loyersNets: 0, prelevementDeficitRetraite: 0, coutLogement: 0, total: 2500 };

const lire = (r: typeof reste) => composantes([r]).map(({ libelle, montant }) => [libelle, eurosParMois(montant(r))]);

test('retranche le coût du logement, sans signe moins s’il est nul', () => {
  const sources = [['Pension', '2\u202f000€/mois'], ['Revenu du patrimoine', '500€/mois'], ['Loyers nets', '0€/mois']];
  expect(lire({ ...reste, coutLogement: 800, total: 1700 })).toEqual([...sources, ['Coût du logement', '−800€/mois']]);
  expect(lire(reste)).toEqual([...sources, ['Coût du logement', '0€/mois']]);
});

test('ajoute ce qui est pris sur l’épargne, avant le coût du logement', () => {
  expect(lire({ ...reste, prelevementDeficitRetraite: 300, coutLogement: 2800, total: 0 }).slice(3)).toEqual([['Pris sur l’épargne', '300€/mois'], ['Coût du logement', '−2\u202f800€/mois']]);
});

test('ne montre ce qui est pris sur l’épargne qu’à partir d’un euro par mois affiché', () => {
  const libelles = (...preleves: readonly number[]) => composantes(preleves.map((prelevementDeficitRetraite) => ({ ...reste, prelevementDeficitRetraite }))).map((c) => c.libelle);
  expect(libelles(0.49)).not.toContain('Pris sur l’épargne');
  expect(libelles(0.5)).toContain('Pris sur l’épargne');
  expect(libelles(0, 0.5)).toContain('Pris sur l’épargne');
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

  it('à montants affichés égaux, ne départage pas selon un prélèvement affiché nul', () => {
    expect(ordre(['b', 500.1, 0], ['a', 500.3, 0.3])).toEqual(['a', 'b']);
  });

  it('sans déficit, garde l’ordre des restes à vivre à moins d’un euro près', () => {
    expect(ordre(['b', 1500.1, 0], ['a', 1500.3, 0])).toEqual(['a', 'b']);
  });
});
