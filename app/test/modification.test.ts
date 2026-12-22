import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { champsDe, champsLocatif, champsLogementAAcquerir, champsMenage, champsDepart, champsLogementPlusGrand, type Champ } from '../src/saisie/champs';
import { CHAMPS_MARCHE } from '../src/saisie/champsMarche';
import { modifier } from '../src/saisie/modification';
import { retablir } from '../src/saisie/propositions';
import type { Saisie, Valeur } from '../src/saisie/saisie';
import { verifier } from '../src/saisie/verifier';
import { ecrire, SAISIE_COMPLETE } from './exemples';

const ANNEE = 2027;

const avecMobilier = (s: Saisie, mobilier: Valeur): Saisie => ({ ...s, marche: { ...s.marche, mobilier } });

const nu = ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', 'reel-foncier');

describe('faire réapparaître un champ', () => {
  it('rend sa valeur par défaut à un mobilier refusé, quand on choisit le régime', () => {
    const s = avecMobilier(nu, 60000);
    const apres = modifier(s, ecrire(s, 'locatifs.0.regime', 'lmnp-reel'), ANNEE);
    expect(apres.marche.mobilier).toBe(SAISIE_COMPLETE.marche.mobilier);
    expect(verifier(apres, ANNEE)).toEqual([]);
  });

  it('rend sa valeur par défaut à un mobilier refusé, quand on rétablit les biens locatifs', () => {
    const apres = retablir(avecMobilier(nu, 60000), (s) => champsLocatif(s, 0), ANNEE);
    expect(apres.locatifs?.[0]?.regime).toBeNull();
    expect(verifier(apres, ANNEE)).toEqual([]);
  });

  it('garde un mobilier accepté', () => {
    const s = avecMobilier(nu, 8000);
    expect(modifier(s, ecrire(s, 'locatifs.0.regime', 'lmnp-reel'), ANNEE).marche.mobilier).toBe(8000);
  });

  it('redemande un second revenu illisible', () => {
    const s = ecrire(ecrire(SAISIE_COMPLETE, 'menage.revenu2', 'illisible'), 'menage.personnes', '1');
    expect(modifier(s, ecrire(s, 'menage.personnes', '2'), ANNEE).menage.revenu2).toBeNull();
  });

  it('garde une valeur refusée tant que son champ reste affiché ou masqué', () => {
    const refusee = ecrire(SAISIE_COMPLETE, 'locatifs.0.cfe', 60000);
    expect(modifier(refusee, ecrire(refusee, 'menage.age', 33), ANNEE).locatifs?.[0]?.cfe).toBe(60000);
    const masquee = ecrire(refusee, 'locatifs.0.regime', 'reel-foncier');
    expect(modifier(refusee, masquee, ANNEE).locatifs?.[0]?.cfe).toBe(60000);
  });
});

describe('rétablir une saisie acceptée', () => {
  it('garde une saisie acceptée, quelle que soit la section', async () => {
    const toutes = champsDe(SAISIE_COMPLETE);
    const valeur = (c: Champ): fc.Arbitrary<string | number> => {
      if (c.type === 'choix') return fc.constantFrom(...c.options.map((o) => o.value));
      if (c.type === 'texte') return fc.constantFrom('T2', 'Studio');
      return fc.oneof({ arbitrary: fc.integer({ min: Math.ceil(c.bornes.min), max: Math.floor(c.bornes.max) }), weight: 4 }, { arbitrary: fc.constant(c.bornes.max + 1), weight: 1 });
    };
    const avances = CHAMPS_MARCHE.filter((c) => ['vacance', 'gestion', 'mobilier'].includes(c.cle));
    const saisies = fc
      .tuple(
        fc.subarray([...toutes], { maxLength: 5 }).chain((choisis) => fc.tuple(...choisis.map(valeur)).map((valeurs) => choisis.reduce((s, c, i) => c.ecrire(s, valeurs[i] ?? null), SAISIE_COMPLETE))),
        fc.constantFrom('automatique', 'reel-foncier', 'lmnp-reel'),
        fc.subarray([...avances]),
        fc.option(fc.integer({ min: 1, max: 60 }), { nil: null }),
      )
      .map(([s, regime, refuses, dureeAnnees]): Saisie => {
        const avecRegime = ecrire(s, 'locatifs.0.regime', regime);
        const marche = refuses.reduce((m, c) => c.ecrire(m, c.bornes.max + 1), avecRegime.marche);
        return { ...avecRegime, marche: { ...marche, evenementsMarche: dureeAnnees === null ? [] : [{ type: 'stagnation', debut: ANNEE, duree: dureeAnnees }] } };
      });
    let acceptees = 0;
    await fc.assert(
      fc.property(saisies, (s) => {
        if (verifier(s, ANNEE).length > 0) return;
        acceptees += 1;
        for (const section of [champsMenage, champsLogementAAcquerir, champsDepart, champsLogementPlusGrand, (x: Saisie) => champsLocatif(x, 0)]) {
          const apres = retablir(s, section, ANNEE);
          expect(verifier(apres, ANNEE).map((e) => [e.id, e.message])).toEqual([]);
          expect(retablir(apres, section, ANNEE)).toBe(apres);
        }
      }),
      { numRuns: 3000 },
    );
    expect(acceptees).toBeGreaterThan(100);
  }, 30_000);
});
