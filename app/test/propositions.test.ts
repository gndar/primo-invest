import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { champsDe, champsLocatif, champsMenage, champsResidence, champsSuivante, type Champ } from '../src/saisie/champs';
import { retablir } from '../src/saisie/propositions';
import { ajouterLocatif, SAISIE_VIDE, type Menage, type Saisie } from '../src/saisie/saisie';
import { SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const avecMenage = (m: Partial<Menage>): Saisie => ({ ...SAISIE_ESSENTIELLE, menage: { ...SAISIE_ESSENTIELLE.menage, duree: null, ...m } });

describe('rétablir une section', () => {
  it('remet ses valeurs proposées et garde les réponses sans valeur proposée', () => {
    const { residence, ...reste } = retablir(SAISIE_COMPLETE, champsResidence(SAISIE_COMPLETE));
    expect(residence).toEqual({ ...SAISIE_VIDE.residence, ville: 'Moyenne nationale', surface: 60 });
    const { menage, suivante, locatifs, marche } = SAISIE_COMPLETE;
    expect(reste).toEqual({ menage, suivante, locatifs, marche });
  });

  it.each(['Studio', 'Studio '])('garde le nom « %s », la ville et la surface d’un bien locatif', (nom) => {
    const s = { ...SAISIE_COMPLETE, locatifs: SAISIE_COMPLETE.locatifs.map((l) => ({ ...l, nom })) };
    const { locatifs } = retablir(s, champsLocatif(s, 0));
    expect(locatifs).toEqual(ajouterLocatif(SAISIE_VIDE, { nom, ville: 'Moyenne nationale', surface: 25 }).locatifs);
  });

  it('remet le logement à la retraite sur le logement actuel', () => {
    expect(retablir(SAISIE_COMPLETE, champsSuivante(SAISIE_COMPLETE)).suivante).toEqual(SAISIE_VIDE.suivante);
  });

  it('remplace aussi une valeur refusée', () => {
    const s = avecMenage({ duree: '2.500' });
    expect(retablir(s, champsMenage(s))).toEqual(avecMenage({}));
  });

  it.each([
    ['rien n’est saisi à la place d’une valeur proposée', avecMenage({})],
    ['la valeur saisie est égale à la valeur proposée', avecMenage({ depart: 64, mode: 'rente' })],
  ])('ne change rien quand %s', (_, s) => {
    expect(retablir(s, champsMenage(s))).toBe(s);
  });

  it('ne touche pas une valeur absente de la section affichée', () => {
    const s = avecMenage({ duree: 30, mode: 'capital-preserve' });
    expect(retablir(s, champsMenage(s).filter((c) => c.id !== 'menage.duree'))).toEqual(avecMenage({ duree: 30 }));
  });

  it('garde l’âge de départ quand le PEA rétabli interdit d’en proposer un', () => {
    const s = avecMenage({ age: 61, depart: 66, enveloppe: 'assurance-vie' });
    expect(retablir(s, champsMenage(s))).toEqual(avecMenage({ age: 61, depart: 66 }));
  });

  it('n’efface jamais une réponse sans valeur proposée et s’applique en une fois', async () => {
    const valeur = (c: Champ): fc.Arbitrary<string | number> =>
      c.type === 'choix' ? fc.constantFrom(...c.options.map((o) => o.value)) : c.type === 'texte' ? fc.constantFrom('T2', 'Studio ') : fc.integer({ min: Math.ceil(c.bornes.min), max: Math.floor(c.bornes.max) });
    const saisies = fc
      .subarray([...champsDe(SAISIE_COMPLETE)])
      .chain((choisis) => fc.tuple(...choisis.map(valeur)).map((valeurs) => choisis.reduce((s, c, i) => c.ecrire(s, valeurs[i] ?? null), SAISIE_COMPLETE)));
    await fc.assert(
      fc.property(saisies, (s) => {
        for (const champs of [champsMenage(s), champsResidence(s), champsSuivante(s), champsLocatif(s, 0)]) {
          const apres = retablir(s, champs);
          for (const c of champs) if (c.valeur(s) !== null && c.valeur(apres) === null) expect(c.proposition(apres), c.id).not.toBeNull();
          expect(retablir(apres, champs)).toBe(apres);
        }
      }),
      { numRuns: 1000 },
    );
  });
});
