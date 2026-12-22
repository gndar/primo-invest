import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { creerStockage } from '../src/persistance/stockage';
import { creerLien, lireLien } from '../src/persistance/lien';
import { champsDe } from '../src/saisie/champs';
import { marcheAffiche } from '../src/saisie/champsMarche';
import { lireNombre } from '../src/saisie/controle';
import { changerProfil, marcheDuProfil, profilRespecte, retablirMarche } from '../src/saisie/marche';
import { ajouterLocatif, LOCATIF_VIDE, SAISIE_VIDE, type Projet, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer } from '../src/saisie/simulation';
import { verifier } from '../src/saisie/verifier';
import { avecTaux, SAISIE_COMPLETE, SAISIE_ESSENTIELLE, simulationDe } from './exemples';

const EPARGNE = champsDe(SAISIE_VIDE).find((c) => c.id === 'menage.epargne')!;
const ORIGINE = 'https://exemple.test';

const lienDe = async (s: Saisie) => {
  const l = await creerLien(s, ORIGINE);
  if ('refus' in l) throw new Error(l.refus);
  return l.lien;
};
const fragmentDe = async (s: Saisie) => new URL(await lienDe(s)).hash;

const PROFILS = ['pessimiste', 'prudent', 'favorable'] as const;
const nombre = fc.double({ noNaN: true, noDefaultInfinity: true }).map((v) => v + 0);
const valeur: fc.Arbitrary<Valeur> = fc.oneof(fc.constant(null), nombre, fc.integer({ min: 0, max: 5_000_000 }), fc.string({ unit: 'binary', maxLength: 40 }));
const groupe = <G extends object, V>(modele: G, v: fc.Arbitrary<V>) => fc.record(Object.fromEntries(Object.keys(modele).map((c) => [c, v]))) as unknown as fc.Arbitrary<G>;
const { valeurs } = SAISIE_VIDE.marche;
const avancees = Object.fromEntries(Object.entries(SAISIE_VIDE.marche).filter(([, v]) => typeof v === 'number')) as Omit<Saisie['marche'], 'profil' | 'valeurs' | 'evenementsMarche'>;
const evenementMarche = fc.oneof(fc.record({ type: fc.constant('krach' as const), annee: nombre, rendementPlacements: valeur, haussePrixImmobilier: valeur }), fc.record({ type: fc.constant('stagnation' as const), debut: nombre, duree: nombre }), fc.record({ type: fc.constant('crise-japonaise' as const), debut: nombre }));
const saisies: fc.Arbitrary<Saisie> = fc.record({
  menage: groupe(SAISIE_VIDE.menage, valeur),
  logementAAcquerir: groupe(SAISIE_VIDE.logementAAcquerir, valeur),
  depart: groupe(SAISIE_VIDE.depart, valeur),
  logementPlusGrand: groupe(SAISIE_VIDE.logementPlusGrand, valeur),
  locatifs: fc.option(fc.array(groupe(LOCATIF_VIDE, valeur), { maxLength: 3 })),
  marche: fc.tuple(fc.constantFrom(...PROFILS), groupe(avancees, valeur), groupe(valeurs, valeur), fc.array(evenementMarche, { maxLength: 2 })).map(([profil, a, v, evenementsMarche]) => ({ profil, ...a, valeurs: v, evenementsMarche })),
});

describe('partage par lien', () => {
  it('restitue sans perte toute saisie, même incomplète ou invalide', async () => {
    await fc.assert(
      fc.asyncProperty(saisies, async (s) => {
        expect(await lireLien(await fragmentDe(s))).toEqual({ saisie: s });
      }),
    );
  });

  it('place la saisie dans le fragment seulement', async () => {
    const url = new URL(await lienDe(SAISIE_COMPLETE));
    expect(url.origin + url.pathname + url.search).toBe(`${ORIGINE}/`);
    expect(url.hash).toMatch(/^#simulation=[\w-]+$/);
    expect(url.href.length).toBeLessThan(2000);
  });

  it('restitue tout ce qui se tape dans un champ numérique', async () => {
    const textes = fc.oneof(fc.string(), fc.stringMatching(/^-?\d{1,400}([.,]\d{0,20})?$/), fc.constant('-0'));
    await fc.assert(
      fc.asyncProperty(textes, async (t) => {
        const s = { ...SAISIE_VIDE, menage: { ...SAISIE_VIDE.menage, epargne: lireNombre(t, EPARGNE) } };
        expect(await lireLien(await fragmentDe(s))).toEqual({ saisie: s });
      }),
    );
  });
});

const fragment = (contenu: unknown) => `#simulation=${gzipSync(typeof contenu === 'string' ? contenu : JSON.stringify(contenu)).toString('base64url')}`;
const refusDe = (l: object) => ('refus' in l ? String(l.refus) : null);

type Brut = Record<string, unknown>;
const contenuModifie = (chemin: readonly (string | number)[], modifier: (parent: Brut, cle: string) => void) => {
  const contenu = JSON.parse(JSON.stringify({ version: 7, saisie: { ...SAISIE_COMPLETE, marche: { ...SAISIE_COMPLETE.marche, evenementsMarche: [{ type: 'krach', annee: 2040, rendementPlacements: -0.6, haussePrixImmobilier: null }] } } })) as Brut;
  const parent = chemin.slice(0, -1).reduce((o, c) => o[c] as Brut, contenu);
  modifier(parent, String(chemin.at(-1)));
  return contenu;
};
const poser = (v: unknown) => (parent: Brut, cle: string) => void Object.defineProperty(parent, cle, { value: v, enumerable: true, configurable: true });
const oter = (parent: Brut, cle: string) => void delete parent[cle];

const REFUS: readonly [string, unknown, string][] = [
  ['une version ultérieure', contenuModifie(['version'], poser(8)), 'Version 8 inconnue, cette application lit la version 7'],
  ['une version illisible', contenuModifie(['version'], poser('1')), 'Format inconnu'],
  ['un contenu sans version', contenuModifie(['version'], oter), 'Format inconnu'],
  ['un contenu qui n’est pas un objet', 'null', 'Format inconnu'],
  ['un JSON tronqué', '{"version":1,"saisie":', 'Contenu abîmé'],
  ['une saisie absente', contenuModifie(['saisie'], oter), 'Champ manquant\u202f: saisie'],
  ['un champ manquant', contenuModifie(['saisie', 'menage', 'age'], oter), 'Champ manquant\u202f: saisie.menage.age'],
  ['un champ manquant dans un bien locatif', contenuModifie(['saisie', 'locatifs', 0, 'nom'], oter), 'Champ manquant\u202f: saisie.locatifs.0.nom'],
  ['une hypothèse manquante', contenuModifie(['saisie', 'marche', 'valeurs', 'inflation'], oter), 'Champ manquant\u202f: saisie.marche.valeurs.inflation'],
  ['un champ inconnu', contenuModifie(['saisie', 'menage', 'autre'], poser(1)), 'Champ inconnu dans saisie.menage'],
  ['un champ __proto__', contenuModifie(['saisie', 'menage', '__proto__'], poser({ age: 1 })), 'Champ inconnu dans saisie.menage'],
  ['un champ inconnu à côté de la saisie', contenuModifie(['autre'], poser(1)), 'Champ inconnu dans le contenu'],
  ['un booléen', contenuModifie(['saisie', 'menage', 'age'], poser(true)), 'Valeur inattendue\u202f: saisie.menage.age'],
  ['un objet à la place d’une valeur', contenuModifie(['saisie', 'logementAAcquerir', 'ville'], poser({})), 'Valeur inattendue\u202f: saisie.logementAAcquerir.ville'],
  ['un tableau à la place d’un groupe', contenuModifie(['saisie', 'menage'], poser([])), 'Valeur inattendue\u202f: saisie.menage'],
  ['un groupe à la place des biens', contenuModifie(['saisie', 'locatifs'], poser({})), 'Valeur inattendue\u202f: saisie.locatifs'],
  ['une hypothèse d’un autre type', contenuModifie(['saisie', 'marche', 'vacance'], poser(true)), 'Valeur inattendue\u202f: saisie.marche.vacance'],
  ['un nombre infini', JSON.stringify(contenuModifie([], () => undefined)).replace('60000', '1e999'), 'Valeur inattendue\u202f: saisie.menage.epargne'],
  ['un événement de marché inconnu', contenuModifie(['saisie', 'marche', 'evenementsMarche', 0, 'type'], poser('crise')), 'Valeur inattendue\u202f: saisie.marche.evenementsMarche.0'],
  ['un profil absent', contenuModifie(['saisie', 'marche', 'profil'], oter), 'Champ manquant\u202f: saisie.marche.profil'],
  ['un profil inconnu', contenuModifie(['saisie', 'marche', 'profil'], poser('audacieux')), 'Valeur inattendue\u202f: saisie.marche.profil'],
  ['un profil vide', contenuModifie(['saisie', 'marche', 'profil'], poser(null)), 'Valeur inattendue\u202f: saisie.marche.profil'],
  ['un krach sans ses taux', contenuModifie(['saisie', 'marche', 'evenementsMarche', 0, 'haussePrixImmobilier'], oter), 'Valeur inattendue : saisie.marche.evenementsMarche.0'],
  ['un événement de marché incomplet', contenuModifie(['saisie', 'marche', 'evenementsMarche', 0, 'annee'], oter), 'Valeur inattendue\u202f: saisie.marche.evenementsMarche.0'],
];

describe('refus d’un lien', () => {
  it.each(REFUS)('refuse %s', async (_, contenu, message) => {
    expect(refusDe(await lireLien(fragment(contenu)))).toBe(message);
  });

  it.each([
    ['vide', '#simulation='],
    ['d’une autre clé', '#autre=abc'],
    ['hors de l’alphabet attendu', '#simulation=abc%20def'],
    ['non compressé', `#simulation=${Buffer.from('{"version":1}').toString('base64url')}`],
    ['suivi de texte', `${fragment({ version: 1 })}.`],
  ])('refuse un fragment %s', async (_, f) => {
    expect(refusDe(await lireLien(f))).toBe('Lien incomplet ou abîmé');
  });

  it('refuse un lien tronqué, où qu’il soit coupé', async () => {
    const f = await fragmentDe(SAISIE_COMPLETE);
    for (let n = 0; n < f.length; n++) expect(refusDe(await lireLien(f.slice(0, n))), String(n)).toBe('Lien incomplet ou abîmé');
  });

  it('ne lit jamais une autre saisie quand un caractère du lien change', async () => {
    const f = await fragmentDe(SAISIE_COMPLETE);
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: '#simulation='.length, max: f.length - 1 }), fc.constantFrom(...'ABCXYZabcxyz0189-_'), async (i, c) => {
        const lu = await lireLien(f.slice(0, i) + c + f.slice(i + 1));
        if ('saisie' in lu) expect(lu.saisie).toEqual(SAISIE_COMPLETE);
        else expect(lu.refus).toBe('Lien incomplet ou abîmé');
      }),
      { numRuns: 1000 },
    );
  });

  it('refuse un contenu démesuré', async () => {
    const bombe = fragment(' '.repeat(40_000_000));
    expect(bombe.length).toBeLessThan(65_000);
    expect(refusDe(await lireLien(bombe))).toBe('Contenu trop volumineux');
    expect(refusDe(await lireLien(`#simulation=${'A'.repeat(1_000_000)}`))).toBe('Contenu trop volumineux');
  });

  it('refuse de créer un lien que la lecture refuserait', async () => {
    const nommee = (nom: string) => creerLien(ajouterLocatif(SAISIE_VIDE, { nom }), ORIGINE);
    expect(refusDe(await nommee('é'.repeat(40_000)))).toBe('Contenu trop volumineux');
    const illisible = { ...SAISIE_VIDE, marche: { ...SAISIE_VIDE.marche, vacance: Infinity } };
    expect(refusDe(await creerLien(illisible, ORIGINE))).toBe('Valeur inattendue\u202f: saisie.marche.vacance');
  });
});

const CONVERTIE: Saisie = { ...SAISIE_COMPLETE, logementPlusGrand: SAISIE_VIDE.logementPlusGrand };

const sans = <T extends object, C extends keyof T>(o: T, cle: C) => Object.fromEntries(Object.entries(o).filter(([c]) => c !== cle)) as Omit<T, C>;

const enVersion6 = ({ menage, ...saisie }: Saisie) => ({ ...saisie, menage: sans(menage, 'epargnePrecautionUtilisable') });

const enVersion5 = (s: Saisie, projet: Projet = 'depart'): Brut => {
  const { depart, logementPlusGrand, menage, ...saisie } = enVersion6(s);
  const { departALaRetraite, ...reponses } = menage;
  const { prevu, ...logement } = { ville: null, ...(projet === 'depart' ? depart : logementPlusGrand) };
  return { ...saisie, menage: { ...reponses, depart: departALaRetraite }, logementALaRetraite: { ...logement, demenagement: prevu } };
};

const avantVersion5 = (s: Saisie, projet?: Projet): Brut => {
  const { logementAAcquerir, logementALaRetraite, locatifs, ...saisie } = enVersion5(s, projet);
  return { ...saisie, locatifs: locatifs ?? [], suivante: Object.fromEntries(Object.entries(logementALaRetraite as Brut).filter(([cle]) => cle !== 'demenagement')), residence: logementAAcquerir };
};

const MARCHE_SANS_PROFIL = Object.fromEntries(Object.entries(SAISIE_COMPLETE.marche).filter(([cle]) => cle !== 'profil'));

const enVersion1 = (modifier: (marche: Brut) => void) => {
  const { evenementsMarche, ...marche } = MARCHE_SANS_PROFIL;
  const ancienne: Brut = { ...marche, stressTests: evenementsMarche };
  modifier(ancienne);
  return { version: 1, saisie: { ...avantVersion5(SAISIE_COMPLETE), marche: ancienne } };
};

const enVersion3 = (marche: Brut) => ({ version: 3, saisie: { ...avantVersion5(SAISIE_COMPLETE), marche: { ...MARCHE_SANS_PROFIL, ...marche } } });

describe('format', () => {
  it.each(['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'])('lit un lien figé en %s', async (version) => {
    const lire = (nom: string) => readFileSync(new URL(`fixtures/partage/${nom}`, import.meta.url), 'utf8').trim();
    expect(await lireLien(lire(`${version}.txt`))).toEqual({ saisie: JSON.parse(lire(`${version}.json`)) });
  });

  it.each<[string, (m: Brut) => void, string]>([
    ['sans événements de marché', (m: Brut) => oter(m, 'stressTests'), 'Valeur inattendue\u202f: saisie.marche.evenementsMarche'],
    ['avec le champ de la version 2', (m: Brut) => poser([])(m, 'evenementsMarche'), 'Valeur inattendue\u202f: saisie.marche.evenementsMarche'],
    ['sans valeurs', (m: Brut) => oter(m, 'valeurs'), 'Champ manquant\u202f: saisie.marche.valeurs'],
  ])('refuse un contenu de version 1 %s', async (_, modifier, message) => {
    expect(refusDe(await lireLien(fragment(enVersion1(modifier))))).toBe(message);
  });

  it.each([
    ['1', (evenements: readonly unknown[]) => enVersion1((m) => poser(evenements)(m, 'stressTests'))],
    ['2', (evenements: readonly unknown[]) => ({ version: 2, saisie: { ...avantVersion5(SAISIE_COMPLETE), marche: { ...MARCHE_SANS_PROFIL, evenementsMarche: evenements } } })],
  ])('donne à un krach de version %s les taux −45%% et −10%%, et refuse ceux qui en portent déjà', async (_, contenu) => {
    const lu = await lireLien(fragment(contenu([{ type: 'krach', annee: 2030 }, { type: 'stagnation', debut: 2040, duree: 5 }])));
    expect('saisie' in lu && lu.saisie.marche.evenementsMarche).toEqual([
      { type: 'krach', annee: 2030, rendementPlacements: -0.45, haussePrixImmobilier: -0.1 },
      { type: 'stagnation', debut: 2040, duree: 5 },
    ]);
    const avecTaux = contenu([{ type: 'krach', annee: 2030, rendementPlacements: -0.6, haussePrixImmobilier: -0.2 }]);
    expect(refusDe(await lireLien(fragment(avecTaux)))).toBe('Valeur inattendue : saisie.marche.evenementsMarche.0');
  });

  it('retrouve une saisie conservée en version 1 et la réécrit en version 7', () => {
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_COMPLETE);
    const [courant] = memoire.contenu();
    memoire.setItem(memoire.key(0)!, JSON.stringify(enVersion1(() => undefined)));
    const stockage = ouvrir();
    expect(stockage.lire()).toEqual({ saisie: CONVERTIE });
    expect(stockage.enregistrer(SAISIE_COMPLETE)).toBeNull();
    expect(memoire.contenu()).toEqual([courant]);
  });

  it.each([
    ['pessimiste', { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025 }],
    ['prudent', { rendementPlacements: 0.06, haussePrixImmobilier: 0.02, hausseLoyers: 0.02, inflation: 0.02 }],
    ['favorable', { rendementPlacements: 0.07, haussePrixImmobilier: 0.03, hausseLoyers: 0.025, inflation: 0.015 }],
  ])('retrouve le profil %s à partir des taux d’une ancienne saisie, partagée ou conservée', async (profil, taux) => {
    const contenu = enVersion3({ valeurs: { ...taux, tauxLivret: 0.017 } });
    const lu = await lireLien(fragment(contenu));
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_COMPLETE);
    memoire.setItem(memoire.key(0)!, JSON.stringify(contenu));
    for (const source of [lu, ouvrir().lire()]) expect('saisie' in source && profilRespecte(source.saisie.marche)).toBe(profil);
  });

  it.each([
    ['pessimiste', 'trois taux Pessimiste', { rendementPlacements: 0.09, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025 }],
    ['favorable', 'un taux illisible', { rendementPlacements: 'abc', haussePrixImmobilier: 0.03, hausseLoyers: 0.025, inflation: 0.015 }],
    ['prudent', 'autant de taux Pessimiste que Favorable', { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.025, inflation: 0.015 }],
    ['prudent', 'aucun taux connu', { rendementPlacements: 0.1, haussePrixImmobilier: 0.1, hausseLoyers: 0.1, inflation: null }],
  ])('déduit le profil %s d’une ancienne saisie avec %s, sans changer ses autres valeurs', async (profil, _, taux) => {
    const marche = { valeurs: { ...taux, tauxLivret: 0.03 }, vacance: 0.08, evenementsMarche: [{ type: 'stagnation', debut: 2040, duree: 5 }] };
    const contenu = enVersion3(marche);
    expect(await lireLien(fragment(contenu))).toEqual({ saisie: { ...CONVERTIE, marche: { ...contenu.saisie.marche, profil } } });
  });

  it('refuse un contenu de version 3 qui porte déjà un profil', async () => {
    expect(refusDe(await lireLien(fragment(enVersion3({ profil: 'prudent' }))))).toBe('Valeur inattendue\u202f: saisie.marche.profil');
  });

  it('retrouve le logement à acquérir d’une saisie conservée en version 4', () => {
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_COMPLETE);
    memoire.setItem(memoire.key(0)!, JSON.stringify({ version: 4, saisie: avantVersion5(SAISIE_COMPLETE) }));
    expect(ouvrir().lire()).toEqual({ saisie: CONVERTIE });
  });

  it.each([
    ['sans résidence', (saisie: Brut) => oter(saisie, 'residence')],
    ['avec le champ de la version 5', (saisie: Brut) => poser(SAISIE_COMPLETE.logementAAcquerir)(saisie, 'logementAAcquerir')],
  ])('refuse un contenu de version 4 %s', async (_, modifier) => {
    const saisie = avantVersion5(SAISIE_COMPLETE);
    modifier(saisie);
    expect(refusDe(await lireLien(fragment({ version: 4, saisie })))).toBe('Valeur inattendue\u202f: saisie.logementAAcquerir');
  });

  it.each([
    ['sans logement suivant', (saisie: Brut) => oter(saisie, 'suivante')],
    ['avec le logement à la retraite de la version 5', (saisie: Brut) => poser(SAISIE_COMPLETE.depart)(saisie, 'logementALaRetraite')],
  ])('refuse un contenu de version 4 %s', async (_, modifier) => {
    const saisie = avantVersion5(SAISIE_COMPLETE);
    modifier(saisie);
    expect(refusDe(await lireLien(fragment({ version: 4, saisie })))).toBe('Valeur inattendue\u202f: saisie.depart');
  });

  it.each<[string, Partial<Saisie['logementAAcquerir']>, Projet, Partial<Saisie['depart']>, Valeur]>([
    ['une autre surface', {}, 'logementPlusGrand', { surface: 75 }, 'oui'],
    ['une autre ville', {}, 'depart', { ville: 'Nice' }, 'oui'],
    ['une surface illisible', {}, 'logementPlusGrand', { surface: '7 5x' }, 'oui'],
    ['une surface avant celle du logement à acquérir', { surface: null }, 'logementPlusGrand', { surface: 75 }, 'oui'],
    ['la même surface', {}, 'logementPlusGrand', { surface: 60, prix: 300000 }, null],
    ['ni ville ni surface', {}, 'depart', { age: 40, prix: 300000 }, null],
  ])('déduit le projet d’une version 4 avec %s, sans changer ses valeurs', async (_, logement, projet, valeurs, prevu) => {
    const saisie: Saisie = { ...SAISIE_ESSENTIELLE, locatifs: null, logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, ...logement }, depart: SAISIE_VIDE.depart, logementPlusGrand: SAISIE_VIDE.logementPlusGrand, [projet]: { ...SAISIE_VIDE[projet], ...valeurs, prevu } };
    expect(await lireLien(fragment({ version: 4, saisie: avantVersion5(saisie, projet) }))).toEqual({ saisie });
  });

  const DETAILS = { age: 45, prix: 310000, loyer: 1210, charges: 90, taxe: 1400, copropriete: 1500, entretien: 600, assuranceHabitation: 300 };
  const ancienne = (logementALaRetraite: Brut) => ({ version: 5, saisie: { ...enVersion5(SAISIE_ESSENTIELLE), logementALaRetraite: { ...DETAILS, ...logementALaRetraite } } });
  const projetsDe = async (contenu: unknown) => {
    const lu = await lireLien(fragment(contenu));
    if ('refus' in lu) throw new Error(lu.refus);
    return { depart: lu.saisie.depart, logementPlusGrand: lu.saisie.logementPlusGrand };
  };
  const { depart, logementPlusGrand } = SAISIE_VIDE;

  it.each<[string, Brut, Pick<Saisie, Projet>]>([
    ['une autre ville', { demenagement: 'oui', ville: 'Nice', surface: 75 }, { depart: { ...DETAILS, prevu: 'oui', ville: 'Nice', surface: 75 }, logementPlusGrand }],
    ['une autre ville et la même surface', { demenagement: 'oui', ville: 'Nice', surface: null }, { depart: { ...DETAILS, prevu: 'oui', ville: 'Nice', surface: null }, logementPlusGrand }],
    ['la même ville et une autre surface', { demenagement: 'oui', ville: 'Moyenne nationale', surface: 75 }, { depart, logementPlusGrand: { ...DETAILS, prevu: 'oui', surface: 75 } }],
    ['une autre surface seulement', { demenagement: 'oui', ville: null, surface: 75 }, { depart, logementPlusGrand: { ...DETAILS, prevu: 'oui', surface: 75 } }],
    ['une destination pas encore donnée', { demenagement: 'oui', ville: null, surface: null }, { depart: { ...DETAILS, prevu: 'oui', ville: null, surface: null }, logementPlusGrand }],
    ['« Non » et une autre ville', { demenagement: 'non', ville: 'Nice', surface: 75 }, { depart: { ...DETAILS, prevu: 'non', ville: 'Nice', surface: 75 }, logementPlusGrand: { ...logementPlusGrand, prevu: 'non' } }],
    ['« Non » et une autre surface', { demenagement: 'non', ville: null, surface: 75 }, { depart: { ...depart, prevu: 'non' }, logementPlusGrand: { ...DETAILS, prevu: 'non', surface: 75 } }],
    ['une question sans réponse et une autre ville', { demenagement: null, ville: 'Nice', surface: 75 }, { depart: { ...DETAILS, prevu: null, ville: 'Nice', surface: 75 }, logementPlusGrand }],
  ])('range une version 5 avec %s dans le bon projet, sans changer ses valeurs', async (_, ancien, attendus) => {
    expect(await projetsDe(ancienne(ancien))).toEqual(attendus);
  });

  it('garde les valeurs d’une version 5 vers plus petit et moins cher, et affiche le refus sans retirer les résultats', async () => {
    const lu = await lireLien(fragment(ancienne({ demenagement: 'oui', ville: null, surface: 20, prix: 66000 })));
    if ('refus' in lu) throw new Error(lu.refus);
    expect(lu.saisie.logementPlusGrand).toEqual({ ...DETAILS, prevu: 'oui', surface: 20, prix: 66000 });
    expect(verifier(lu.saisie, 2027).map((e) => e.id)).toEqual(['logementPlusGrand.surface']);
    expect(calculer(lu.saisie, 2027)).toMatchObject({ projetsIncomplets: ['logementPlusGrand'], simulations: [{ groupe: 'Je reste' }] });
  });

  it.each<[string, (saisie: Brut) => void, string]>([
    ['sans logement à la retraite', (s) => oter(s, 'logementALaRetraite'), 'Valeur inattendue\u202f: saisie.depart'],
    ['avec le départ de la version 6', (s) => poser(depart)(s, 'depart'), 'Valeur inattendue\u202f: saisie.depart'],
    ['avec le logement plus grand de la version 6', (s) => poser(logementPlusGrand)(s, 'logementPlusGrand'), 'Valeur inattendue\u202f: saisie.depart'],
    ['sans départ à la retraite', (s) => oter(s.menage as Brut, 'depart'), 'Valeur inattendue\u202f: saisie.menage.departALaRetraite'],
    ['avec déjà le départ à la retraite de la version 6', (s) => poser(64)(s.menage as Brut, 'departALaRetraite'), 'Valeur inattendue\u202f: saisie.menage.departALaRetraite'],
    ['sans réponse sur le déménagement', (s) => oter(s.logementALaRetraite as Brut, 'demenagement'), 'Valeur inattendue\u202f: saisie.depart.prevu'],
    ['avec déjà une réponse sur le projet', (s) => poser('oui')(s.logementALaRetraite as Brut, 'prevu'), 'Valeur inattendue\u202f: saisie.depart.prevu'],
    ['sans ville', (s) => oter(s.logementALaRetraite as Brut, 'ville'), 'Champ manquant\u202f: saisie.depart.ville'],
    ['sans loyer', (s) => oter(s.logementALaRetraite as Brut, 'loyer'), 'Champ manquant\u202f: saisie.depart.loyer'],
    ['avec un champ inconnu', (s) => poser(1)(s.logementALaRetraite as Brut, 'autre'), 'Champ inconnu dans saisie.depart'],
  ])('refuse un contenu de version 5 %s', async (_, modifier, message) => {
    const saisie = JSON.parse(JSON.stringify(enVersion5(SAISIE_COMPLETE))) as Brut;
    modifier(saisie);
    expect(refusDe(await lireLien(fragment({ version: 5, saisie })))).toBe(message);
  });

  it('garde vide une saisie vide de version 4', async () => {
    expect(await lireLien(fragment({ version: 4, saisie: avantVersion5(SAISIE_VIDE) }))).toEqual({ saisie: SAISIE_VIDE });
  });

  it('refuse un contenu de version 4 qui porte déjà une réponse sur le déménagement', async () => {
    const saisie = { ...avantVersion5(SAISIE_COMPLETE), suivante: enVersion5(SAISIE_COMPLETE).logementALaRetraite };
    expect(refusDe(await lireLien(fragment({ version: 4, saisie })))).toBe('Valeur inattendue\u202f: saisie.depart.prevu');
  });

  it('ne prête aucune réponse sur les biens locatifs à une version 4 qui n’en a pas', async () => {
    const contenu = { version: 4, saisie: { ...avantVersion5(SAISIE_COMPLETE), locatifs: [] } };
    expect(await lireLien(fragment(contenu))).toEqual({ saisie: { ...CONVERTIE, locatifs: null } });
  });

  it('refuse un contenu de version 4 sans liste de biens', async () => {
    const saisie = { ...avantVersion5(SAISIE_COMPLETE), locatifs: null };
    expect(refusDe(await lireLien(fragment({ version: 4, saisie })))).toBe('Valeur inattendue\u202f: saisie.locatifs');
  });

  it.each([['pas encore répondu', null], ['« Non »', []]])('distingue %s dans un lien et sur l’appareil', async (_, locatifs) => {
    const s: Saisie = { ...SAISIE_ESSENTIELLE, locatifs };
    const { ouvrir } = appareil();
    ouvrir().enregistrer(s);
    for (const source of [await lireLien(await fragmentDe(s)), ouvrir().lire()]) expect(source).toEqual({ saisie: s });
  });

  it('garde désactivée l’épargne de précaution utilisable d’une version 6, partagée ou conservée, sans changer un résultat', async () => {
    const contenu = { version: 6, saisie: enVersion6(SAISIE_COMPLETE) };
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_VIDE);
    memoire.setItem(memoire.key(0)!, JSON.stringify(contenu));
    for (const lu of [await lireLien(fragment(contenu)), ouvrir().lire()]) {
      if (!('saisie' in lu)) throw new Error('saisie illisible');
      expect(lu.saisie).toEqual(SAISIE_COMPLETE);
      expect(simulationDe(lu.saisie, 2027).entree.menage.epargnePrecautionUtilisable).toBe(false);
    }
  });

  it('refuse un contenu de version 6 qui dit déjà si l’épargne de précaution est utilisable', async () => {
    expect(refusDe(await lireLien(fragment({ version: 6, saisie: SAISIE_COMPLETE })))).toBe('Valeur inattendue\u202f: saisie.menage.epargnePrecautionUtilisable');
  });

  it('refuse un contenu de version 7 qui porte encore une résidence', async () => {
    expect(refusDe(await lireLien(fragment({ version: 7, saisie: { ...SAISIE_COMPLETE, residence: SAISIE_COMPLETE.logementAAcquerir } })))).toBe('Champ inconnu dans saisie');
  });

  it.each(['pessimiste', 'favorable'] as const)('revient au profil %s choisi avant le partage ou le rechargement', async (profil) => {
    const marche = { ...avecTaux(avecTaux(changerProfil(SAISIE_COMPLETE.marche, profil), 'inflation', 0.02), 'hausseLoyers', 0.02), vacance: 0.08 };
    const s: Saisie = { ...SAISIE_COMPLETE, marche };
    const { ouvrir } = appareil();
    ouvrir().enregistrer(s);
    for (const source of [await lireLien(await fragmentDe(s)), ouvrir().lire()]) {
      expect('saisie' in source && retablirMarche(marcheAffiche(source.saisie))).toEqual(marcheDuProfil(profil));
    }
  });

  it('ne fait jamais planter le calcul, quelle que soit la saisie reçue', async () => {
    await fc.assert(
      fc.property(saisies, (s) => {
        expect(() => calculer(s, 2027)).not.toThrow();
      }),
    );
  });
});

class StockageFactice implements Storage {
  [cle: string]: unknown;
  readonly #valeurs = new Map<string, string>();
  capacite = Infinity;
  get length() {
    return this.#valeurs.size;
  }
  key = (i: number) => [...this.#valeurs.keys()][i] ?? null;
  getItem = (c: string) => this.#valeurs.get(c) ?? null;
  removeItem = (c: string) => void this.#valeurs.delete(c);
  clear = () => this.#valeurs.clear();
  setItem = (c: string, v: string) => {
    if (v.length > this.capacite) throw new DOMException('plein', 'QuotaExceededError');
    this.#valeurs.set(c, v);
  };
  contenu = () => [...this.#valeurs.values()];
}

const autre: Saisie = { ...SAISIE_COMPLETE, menage: { ...SAISIE_COMPLETE.menage, age: 45 } };
const appareil = () => {
  const memoire = new StockageFactice();
  return { memoire, ouvrir: () => creerStockage(() => memoire) };
};

describe('stockage sur l’appareil', () => {
  it('est vide au premier lancement', () => {
    expect(appareil().ouvrir().lire()).toEqual({ vide: true });
  });

  it('retrouve toute saisie à l’ouverture suivante', async () => {
    await fc.assert(
      fc.property(saisies, (s) => {
        const { ouvrir } = appareil();
        expect(ouvrir().enregistrer(s)).toBeNull();
        expect(ouvrir().lire()).toEqual({ saisie: s });
      }),
    );
  });

  it.each(REFUS)('refuse %s sans l’effacer', (_, contenu, message) => {
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_COMPLETE);
    const texte = typeof contenu === 'string' ? contenu : JSON.stringify(contenu);
    memoire.setItem(memoire.key(0)!, texte);
    const stockage = ouvrir();
    expect(refusDe(stockage.lire())).toBe(message);
    expect(stockage.enregistrer(autre)).toBe('saisie précédente illisible');
    expect(memoire.contenu()).toEqual([texte]);
    expect(stockage.remplacer(autre)).toBeNull();
    expect(ouvrir().lire()).toEqual({ saisie: autre });
  });

  it('efface sur demande une saisie illisible', () => {
    const { memoire, ouvrir } = appareil();
    ouvrir().enregistrer(SAISIE_COMPLETE);
    memoire.setItem(memoire.key(0)!, '{');
    const stockage = ouvrir();
    stockage.lire();
    expect(stockage.effacer()).toBeNull();
    expect(stockage.lire()).toEqual({ vide: true });
    expect(stockage.enregistrer(autre)).toBeNull();
  });

  it('signale un espace plein et garde la saisie précédente', () => {
    const { memoire, ouvrir } = appareil();
    const stockage = ouvrir();
    stockage.enregistrer(SAISIE_COMPLETE);
    memoire.capacite = 10;
    expect(stockage.enregistrer(autre)).toBe('espace de stockage plein');
    expect(stockage.relire()).toBeNull();
    expect(ouvrir().lire()).toEqual({ saisie: SAISIE_COMPLETE });
  });

  it('signale une saisie trop volumineuse pour être relue', () => {
    const { ouvrir } = appareil();
    expect(ouvrir().enregistrer(ajouterLocatif(SAISIE_VIDE, { nom: 'x'.repeat(70_000) }))).toBe('contenu trop volumineux');
    expect(ouvrir().lire()).toEqual({ vide: true });
  });

  it('signale un stockage interdit par le navigateur', () => {
    const stockage = creerStockage(() => {
      throw new DOMException('interdit', 'SecurityError');
    });
    expect(stockage.lire()).toEqual({ indisponible: 'stockage indisponible dans ce navigateur' });
    expect(stockage.enregistrer(SAISIE_COMPLETE)).toBe('stockage indisponible dans ce navigateur');
  });

  it('voit la saisie changée par une autre fenêtre, une seule fois', () => {
    const { ouvrir } = appareil();
    const [ici, ailleurs] = [ouvrir(), ouvrir()];
    ici.enregistrer(SAISIE_COMPLETE);
    expect(ici.relire()).toBeNull();
    ailleurs.lire();
    ailleurs.enregistrer(autre);
    expect(ici.relire()).toEqual({ saisie: autre });
    expect(ici.relire()).toBeNull();
  });
});
