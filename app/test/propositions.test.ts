import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { champsDe, champsLocatif, champsLogementAAcquerir, champsMenage, champsLogementALaRetraite, valeurEffective, type Champ } from '../src/saisie/champs';
import { estModifiee, retablir } from '../src/saisie/propositions';
import { ajouterLocatif, biensLocatifs, SAISIE_VIDE, type Locatif, type Menage, type Saisie } from '../src/saisie/saisie';
import { verifier } from '../src/saisie/verifier';
import { SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const champsStudio = (s: Saisie) => champsLocatif(s, 0);

const avecMenage = (m: Partial<Menage>): Saisie => ({ ...SAISIE_ESSENTIELLE, menage: { ...SAISIE_ESSENTIELLE.menage, duree: null, ...m } });

describe('rétablir une section', () => {
  it('remet ses valeurs proposées et garde les réponses sans valeur proposée', () => {
    const { logementAAcquerir, ...reste } = retablir(SAISIE_COMPLETE, champsLogementAAcquerir, 2027);
    expect(logementAAcquerir).toEqual({ ...SAISIE_VIDE.logementAAcquerir, ville: 'Moyenne nationale', surface: 60 });
    const { menage, logementALaRetraite, locatifs, marche } = SAISIE_COMPLETE;
    expect(reste).toEqual({ menage, logementALaRetraite, locatifs, marche });
  });

  it.each(['Studio', 'Studio '])('garde le nom « %s », la ville et la surface d’un bien locatif', (nom) => {
    const s = { ...SAISIE_COMPLETE, locatifs: biensLocatifs(SAISIE_COMPLETE).map((l) => ({ ...l, nom })) };
    const { locatifs } = retablir(s, champsStudio, 2027);
    expect(locatifs).toEqual(ajouterLocatif(SAISIE_VIDE, { nom, ville: 'Moyenne nationale', surface: 25 }).locatifs);
  });

  it('garde le déménagement prévu, la ville et la surface du logement à la retraite', () => {
    const s: Saisie = { ...SAISIE_COMPLETE, logementALaRetraite: { ...SAISIE_COMPLETE.logementALaRetraite, ville: 'Nice' } };
    expect(retablir(s, champsLogementALaRetraite, 2027).logementALaRetraite).toEqual({ ...SAISIE_VIDE.logementALaRetraite, demenagement: 'oui', ville: 'Nice', surface: 75 });
  });

  it('remplace aussi une valeur refusée', () => {
    const s = avecMenage({ duree: '2.500' });
    expect(retablir(s, champsMenage, 2027)).toEqual(avecMenage({}));
  });

  it.each([
    ['rien n’est saisi à la place d’une valeur proposée', avecMenage({})],
    ['la valeur saisie est égale à la valeur proposée', avecMenage({ depart: 64, mode: 'rente' })],
  ])('ne change rien quand %s', (_, s) => {
    expect(retablir(s, champsMenage, 2027)).toBe(s);
  });

  it('ne touche pas une valeur absente de la section affichée', () => {
    const s = avecMenage({ duree: 30, mode: 'capital-preserve' });
    expect(retablir(s, (x) => champsMenage(x).filter((c) => c.id !== 'menage.duree'), 2027)).toEqual(avecMenage({ duree: 30 }));
  });

  it('garde l’âge de départ quand le PEA rétabli interdit d’en proposer un', () => {
    const s = avecMenage({ age: 61, depart: 66, enveloppe: 'assurance-vie' });
    expect(retablir(s, champsMenage, 2027)).toEqual(avecMenage({ age: 61, depart: 66 }));
  });

  it('rétablit l’âge de départ sans imposer un PEA qui interdirait d’en proposer un', () => {
    const s = avecMenage({ age: 60, depart: 62, enveloppe: 'assurance-vie' });
    const apres = avecMenage({ age: 60, enveloppe: 'assurance-vie' });
    expect(retablir(s, champsMenage, 2027)).toEqual(apres);
    expect(retablir(apres, champsMenage, 2027)).toBe(apres);
  });

  it.each<[string, Partial<Locatif>]>([
    ['une CFE et une part du terrain', { cfe: 400, terrain: 30 }],
    ['une CFE invalide', { cfe: 60000 }],
  ])('rétablit en une fois %s que le régime rétabli fait réapparaître', (_, masques) => {
    const s = { ...SAISIE_COMPLETE, locatifs: biensLocatifs(SAISIE_COMPLETE).map((l) => ({ ...l, regime: 'reel-foncier', ...masques })) };
    const apres = retablir(s, champsStudio, 2027);
    expect(apres.locatifs).toEqual(ajouterLocatif(SAISIE_VIDE, { nom: 'Studio', ville: 'Moyenne nationale', surface: 25 }).locatifs);
    expect(verifier(apres, 2027)).toEqual([]);
  });

  it('rétablit en un clic tout ce que la section affiche ensuite, sans rien perdre d’autre', async () => {
    const toutes = champsDe(SAISIE_COMPLETE);
    const valeur = (c: Champ): fc.Arbitrary<string | number> => {
      if (c.type === 'choix') return fc.constantFrom(...c.options.map((o) => o.value));
      if (c.type === 'texte') return fc.constantFrom('T2', 'Studio ');
      return fc.oneof({ arbitrary: fc.integer({ min: Math.ceil(c.bornes.min), max: Math.floor(c.bornes.max) }), weight: 4 }, { arbitrary: fc.constantFrom('illisible', c.bornes.max + 1), weight: 1 });
    };
    const saisies = fc
      .subarray([...toutes])
      .chain((choisis) => fc.tuple(...choisis.map(valeur)).map((valeurs) => choisis.reduce((s, c, i) => c.ecrire(s, valeurs[i] ?? null), SAISIE_COMPLETE)));
    const masquees = (s: Saisie, affiches: ReadonlySet<string>) => toutes.filter((c) => !affiches.has(c.id)).map((c) => [c.id, c.valeur(s)]);
    const perdus = (avant: Saisie, ensuite: Saisie) => champsDe(ensuite).filter((c) => valeurEffective(avant, c) !== null && valeurEffective(ensuite, c) === null).map((c) => c.id);
    const erreurs = (s: Saisie) => verifier(s, 2027).map((e) => e.id);
    const nouvellesErreurs = (avant: Saisie, ensuite: Saisie) => erreurs(ensuite).filter((id) => !erreurs(avant).includes(id));
    let reapparus = 0;
    await fc.assert(
      fc.property(saisies, (s) => {
        for (const section of [champsMenage, champsLogementAAcquerir, champsLogementALaRetraite, champsStudio]) {
          const apres = retablir(s, section, 2027);
          const [avant, ensuite] = [section(s), section(apres)];
          const affiches = new Set([...avant, ...ensuite].map((c) => c.id));
          expect(masquees(apres, affiches)).toEqual(masquees(s, affiches));
          expect(perdus(s, apres)).toEqual([]);
          for (const c of ensuite) if (estModifiee(c.valeur(apres), c.proposition(apres))) expect([...perdus(apres, c.ecrire(apres, null)), ...nouvellesErreurs(apres, c.ecrire(apres, null))], c.id).not.toEqual([]);
          expect(retablir(apres, section, 2027)).toBe(apres);
          reapparus += ensuite.filter((c) => c.valeur(s) !== null && c.valeur(apres) === null && !avant.some((x) => x.id === c.id)).length;
        }
      }),
      { numRuns: 1000 },
    );
    expect(reapparus).toBeGreaterThan(100);
  }, 30_000);
});
