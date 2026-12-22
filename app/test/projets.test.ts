import { describe, expect, it } from 'vitest';
import { champsDe, champsDepart, champsLogementPlusGrand } from '../src/saisie/champs';
import { retablir } from '../src/saisie/propositions';
import { SAISIE_VIDE, type Projet, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer, type Simulation } from '../src/saisie/simulation';
import { limitesRetraite, verifier } from '../src/saisie/verifier';
import { hypothesesNonValides, nonProposes } from '../src/synthese/donnees';
import { ecrire, SAISIE_ESSENTIELLE } from './exemples';

const ANNEE = 2027;

const refus = (s: Saisie) => verifier(s, ANNEE).map((e) => [e.id, e.message.replace(/\u00a0/g, ' ')]);
const simulation = (s: Saisie): Simulation => {
  const c = calculer(s, ANNEE);
  if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
  return c.simulation;
};
const remplir = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [id, v]) => ecrire(x, id, v), s);
const proposee = (s: Saisie, id: string) => champsDe(s).find((c) => c.id === id)?.proposition(s);
const prevoir = (projet: Projet, valeurs: Readonly<Record<string, Valeur>>, s = SAISIE_ESSENTIELLE) =>
  remplir(ecrire(s, `${projet}.prevu`, 'oui'), Object.fromEntries(Object.entries(valeurs).map(([cle, v]) => [`${projet}.${cle}`, v])));

const PARTIR = { ville: 'Nice', surface: 40, age: 45 };
const AGRANDIR = { surface: 90, age: 50 };
const DEUX_PROJETS = prevoir('logementPlusGrand', AGRANDIR, prevoir('depart', PARTIR));

const annees = (s: Saisie) => new Set(simulation(s).entree.scenarios.flatMap((x) => x.evenements.filter((e) => e.type === 'demenager').map((e) => e.annee)));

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
    expect([annees(sansDepart), annees(sansPlusGrand)]).toEqual([new Set([2045]), new Set([2040])]);
    expect(ecrire(sansDepart, 'depart.prevu', 'oui')).toEqual(DEUX_PROJETS);
    expect(champsLogementPlusGrand(sansDepart).length).toBeGreaterThan(1);
    expect(champsDepart(sansDepart)).toHaveLength(1);
  });

  it('calcule le départ quand les deux projets sont prévus', () => {
    expect(simulation(DEUX_PROJETS)).toEqual(simulation(ecrire(DEUX_PROJETS, 'logementPlusGrand.prevu', 'non')));
  });

  it('écarte du calcul le seul projet incomplet ou refusé, et le signale', () => {
    const calcul = (s: Saisie) => {
      const c = calculer(s, ANNEE);
      if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
      return { projetsIncomplets: c.projetsIncomplets, simulation: c.simulation };
    };
    const jeReste = simulation(SAISIE_ESSENTIELLE);
    const departSeul = simulation(prevoir('depart', PARTIR));
    const plusGrandSeul = simulation(prevoir('logementPlusGrand', AGRANDIR));
    expect(calcul(DEUX_PROJETS).projetsIncomplets).toEqual([]);
    expect(calcul(ecrire(DEUX_PROJETS, 'logementPlusGrand.surface', null))).toEqual({ projetsIncomplets: ['logementPlusGrand'], simulation: departSeul });
    expect(calcul(ecrire(DEUX_PROJETS, 'depart.ville', null))).toEqual({ projetsIncomplets: ['depart'], simulation: plusGrandSeul });
    expect(calcul(ecrire(DEUX_PROJETS, 'depart.age', 63))).toEqual({ projetsIncomplets: ['depart'], simulation: plusGrandSeul });
    expect(calcul(remplir(DEUX_PROJETS, { 'depart.ville': null, 'logementPlusGrand.surface': null }))).toEqual({ projetsIncomplets: ['depart', 'logementPlusGrand'], simulation: jeReste });
    expect(calculer(remplir(DEUX_PROJETS, { 'depart.ville': null, 'menage.budget': null }), ANNEE)).toHaveProperty('erreurs');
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
    expect(limitesRetraite(remplir(DEUX_PROJETS, { 'depart.age': 58, 'logementPlusGrand.age': 52 }), ANNEE).depart.min).toBe(63);
    expect(limitesRetraite(remplir(DEUX_PROJETS, { 'depart.age': 40, 'logementPlusGrand.age': 57 }), ANNEE).depart.min).toBe(62);
  });

  it('refuse à 69 ans chacun des projets prévus', () => {
    const s = remplir(DEUX_PROJETS, { 'menage.age': 69, 'menage.depart': 70, 'menage.enveloppe': 'compte-titres' });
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
  const IDENTIQUE = [['logementPlusGrand.surface', 'Changez la surface ou le prix\u202f: ils sont identiques à ceux du logement à acquérir']];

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

  it('refuse une surface et un prix identiques, quel que soit l’endroit modifié', () => {
    expect(refus(prevoir('logementPlusGrand', { surface: 60 }))).toEqual(IDENTIQUE);
    expect(refus(prevoir('logementPlusGrand', { surface: 60, prix: 280000 }))).toEqual(IDENTIQUE);
    expect(refus(ecrire(prevoir('logementPlusGrand', { surface: 80 }), 'logementAAcquerir.surface', 80))).toEqual(IDENTIQUE);
  });

  it('accepte un logement plus cher de même surface, dont la surface est alors proposée', () => {
    expect(refus(prevoir('logementPlusGrand', { surface: 60, prix: 350000 }))).toEqual([]);
    const s = prevoir('logementPlusGrand', { prix: 350000 });
    expect(proposee(s, 'logementPlusGrand.surface')).toBe(60);
    expect(refus(s)).toEqual([]);
    expect(retablir(s, champsLogementPlusGrand, ANNEE)).toBe(s);
  });

  it('nomme le bien racheté et renvoie à son prix', () => {
    const s = prevoir('logementPlusGrand', { ...AGRANDIR, prix: 5000000 });
    expect(simulation(s).entree.biens?.map((b) => b.nom)).toEqual(['Résidence principale', 'Logement plus grand']);
    expect(hypothesesNonValides(simulation(s)).map((h) => h.cible.champ)).toContain('logementPlusGrand.prix');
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

  it('nomme le bien racheté et mène à la question du départ quand aucun déménagement n’est saisi', () => {
    expect(simulation(prevoir('depart', PARTIR)).entree.biens?.map((b) => b.nom)).toEqual(['Résidence principale', 'Logement après le départ']);
    expect(nonProposes(simulation(SAISIE_ESSENTIELLE)).find((n) => n.raison === 'Aucun déménagement saisi')?.cible?.champ).toBe('depart.prevu');
  });
});
