import { describe, expect, it } from 'vitest';
import { champsDe, champsDepart, champsLogementPlusGrand } from '../src/saisie/champs';
import { retablir } from '../src/saisie/propositions';
import { SAISIE_VIDE, type Projet, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer } from '../src/saisie/simulation';
import { limitesRetraite, verifier } from '../src/saisie/verifier';
import { ecrire, SAISIE_ESSENTIELLE, simulationDe, simulations } from './exemples';

const ANNEE = 2027;

const refus = (s: Saisie) => verifier(s, ANNEE).map((e) => [e.id, e.message.replace(/\u00a0/g, ' ')]);
const simulation = (s: Saisie) => simulationDe(s, ANNEE);
const remplir = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [id, v]) => ecrire(x, id, v), s);
const proposee = (s: Saisie, id: string) => champsDe(s).find((c) => c.id === id)?.proposition(s);
const prevoir = (projet: Projet, valeurs: Readonly<Record<string, Valeur>>, s = SAISIE_ESSENTIELLE) =>
  remplir(ecrire(s, `${projet}.prevu`, 'oui'), Object.fromEntries(Object.entries(valeurs).map(([cle, v]) => [`${projet}.${cle}`, v])));

const PARTIR = { ville: 'Nice', surface: 40, age: 45 };
const AGRANDIR = { surface: 90, age: 50 };
const DEUX_PROJETS = prevoir('logementPlusGrand', AGRANDIR, prevoir('depart', PARTIR));

const annees = (s: Saisie) => new Set(simulations(s, ANNEE).flatMap((x) => x.entree.scenarios.flatMap((y) => y.evenements.filter((e) => e.type === 'demenager').map((e) => e.annee))));

describe('projets', () => {
  it('ne montre que la question d’un projet qui n’est pas prévu, avec les mêmes résultats sans réponse et avec « Non »', () => {
    const sansReponse: Saisie = { ...SAISIE_ESSENTIELLE, depart: SAISIE_VIDE.depart, logementPlusGrand: SAISIE_VIDE.logementPlusGrand };
    for (const s of [sansReponse, SAISIE_ESSENTIELLE]) {
      expect(champsDepart(s).map((c) => c.id)).toEqual(['depart.prevu']);
      expect(champsLogementPlusGrand(s).map((c) => c.id)).toEqual(['logementPlusGrand.prevu']);
    }
    expect([sansReponse, SAISIE_ESSENTIELLE].map((s) => [s.depart.prevu, s.logementPlusGrand.prevu])).toEqual([[null, null], ['non', 'non']]);
    expect(simulation(sansReponse)).toEqual(simulation(SAISIE_ESSENTIELLE));
  });

  it('prévoit chaque projet indépendamment de l’autre et garde ses réponses masquées', () => {
    expect(refus(DEUX_PROJETS)).toEqual([]);
    const sansDepart = ecrire(DEUX_PROJETS, 'depart.prevu', 'non');
    const sansPlusGrand = ecrire(DEUX_PROJETS, 'logementPlusGrand.prevu', 'non');
    expect([annees(sansDepart), annees(sansPlusGrand)]).toEqual([new Set([2045]), new Set([2040, 2059])]);
    expect(ecrire(sansDepart, 'depart.prevu', 'oui')).toEqual(DEUX_PROJETS);
    expect(champsLogementPlusGrand(sansDepart).length).toBeGreaterThan(1);
    expect(champsDepart(sansDepart)).toHaveLength(1);
  });

  it('écarte du calcul le seul projet incomplet ou refusé, et le signale', () => {
    const calcul = (s: Saisie) => {
      const c = calculer(s, ANNEE);
      if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
      return { projetsIncomplets: c.projetsIncomplets, simulations: c.simulations };
    };
    const jeReste = simulations(SAISIE_ESSENTIELLE, ANNEE);
    const departSeul = simulations(prevoir('depart', PARTIR), ANNEE);
    const plusGrandSeul = simulations(prevoir('logementPlusGrand', AGRANDIR), ANNEE);
    expect(calcul(DEUX_PROJETS).projetsIncomplets).toEqual([]);
    expect(calcul(ecrire(DEUX_PROJETS, 'logementPlusGrand.surface', null))).toEqual({ projetsIncomplets: ['logementPlusGrand'], simulations: departSeul });
    expect(calcul(ecrire(DEUX_PROJETS, 'depart.ville', null))).toEqual({ projetsIncomplets: ['depart'], simulations: plusGrandSeul });
    expect(calcul(ecrire(DEUX_PROJETS, 'depart.age', 63))).toEqual({ projetsIncomplets: ['depart'], simulations: plusGrandSeul });
    expect(calcul(remplir(DEUX_PROJETS, { 'depart.ville': null, 'logementPlusGrand.surface': null }))).toEqual({ projetsIncomplets: ['depart', 'logementPlusGrand'], simulations: jeReste });
    expect(calculer(remplir(DEUX_PROJETS, { 'depart.ville': null, 'menage.budget': null }), ANNEE)).toHaveProperty('erreurs');
  });

  it('cite ce qui manque à chaque projet incomplet, quel que soit l’état de l’autre', () => {
    const sansDescription = remplir(DEUX_PROJETS, { 'depart.ville': null, 'depart.surface': null, 'logementPlusGrand.surface': null });
    const manques = (s: Saisie) => verifier(s, ANNEE).filter((e) => e.manquant).map((e) => e.libelle).sort();
    const DESCRIPTIONS = ['Surface du logement plus grand', 'Ville du logement après le départ'];
    expect(manques(sansDescription)).toEqual(DESCRIPTIONS);
    expect(manques(remplir(sansDescription, { 'depart.age': 63 }))).toEqual(DESCRIPTIONS);
    expect(manques(remplir(sansDescription, { 'logementPlusGrand.age': 63 }))).toEqual(DESCRIPTIONS);
    expect(manques(remplir(sansDescription, { 'depart.ville': 'Moyenne nationale' }))).toEqual(['Surface du logement après le départ', 'Surface du logement plus grand']);
    expect(manques(remplir(sansDescription, { 'menage.age': 60 }))).toEqual(['Départ à la retraite', ...DESCRIPTIONS]);
  });

  it.each(['depart', 'logementPlusGrand'] as const)('propose la date dès que le projet est prévu, puis la contrôle\u202f: %s', (projet) => {
    const s = prevoir(projet, { ...(projet === 'depart' ? { ville: 'Nice' } : {}), surface: 90 });
    const age = `${projet}.age`;
    expect(proposee(ecrire(SAISIE_ESSENTIELLE, `${projet}.prevu`, 'oui'), age)).toBe(59);
    expect(proposee(ecrire(s, 'menage.enveloppe', 'compte-titres'), age)).toBe(63);
    expect(refus(ecrire(s, age, 40))).toEqual([]);
    expect(refus(ecrire(s, age, 32))).toEqual([[age, 'Après votre âge actuel, 32 ans']]);
    expect(refus(ecrire(s, age, 60))).toEqual([[age, 'Au moins 5 ans avant la retraite avec un PEA']]);
  });

  it('borne l’âge de départ à la retraite par le plus tardif des deux projets', () => {
    expect(limitesRetraite(remplir(DEUX_PROJETS, { 'depart.age': 58, 'logementPlusGrand.age': 52 }), ANNEE).departALaRetraite.min).toBe(63);
    expect(limitesRetraite(remplir(DEUX_PROJETS, { 'depart.age': 40, 'logementPlusGrand.age': 57 }), ANNEE).departALaRetraite.min).toBe(62);
  });

  it('refuse à 69 ans chacun des projets prévus', () => {
    const s = remplir(DEUX_PROJETS, { 'menage.age': 69, 'menage.departALaRetraite': 70, 'menage.enveloppe': 'compte-titres' });
    const message = 'À 69 ans, répondez « Non »\u202f: un déménagement doit précéder la retraite, à 70 ans au plus';
    expect(refus(s)).toEqual([['depart.prevu', message], ['logementPlusGrand.prevu', message]]);
    expect(refus(ecrire(s, 'depart.prevu', 'non'))).toEqual([['logementPlusGrand.prevu', message]]);
  });

  it('nomme sans ambiguïté le champ à corriger', () => {
    const s = remplir(DEUX_PROJETS, { 'depart.age': 20, 'depart.prix': 1, 'logementPlusGrand.age': 20, 'logementPlusGrand.prix': 1 });
    expect(verifier(s, ANNEE).map((e) => e.libelle).sort()).toEqual([
      'Prix d’achat du logement après le départ',
      'Prix d’achat du logement plus grand',
      'Âge au déménagement dans le logement plus grand',
      'Âge au départ',
    ]);
  });
});

describe('logement plus grand', () => {
  const NI_PLUS_GRAND_NI_PLUS_CHER = [['logementPlusGrand.surface', 'Augmentez la surface ou le prix\u202f: ce logement n’est ni plus grand ni plus cher que le logement à acquérir']];

  it('n’a pas de ville à choisir et propose ses montants dans celle du logement à acquérir', () => {
    const s = prevoir('logementPlusGrand', { surface: 100 }, ecrire(SAISIE_ESSENTIELLE, 'logementAAcquerir.ville', 'Lyon'));
    expect(champsLogementPlusGrand(s).map((c) => c.id)).not.toContain('logementPlusGrand.ville');
    expect(['prix', 'loyer', 'charges'].map((c) => proposee(s, `logementPlusGrand.${c}`))).toEqual([446000, 1510, 124]);
    expect(refus(remplir(s, { 'logementPlusGrand.prix': 500000, 'logementPlusGrand.loyer': 1700, 'logementPlusGrand.charges': 150 }))).toEqual([]);
  });

  it('demande la surface tant que rien ne diffère du logement à acquérir', () => {
    expect(refus(prevoir('logementPlusGrand', {}))).toEqual([['logementPlusGrand.surface', 'À renseigner']]);
    expect(refus(prevoir('logementPlusGrand', { prix: 280000 }))).toEqual([['logementPlusGrand.surface', 'À renseigner']]);
  });

  it.each<[string, Readonly<Record<string, Valeur>>]>([
    ['plus petit et moins cher, au prix proposé', { surface: 20 }],
    ['plus petit et moins cher', { surface: 59, prix: 279000 }],
    ['plus petit au même prix', { surface: 59, prix: 280000 }],
    ['de même surface et moins cher', { surface: 60, prix: 279000 }],
    ['de même surface au même prix', { surface: 60, prix: 280000 }],
    ['de même surface, au prix proposé', { surface: 60 }],
  ])('refuse un logement %s', (_, valeurs) => {
    expect(refus(prevoir('logementPlusGrand', valeurs))).toEqual(NI_PLUS_GRAND_NI_PLUS_CHER);
  });

  it.each<[string, Readonly<Record<string, Valeur>>]>([
    ['plus grand et moins cher', { surface: 61, prix: 200000 }],
    ['plus petit et plus cher', { surface: 59, prix: 281000 }],
    ['de même surface et plus cher', { surface: 60, prix: 281000 }],
  ])('accepte un logement %s', (_, valeurs) => {
    expect(refus(prevoir('logementPlusGrand', valeurs))).toEqual([]);
  });

  it('compare au logement à acquérir où que la modification ait lieu, et au prix simulé même s’il n’est que proposé', () => {
    const s = prevoir('logementPlusGrand', { surface: 80 });
    expect(refus(ecrire(s, 'logementAAcquerir.surface', 80))).toEqual(NI_PLUS_GRAND_NI_PLUS_CHER);
    expect(refus(remplir(s, { 'logementAAcquerir.surface': 80, 'logementAAcquerir.prix': 150000 }))).toEqual([]);
  });

  it('demande une surface au lieu d’en proposer une refusée quand le prix saisi est plus bas', () => {
    expect(refus(prevoir('logementPlusGrand', { prix: 200000 }))).toEqual([['logementPlusGrand.surface', 'À renseigner']]);
  });

  it('laisse décrire plus grand que le plus grand logement à acquérir', () => {
    const s = ecrire(SAISIE_ESSENTIELLE, 'logementAAcquerir.surface', 400);
    expect(refus(prevoir('logementPlusGrand', { surface: 500 }, s))).toEqual([]);
    expect(refus(prevoir('logementPlusGrand', { surface: 501 }, s))).toEqual([['logementPlusGrand.surface', 'Entre 9\u202fm² et 500\u202fm²']]);
  });

  it('accepte un logement plus cher de même surface, dont la surface est alors proposée', () => {
    expect(refus(prevoir('logementPlusGrand', { surface: 60, prix: 350000 }))).toEqual([]);
    const s = prevoir('logementPlusGrand', { prix: 350000 });
    expect(proposee(s, 'logementPlusGrand.surface')).toBe(60);
    expect(refus(s)).toEqual([]);
    expect(retablir(s, champsLogementPlusGrand, ANNEE)).toBe(s);
  });
});

describe('départ', () => {
  it('demande la ville, puis propose la surface du logement à acquérir', () => {
    expect(refus(prevoir('depart', { surface: 80 }))).toEqual([['depart.ville', 'À renseigner']]);
    const s = prevoir('depart', { ville: 'Nice' });
    expect(proposee(s, 'depart.surface')).toBe(60);
    expect(refus(s)).toEqual([]);
  });

  it('refuse la même ville et la même surface, même à un autre prix', () => {
    const message = 'Changez la ville ou la surface\u202f: elles sont identiques à celles du logement à acquérir';
    expect(refus(prevoir('depart', { ville: 'Moyenne nationale', surface: 60, prix: 350000 }))).toEqual([['depart.surface', message]]);
  });
});
