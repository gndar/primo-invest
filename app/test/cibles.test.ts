import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { champsDe } from '../src/saisie/champs';
import { ajouterLocatif, type Saisie, type Valeur } from '../src/saisie/saisie';
import type { Cible } from '../src/saisie/cibles';
import { calculer, type Simulation } from '../src/saisie/simulation';
import { hypothesesNonValides, nonProposes, signalements } from '../src/synthese/donnees';
import { ecrire, SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const simuler = (s: Saisie): Simulation => {
  const c = calculer(s, 2027);
  if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
  return c.simulation;
};

const ecartes = (s: Saisie) => nonProposes(simuler(s));

describe('champ à remplir pour qu’un scénario soit proposé', () => {
  it.each([
    ['Aucun déménagement saisi', SAISIE_ESSENTIELLE, 'suivante.ville'],
    ['Retraite trop proche pour un achat différé', ecrire(SAISIE_ESSENTIELLE, 'menage.age', 58), 'menage.depart'],
    ['Achat de la résidence principale après le déménagement', ecrire(SAISIE_COMPLETE, 'residence.attente', 9), 'residence.attente'],
    ['Loyers au-delà du plafond du micro-foncier', ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.loyer', 1310), 'locatifs.0.regime', 'micro-foncier'), 'locatifs.0.regime'],
    ['Achat différé possible seulement en location nue', ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', 'lmnp-reel'), 'locatifs.0.regime'],
  ])('%s', (raison, saisie, attendu) => {
    const cible = ecartes(saisie).find((g) => g.raison === raison)?.cible;
    expect(cible?.champ).toBe(attendu);
    expect(champsDe(saisie).find((c) => c.id === attendu)?.onglet).toBe(cible?.onglet);
  });

  it('demande d’ajouter un bien quand aucun bien locatif n’est saisi', () => {
    expect(ecartes(SAISIE_ESSENTIELLE).find((g) => g.raison === 'Aucun bien locatif saisi')).toEqual({
      raison: 'Aucun bien locatif saisi',
      cible: { onglet: 'locatifs', champ: 'locatifs.ajout' },
      noms: ['Locataire + bien locatif', 'Investir avant d’habiter', 'Résidence principale puis locatif'],
    });
  });
});

const modifier = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [id, v]) => ecrire(x, id, v), s);

const DEUX_LOCATIFS = ajouterLocatif(SAISIE_COMPLETE, { ...SAISIE_COMPLETE.locatifs[0], nom: 'Deux-pièces' });
const TROP_CHER = { prix: 500000, apport: 45000 };
const enTropCher = (rang: number) => ({ [`locatifs.${rang}.prix`]: TROP_CHER.prix, [`locatifs.${rang}.apport`]: TROP_CHER.apport });

const lignes = (s: Saisie) => hypothesesNonValides(simuler(s)).map(({ raison, cible, noms }) => [raison, cible?.champ, noms]);

describe('champ à corriger pour qu’un scénario soit calculable', () => {
  it.each<[string, Readonly<Record<string, Valeur>>, Cible['champ'], string]>([
    ['En 2027, votre logement coûte plus que votre budget mensuel', { 'menage.budget': 300 }, 'menage.budget', 'Rester locataire'],
    ['En 2027, « Studio » vous fait dépasser votre budget mensuel', { 'menage.budget': 1900, 'locatifs.0.loyer': 100 }, 'locatifs.0.prix', 'Locataire + bien locatif'],
    ['En 2035, votre résidence principale mise en location vous fait dépasser votre budget mensuel', { 'menage.budget': 1900 }, 'residence.prix', 'Acheter puis louer la résidence principale'],
    ['En 2030, votre épargne disponible ne couvrira pas les frais d’achat', { 'residence.prix': 2000000 }, 'residence.prix', 'Louer puis acheter'],
    ['En 2035, votre épargne disponible et la revente de votre logement ne couvriront pas les frais d’achat', { 'suivante.prix': 9000000 }, 'suivante.prix', 'Acheter la résidence principale'],
    ['Votre apport dépasse votre épargne disponible', { 'residence.apport': 50000 }, 'residence.apport', 'Acheter la résidence principale'],
    ['Votre apport ne couvre pas les frais d’achat', { 'residence.apport': 5000 }, 'residence.apport', 'Acheter la résidence principale'],
    ['Votre apport et le mobilier dépassent votre épargne disponible', { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.apport': 45000 }, 'locatifs.0.apport', 'Locataire + bien locatif'],
    ['Taux d’endettement trop élevé', { 'residence.prix': 480000, 'residence.apport': 45000 }, 'residence.prix', 'Acheter la résidence principale'],
    ['Taux d’endettement trop élevé', { 'suivante.prix': 1200000 }, 'suivante.prix', 'Acheter la résidence principale'],
    ['Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge', { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.loyer': 4500 }, 'locatifs.0.loyer', 'Locataire + bien locatif'],
  ])('%s, %o', (raison, valeurs, champ, nom) => {
    const saisie = modifier(SAISIE_COMPLETE, valeurs);
    expect(lignes(saisie)).toContainEqual([raison, champ, expect.arrayContaining([nom])]);
    expect(signalements(simuler(saisie)).get(champ)).toContain(raison);
    expect(signalements(simuler(SAISIE_COMPLETE)).size).toBe(0);
  });

  it('désigne le bon bien locatif', () => {
    const saisie = modifier(DEUX_LOCATIFS, enTropCher(1));
    expect(lignes(saisie)).toEqual([['Taux d’endettement trop élevé', 'locatifs.1.prix', ['Locataire + Deux-pièces']]]);
    expect([...signalements(simuler(saisie))]).toEqual([['locatifs.1.prix', ['Taux d’endettement trop élevé']]]);
  });

  it('désigne le bien loué qui fait dépasser le budget, pas le budget', () => {
    const saisie = modifier(DEUX_LOCATIFS, { 'menage.budget': 2000, 'locatifs.1.prix': 200000, 'locatifs.1.loyer': 100 });
    expect(lignes(saisie)).toContainEqual(['En 2027, « Deux-pièces » vous fait dépasser votre budget mensuel', 'locatifs.1.prix', ['Locataire + Deux-pièces']]);
    expect(signalements(simuler(saisie)).has('menage.budget')).toBe(false);
  });

  it('garde le budget quand le logement suffit à le dépasser', () => {
    const lignesDuBudget = lignes(modifier(SAISIE_COMPLETE, { 'menage.budget': 300 }));
    expect(lignesDuBudget).toContainEqual(['En 2027, votre logement coûte plus que votre budget mensuel', 'menage.budget', expect.arrayContaining(['Rester locataire', 'Locataire + bien locatif'])]);
  });

  it.each<[string | null, string, Cible['champ']]>([
    [null, 'En 2030, votre logement coûte plus que votre budget mensuel', 'menage.budget'],
    ['Deux-pièces', 'En 2030, « Deux-pièces » vous fait dépasser votre budget mensuel', 'locatifs.1.prix'],
  ])('désigne le bien loué que donne le moteur pour un budget dépassé\u202f: %s', (bien, raison, champ) => {
    const base = simuler(DEUX_LOCATIFS);
    const nom = 'Locataire + Studio';
    const simulation: Simulation = { ...base, resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'cout-logement-superieur-au-budget', annee: 2030, bien } }] } };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison, cible: expect.objectContaining({ champ }), noms: [nom] }]);
  });

  it('sépare deux biens en cause pour la même raison', () => {
    const saisie = modifier(DEUX_LOCATIFS, { ...enTropCher(0), ...enTropCher(1) });
    const endettement = lignes(saisie).filter(([raison]) => raison === 'Taux d’endettement trop élevé');
    expect(endettement).toContainEqual(['Taux d’endettement trop élevé', 'locatifs.0.prix', expect.arrayContaining(['Locataire + Studio'])]);
    expect(endettement).toContainEqual(['Taux d’endettement trop élevé', 'locatifs.1.prix', ['Locataire + Deux-pièces']]);
  });

  it.each([
    ['Acheter la résidence principale', 2027, 'Résidence principale', 'residence.dureePret'],
    ['Acheter la résidence principale', 2035, 'Résidence suivante', 'residence.dureePret'],
    ['Locataire + bien locatif', 2027, 'Studio', 'locatifs.0.dureePret'],
  ])('mène à la durée du prêt trop longue\u202f: %s en %i', (nom, annee, bien, champ) => {
    const simulation: Simulation = { ...simuler(SAISIE_COMPLETE), resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'duree-hcsf', annee, bien } }] } };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison: 'Durée du prêt trop longue', cible: expect.objectContaining({ champ }), noms: [nom] }]);
  });

  it('désigne le bien que donne le moteur quand deux achats tombent la même année', () => {
    const base = simuler(SAISIE_COMPLETE);
    const nom = 'Locataire + bien locatif';
    const [achat] = base.entree.scenarios.find((s) => s.nom === nom)!.evenements;
    const residence = base.entree.scenarios.find((s) => s.nom === 'Acheter la résidence principale')!.evenements[0];
    const simulation: Simulation = {
      ...base,
      entree: { ...base.entree, scenarios: [{ nom, enveloppe: 'pea', evenements: [residence!, achat!] }] },
      resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'taux-endettement-hcsf', annee: 2027, bien: 'Studio' } }] },
    };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison: 'Taux d’endettement trop élevé', cible: { onglet: 'locatifs', champ: 'locatifs.0.prix' }, noms: [nom] }]);
  });

  it('ne signale que la première année d’une même raison', () => {
    const simulation: Simulation = {
      ...simuler(SAISIE_COMPLETE),
      resultat: { scenarios: [2040, 2031].map((annee) => ({ nom: `Scénario ${annee}`, faisable: false, raison: { code: 'cout-logement-superieur-au-budget', annee, bien: null } })) },
    };
    expect(signalements(simulation).get('menage.budget')).toEqual(['En 2031, votre logement coûte plus que votre budget mensuel']);
  });

  it('mène chaque raison à un champ affiché, quelle que soit la saisie', { timeout: 120000 }, async () => {
    const saisies = fc.constantFrom(SAISIE_ESSENTIELLE, SAISIE_COMPLETE, DEUX_LOCATIFS).chain((s) =>
      fc.subarray(champsDe(s).filter((c) => c.type !== 'texte'), { maxLength: 6 }).chain((choisis) =>
        fc
          .tuple(...choisis.map((c): fc.Arbitrary<string | number> => (c.type === 'choix' ? fc.constantFrom(...c.options.map((o) => o.value)) : fc.integer({ min: Math.ceil(c.bornes.min), max: Math.floor(c.bornes.max) }))))
          .map((valeurs) => choisis.reduce((x, c, i) => c.ecrire(x, valeurs[i] ?? null), s)),
      ),
    );
    const vues = new Set<string>();
    await fc.assert(
      fc.property(saisies, (s) => {
        const c = calculer(s, 2027);
        if ('erreurs' in c) return;
        const signales = signalements(c.simulation);
        for (const { raison, cible } of hypothesesNonValides(c.simulation)) {
          vues.add(raison.replace(/^En \d+, /, ''));
          expect(champsDe(s).find((x) => x.id === cible?.champ)?.onglet).toBe(cible?.onglet);
          expect(signales.has(cible!.champ)).toBe(true);
        }
      }),
      { numRuns: 1500 },
    );
    expect(vues.size).toBeGreaterThanOrEqual(4);
  });
});
