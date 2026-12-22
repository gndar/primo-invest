import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TAUX_KRACH, type RegimeFiscal } from '../src/moteur/simuler';
import { CHAMPS_MARCHE, portee } from '../src/saisie/champsMarche';
import { lireNombre } from '../src/saisie/controle';
import { champsDe, champsLocatif, champsLogementAAcquerir, champsDepart, valeurEffective } from '../src/saisie/champs';
import { marcheDuProfil } from '../src/saisie/marche';
import { accepter, ecrans, ecranSuivant, estAccepte, etatDuParcours, premierIncomplet, questions, repondre, retireDesBiens, saisieDuParcours, type Reponses } from '../src/saisie/parcours';
import { ajouterLocatif, biensLocatifs, estVide, PROJETS, retirerLocatif, SAISIE_VIDE, type Menage, type Projet, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer } from '../src/saisie/simulation';
import { regimesAppliques } from '../src/saisie/regimes';
import { basculer, raisonsChoisies, type Raison } from '../src/saisie/projets';
import { limitesRetraite, verifier } from '../src/saisie/verifier';
import { VILLES } from '../src/saisie/villes';
import { ecrire, LOGEMENT_PLUS_GRAND, SAISIE_COMPLETE, SAISIE_ESSENTIELLE, simulationDe, simulations } from './exemples';

const ANNEE = 2027;

const menage = (m: Partial<Menage>, s = SAISIE_ESSENTIELLE): Saisie => ({ ...s, menage: { ...s.menage, ...m } });
const refus = (s: Saisie) => verifier(s, ANNEE).map((e) => [e.id, e.message.replace(/[\u00a0\u202f]/g, ' ')]);
const simulation = (s: Saisie) => simulationDe(s, ANNEE);
const proposee = (s: Saisie, id: string) => champsDe(s).find((c) => c.id === id)?.proposition(s);

describe('saisie vide', () => {
  const SANS_REPONSE: readonly string[] = ['depart.prevu', 'logementPlusGrand.prevu', 'locatifs.prevu'];

  it('ne propose aucune valeur que le parcours demande, sauf de ne pas déménager ni louer', () => {
    for (const c of questions(SAISIE_VIDE, ANNEE)) expect(valeurEffective(SAISIE_VIDE, c), c.id).toBe(SANS_REPONSE.includes(c.id) ? 'non' : null);
  });

  it('signale chaque réponse manquante et ne donne aucun résultat', () => {
    const c = calculer(SAISIE_VIDE, ANNEE);
    if (!('erreurs' in c)) throw new Error('résultat inattendu');
    expect(c.erreurs.every((e) => e.manquant)).toBe(true);
    expect(c.erreurs.map((e) => e.id).sort()).toEqual(questions(SAISIE_VIDE, ANNEE).map((q) => q.id).filter((id) => !SANS_REPONSE.includes(id)).sort());
  });
});

const ouvrir = (conservee: Saisie): Reponses => ({ conservee, bienEnAttente: null });
const lue = (s: Saisie, id: string) => questions(s, ANNEE).find((c) => c.id === id)?.valeur(s);
const taper = (r: Reponses, id: string, v: Valeur) => {
  const s = saisieDuParcours(r);
  return repondre(r, questions(s, ANNEE).find((c) => c.id === id)!.ecrire(s, v), ANNEE);
};

describe('étapes du parcours guidé', () => {
  const plan = (s: Saisie) => ecrans(s, ANNEE).map((e) => [e.etape, ...e.questions.map((c) => c.id)]);

  it('regroupe les questions en étapes, deux par écran au plus', () => {
    expect(plan(SAISIE_ESSENTIELLE)).toEqual([
      ['Vous', 'menage.personnes', 'menage.age'],
      ['Vous', 'menage.revenu1', 'menage.revenu2'],
      ['Vous', 'menage.tranche'],
      ['Budget', 'menage.epargne', 'menage.precaution'],
      ['Budget', 'menage.budget'],
      ['Logement', 'logementAAcquerir.ville', 'logementAAcquerir.surface'],
      ['Logement', 'depart.prevu', 'logementPlusGrand.prevu'],
      ['Locatif', 'locatifs.prevu'],
      ['Retraite', 'menage.pension'],
    ]);
  });

  it('ajoute deux écrans pour un départ prévu et un pour un bien locatif', () => {
    expect(plan(SAISIE_COMPLETE).slice(5)).toEqual([
      ['Logement', 'logementAAcquerir.ville', 'logementAAcquerir.surface'],
      ['Logement', 'depart.prevu', 'logementPlusGrand.prevu'],
      ['Logement', 'depart.age'],
      ['Logement', 'depart.ville', 'depart.surface'],
      ['Locatif', 'locatifs.prevu'],
      ['Locatif', 'locatifs.0.ville', 'locatifs.0.surface'],
      ['Retraite', 'menage.pension'],
    ]);
  });

  it('ne demande qu’un revenu à une personne seule, sans changer le nombre d’écrans', () => {
    const seul = plan(menage({ personnes: '1' }));
    expect(seul[1]).toEqual(['Vous', 'menage.revenu1']);
    expect(seul).toHaveLength(9);
  });

  it('ajoute à l’étape Retraite l’âge de départ, puis le placement, quand ils sont demandés', () => {
    expect(plan(menage({ age: 60, departALaRetraite: 64 })).slice(8)).toEqual([
      ['Retraite', 'menage.pension'],
      ['Retraite', 'menage.departALaRetraite'],
      ['Retraite', 'menage.enveloppe'],
    ]);
  });

  it.each<[string, Saisie, string]>([
    ['une saisie vide', SAISIE_VIDE, 'menage.personnes'],
    ['une saisie complète', SAISIE_ESSENTIELLE, 'menage.personnes'],
    ['une saisie complète sans réponse sur le départ', { ...SAISIE_ESSENTIELLE, depart: SAISIE_VIDE.depart }, 'depart.prevu'],
    ['une saisie complète sans réponse sur les biens locatifs', { ...SAISIE_ESSENTIELLE, locatifs: null }, 'locatifs.prevu'],
    ['une saisie complète dont le seul bien locatif est retiré', retirerLocatif(ajouterLocatif(SAISIE_ESSENTIELLE), 0), 'locatifs.prevu'],
    ['un second revenu manquant', menage({ revenu2: null }), 'menage.revenu1'],
    ['une surface manquante', { ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, surface: null } }, 'logementAAcquerir.ville'],
  ])('s’ouvre au bon écran avec %s', (_, s, id) => {
    expect(premierIncomplet(s, ANNEE).questions[0]?.id).toBe(id);
  });

  it('garde sa place quand des écrans apparaissent ou disparaissent', () => {
    const agee = menage({ age: 60, departALaRetraite: 64 });
    const placement = ecrans(agee, ANNEE).at(-1)!.position;
    expect(etatDuParcours(agee, placement, ANNEE)).toMatchObject({ rang: 11, total: 11 });
    const repondu = menage({ age: 60, departALaRetraite: 64, enveloppe: 'compte-titres' });
    expect(etatDuParcours(repondu, placement, ANNEE)).toMatchObject({ rang: 10, total: 10, precedent: { etape: 'Retraite' } });
    expect(etatDuParcours(repondu, placement, ANNEE).precedent?.questions.map((c) => c.id)).toEqual(['menage.pension']);
    const deuxProjets = { ...SAISIE_COMPLETE, logementPlusGrand: LOGEMENT_PLUS_GRAND };
    const description = ecrans(deuxProjets, ANNEE).find((e) => e.questions[0]?.id === 'depart.ville')!.position;
    expect(etatDuParcours(ecrire(deuxProjets, 'depart.prevu', 'non'), description, ANNEE).ecran.questions.map((c) => c.id)).toEqual(['logementPlusGrand.age']);
  });

  it('pose toujours la question de l’âge de départ pendant qu’il est tapé', () => {
    for (const departALaRetraite of [null, 6, 64, 66]) expect(questions(menage({ age: 60, departALaRetraite }), ANNEE).map((c) => c.id), String(departALaRetraite)).toContain('menage.departALaRetraite');
  });

  const TROP_PROCHE = ecrire(menage({ age: 54, departALaRetraite: 55, enveloppe: 'assurance-vie' }), 'depart.prevu', 'oui');

  it('redemande une réponse refusée et s’ouvre sur elle, sans prétendre que l’âge légal est trop proche', () => {
    const { questions: posees } = premierIncomplet(TROP_PROCHE, ANNEE);
    expect(posees.map((c) => c.id)).toEqual(['menage.departALaRetraite']);
    expect(posees[0]!.aide.join(' ')).not.toContain('âge légal');
    expect(questions(menage({ age: 60 }), ANNEE).find((c) => c.id === 'menage.departALaRetraite')!.aide.join(' ')).toContain('âge légal');
  });

  it('garde ouverte la question redemandée pendant qu’elle est corrigée, puis ne la pose plus', () => {
    const { position } = premierIncomplet(TROP_PROCHE, ANNEE);
    for (const v of [null, 6, 62]) expect(etatDuParcours(ecrire(TROP_PROCHE, 'menage.departALaRetraite', v), position, ANNEE).ecran.questions.map((c) => c.id), String(v)).toEqual(['menage.departALaRetraite']);
    const corrigee = ecrire(TROP_PROCHE, 'menage.departALaRetraite', 62);
    expect(ecranSuivant(corrigee, position, ANNEE)?.questions.map((c) => c.id)).toEqual(['depart.age']);
    expect(questions(corrigee, ANNEE).map((c) => c.id)).not.toContain('menage.departALaRetraite');
  });

  it('enchaîne sur l’écran que la réponse vient d’ajouter', () => {
    const pension = ecrans(SAISIE_ESSENTIELLE, ANNEE).at(-1)!.position;
    expect(ecranSuivant(SAISIE_ESSENTIELLE, pension, ANNEE)).toBeNull();
    expect(ecranSuivant(menage({ age: 60 }), pension, ANNEE)?.questions.map((c) => c.id)).toEqual(['menage.departALaRetraite']);
  });
});

describe('bien locatif du parcours guidé', () => {
  const SANS_LOCATIF: Saisie = { ...SAISIE_ESSENTIELLE, locatifs: null };
  const oui = taper(ouvrir(SANS_LOCATIF), 'locatifs.prevu', 'oui');
  const cree = taper(taper(oui, 'locatifs.0.ville', 'Lyon'), 'locatifs.0.surface', 30);

  it('distingue « Non » d’une question sans réponse, avec les mêmes résultats', () => {
    const non = taper(ouvrir(SANS_LOCATIF), 'locatifs.prevu', 'non').conservee;
    expect([lue(SANS_LOCATIF, 'locatifs.prevu'), lue(non, 'locatifs.prevu')]).toEqual([null, 'non']);
    expect(simulation(non)).toEqual(simulation(SANS_LOCATIF));
  });

  it('garde les résultats entre « Oui » et une surface acceptée', () => {
    const ville = taper(oui, 'locatifs.0.ville', 'Lyon');
    const surfaceRefusee = taper(ville, 'locatifs.0.surface', 5);
    for (const r of [oui, ville, surfaceRefusee]) expect(r.conservee).toEqual(SANS_LOCATIF);
    expect(lue(saisieDuParcours(oui), 'locatifs.prevu')).toBe('oui');
    expect(lue(saisieDuParcours(surfaceRefusee), 'locatifs.0.surface')).toBe(5);
  });

  it('crée le premier bien avec la ville et la surface', () => {
    expect(cree.conservee).toEqual(ajouterLocatif(SANS_LOCATIF, { ville: 'Lyon', surface: 30 }));
    expect(simulation(cree.conservee).nonProposes.map((n) => n.raison)).not.toContain('sans-bien-locatif');
  });

  it('garde dans la saisie le bien qu’il a créé, même quand sa surface est vidée, et demande l’accord avant de le retirer', () => {
    const videe = taper(cree, 'locatifs.0.surface', null);
    expect(videe.conservee).toEqual(ajouterLocatif(SANS_LOCATIF, { ville: 'Lyon' }));
    expect(retireDesBiens(videe.conservee, questions(saisieDuParcours(videe), ANNEE).find((c) => c.id === 'locatifs.prevu')!.ecrire(saisieDuParcours(videe), 'non'))).toBe(true);
    expect(taper(videe, 'locatifs.0.surface', 40).conservee).toEqual(ajouterLocatif(SANS_LOCATIF, { ville: 'Lyon', surface: 40 }));
  });

  it('oublie le bien commencé quand la réponse redevient « Non »', () => {
    expect(taper(oui, 'locatifs.prevu', 'non')).toEqual(ouvrir({ ...SANS_LOCATIF, locatifs: [] }));
  });

  it('retire « Non » dès que la réponse devient « Oui »', () => {
    expect(taper(ouvrir(SAISIE_ESSENTIELLE), 'locatifs.prevu', 'oui').conservee).toEqual(SANS_LOCATIF);
  });

  it('montre « Oui » et le premier bien d’une saisie qui en a deux, sans toucher à l’autre', () => {
    const deux = ajouterLocatif(SAISIE_COMPLETE, { nom: 'Garage', ville: 'Lyon', surface: 12 });
    expect(['locatifs.prevu', 'locatifs.0.ville', 'locatifs.0.surface'].map((id) => lue(deux, id))).toEqual(['oui', 'Moyenne nationale', 25]);
    expect(taper(ouvrir(deux), 'locatifs.prevu', 'oui').conservee).toEqual(deux);
    expect(taper(ouvrir(deux), 'locatifs.0.surface', null).conservee).toEqual(ecrire(deux, 'locatifs.0.surface', null));
  });

  it('ne garde pas un bien commencé quand une autre fenêtre en a enregistré un', () => {
    const ailleurs: Reponses = { ...oui, conservee: SAISIE_COMPLETE };
    expect(saisieDuParcours(ailleurs)).toBe(SAISIE_COMPLETE);
    expect(taper(ailleurs, 'locatifs.0.surface', null).conservee).toEqual(ecrire(SAISIE_COMPLETE, 'locatifs.0.surface', null));
  });

  it('signale le retrait de biens enregistrés, pas celui d’un bien commencé', () => {
    const non = (r: Reponses) => {
      const s = saisieDuParcours(r);
      return retireDesBiens(r.conservee, questions(s, ANNEE).find((c) => c.id === 'locatifs.prevu')!.ecrire(s, 'non'));
    };
    expect([ouvrir(SAISIE_COMPLETE), cree, oui, ouvrir(SAISIE_ESSENTIELLE)].map(non)).toEqual([true, true, false, false]);
  });
});

describe('cotisation foncière dans le parcours guidé', () => {
  const louer = (surface: number) => ['ville', 'surface'].reduce((r, cle) => taper(r, `locatifs.0.${cle}`, cle === 'ville' ? 'Paris' : surface), taper(ouvrir({ ...SAISIE_ESSENTIELLE, locatifs: null }), 'locatifs.prevu', 'oui'));
  const demandee = (s: Saisie) => questions(s, ANNEE).some((c) => c.id === 'locatifs.0.cfe');

  it('n’est demandée que si aucune valeur n’est proposée, une fois la ville et la surface connues', () => {
    expect([louer(250), louer(300)].map((r) => demandee(saisieDuParcours(r)))).toEqual([false, true]);
    expect(demandee(ajouterLocatif(SAISIE_ESSENTIELLE))).toBe(false);
    expect(demandee(ajouterLocatif(SAISIE_ESSENTIELLE, { ville: 'Paris', surface: 300, regime: 'reel-foncier' }))).toBe(false);
  });

  it('n’enregistre le bien qu’avec elle, et donne alors un résultat', () => {
    const sansReponse = louer(300);
    expect(sansReponse.conservee.locatifs).toBeNull();
    const repondue = taper(sansReponse, 'locatifs.0.cfe', 900);
    expect(repondue.conservee.locatifs).toHaveLength(1);
    expect(refus(repondue.conservee)).toEqual([]);
  });
});

describe('projets du parcours guidé', () => {
  const SANS_REPONSE: Saisie = { ...SAISIE_ESSENTIELLE, depart: SAISIE_VIDE.depart, logementPlusGrand: SAISIE_VIDE.logementPlusGrand };
  const cocher = (s: Saisie, ...raisons: readonly Raison[]) => raisons.reduce(basculer, s);
  const reponses = (s: Saisie) => PROJETS.map((p) => s[p].prevu);
  const ouverture = (s: Saisie) => premierIncomplet(s, ANNEE).questions.map((c) => c.id);
  const plan = (s: Saisie) => ecrans(s, ANNEE).slice(6).map((e) => e.questions.map((c) => c.id).join(' '));
  const PROJETS_PREVUS = 'depart.prevu logementPlusGrand.prevu';

  it.each<[readonly Raison[], readonly Valeur[], readonly Raison[]]>([
    [[], [null, null], []],
    [['non'], ['non', 'non'], ['non']],
    [['depart'], ['oui', 'non'], ['depart']],
    [['logementPlusGrand'], ['non', 'oui'], ['logementPlusGrand']],
    [['depart', 'logementPlusGrand'], ['oui', 'oui'], ['depart', 'logementPlusGrand']],
    [['depart', 'logementPlusGrand', 'non'], ['non', 'non'], ['non']],
    [['non', 'logementPlusGrand'], ['non', 'oui'], ['logementPlusGrand']],
    [['depart', 'logementPlusGrand', 'depart'], ['non', 'oui'], ['logementPlusGrand']],
    [['depart', 'depart'], [null, null], []],
  ])('après avoir touché %j, répond %j et coche %j', (touchees, attendues, cochees) => {
    const s = cocher(SANS_REPONSE, ...touchees);
    expect(reponses(s)).toEqual(attendues);
    expect(raisonsChoisies(s)).toEqual(cochees);
  });

  it('demande la date puis la description de chaque projet, et retire les écrans avec la réponse', () => {
    const depart = ['depart.age', 'depart.ville depart.surface'];
    const plusGrand = ['logementPlusGrand.age', 'logementPlusGrand.surface'];
    const suite = ['locatifs.prevu', 'menage.pension'];
    expect(plan(cocher(SANS_REPONSE, 'depart'))).toEqual([PROJETS_PREVUS, ...depart, ...suite]);
    expect(plan(cocher(SANS_REPONSE, 'logementPlusGrand'))).toEqual([PROJETS_PREVUS, ...plusGrand, ...suite]);
    expect(plan(cocher(SANS_REPONSE, 'depart', 'logementPlusGrand'))).toEqual([PROJETS_PREVUS, ...depart, ...plusGrand, ...suite]);
    expect(plan(cocher(SANS_REPONSE, 'depart', 'logementPlusGrand', 'non'))).toEqual([PROJETS_PREVUS, ...suite]);
  });

  it.each<[Raison, number]>([['depart', 1], ['logementPlusGrand', 1]])('demande l’âge de départ à la retraite puis le placement avant la date qu’ils bornent, une seule fois\u202f: %s', (raison, rang) => {
    const s = cocher(menage({ age: 59, departALaRetraite: 64 }), raison);
    expect(plan(s).slice(rang, rang + 3)).toEqual(['menage.departALaRetraite', 'menage.enveloppe', `${raison}.age`]);
    expect(plan(s).at(-1)).toBe('menage.pension');
    expect(plan(cocher(menage({ age: 58 }), raison))).not.toContain('menage.departALaRetraite');
  });

  it.each(PROJETS)('accepte la date proposée sans rien taper, et l’enregistre\u202f: %s', (projet) => {
    const s = cocher(SANS_REPONSE, projet);
    const { ecran } = etatDuParcours(s, ecrans(s, ANNEE).find((e) => e.questions[0]?.id === `${projet}.age`)!.position, ANNEE);
    expect(s[projet].age).toBeNull();
    expect(estAccepte(s, ecran, verifier(s, ANNEE))).toBe(true);
    expect(accepter(s, ecran)[projet].age).toBe(59);
  });

  it('n’accepte ni une question sans réponse ni un seul « Non » venu de la Saisie, et complète la réponse d’un projet prévu', () => {
    const question = (s: Saisie) => etatDuParcours(s, ecrans(s, ANNEE).find((e) => e.questions[0]?.id === 'depart.prevu')!.position, ANNEE).ecran;
    const acceptee = (s: Saisie) => estAccepte(s, question(s), verifier(s, ANNEE));
    const seul = (projet: Projet, v: Valeur) => ecrire(SANS_REPONSE, `${projet}.prevu`, v);
    expect([SANS_REPONSE, seul('depart', 'non'), seul('logementPlusGrand', 'non')].map(acceptee)).toEqual([false, false, false]);
    expect(raisonsChoisies(seul('depart', 'non'))).toEqual([]);
    const prevu = seul('depart', 'oui');
    expect(ouverture(prevu)).toEqual(['depart.prevu', 'logementPlusGrand.prevu']);
    expect(acceptee(prevu)).toBe(true);
    expect(reponses(accepter(prevu, question(prevu)))).toEqual(['oui', 'non']);
  });

  it('garde les résultats de « Je reste » et chaque réponse, où que le parcours soit quitté', () => {
    const resultats = simulation(SANS_REPONSE);
    const depart = cocher(SANS_REPONSE, 'depart');
    const plusGrand = cocher(SANS_REPONSE, 'logementPlusGrand');
    const ecrireTout = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [id, v]) => ecrire(x, id, v), s);
    for (const s of [
      depart,
      ecrireTout(depart, { 'depart.age': 50 }),
      ecrireTout(depart, { 'depart.age': 60, 'depart.ville': 'Nice' }),
      ecrireTout(depart, { 'depart.age': 50, 'depart.ville': 'Nice', 'depart.surface': 5 }),
      ecrireTout(depart, { 'depart.age': 50, 'depart.ville': 'Moyenne nationale', 'depart.surface': 60 }),
      plusGrand,
      ecrireTout(plusGrand, { 'logementPlusGrand.age': 50 }),
      ecrireTout(plusGrand, { 'logementPlusGrand.age': 50, 'logementPlusGrand.surface': 60 }),
      cocher(SANS_REPONSE, 'depart', 'logementPlusGrand'),
    ]) {
      expect(verifier(s, ANNEE)).not.toEqual([]);
      expect(simulation(s)).toEqual(resultats);
      const { conservee } = repondre(ouvrir(SANS_REPONSE), s, ANNEE);
      expect(conservee).toEqual(s);
    }
    expect(ouverture(depart)).toEqual(['depart.age']);
    expect(ouverture(ecrireTout(depart, { 'depart.age': 50 }))).toEqual(['depart.ville', 'depart.surface']);
  });

  it('retrouve les réponses masquées quand un projet est coché de nouveau', () => {
    expect(cocher(SAISIE_COMPLETE, 'depart', 'depart').depart).toEqual(SAISIE_COMPLETE.depart);
  });
});

describe('parcours guidé, de bout en bout', () => {
  type Depart = { readonly age: number; readonly personnes: string; readonly projets: readonly Projet[]; readonly locatif: string; readonly enveloppe: Valeur; readonly villes: readonly string[]; readonly accepteDates: boolean };
  type Ordonner = (essais: readonly (readonly Valeur[])[]) => readonly (readonly Valeur[])[];

  const entiers = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const souhaits = ({ age, personnes, locatif, villes }: Depart): Readonly<Record<string, readonly Valeur[]>> => ({
    'menage.personnes': [personnes],
    'menage.age': [age],
    'menage.revenu1': [4000],
    'menage.revenu2': [3000],
    'menage.tranche': ['30'],
    'menage.epargne': [60000],
    'menage.precaution': [10000],
    'menage.budget': [1500],
    'menage.pension': [1800],
    'menage.departALaRetraite': entiers(55, 70),
    'menage.enveloppe': ['pea', 'assurance-vie', 'compte-titres'],
    'logementAAcquerir.ville': villes,
    'logementAAcquerir.surface': [60, 400],
    'depart.age': entiers(19, 69),
    'depart.ville': villes,
    'depart.surface': [60, 400],
    'logementPlusGrand.age': entiers(19, 69),
    'logementPlusGrand.surface': [60, 400, 500],
    'locatifs.prevu': [locatif],
    'locatifs.0.ville': villes,
    'locatifs.0.surface': [60, 400],
    'locatifs.0.cfe': [900],
  });

  function parcourir(depart: Depart, ordonner: Ordonner, { reprise, debut }: { readonly reprise: Saisie; readonly debut: number } = { reprise: menage({ enveloppe: depart.enveloppe }, SAISIE_VIDE), debut: 0 }): Saisie {
    const valeurs = souhaits(depart);
    let r = ouvrir(reprise);
    for (let position: number | undefined = debut; position !== undefined; position = ecranSuivant(saisieDuParcours(r), position, ANNEE)?.position) {
      const ici = position;
      const { ecran: ouvert } = etatDuParcours(saisieDuParcours(r), ici, ANNEE);
      const ids = ouvert.questions.map((c) => c.id);
      const conserver = (s: Saisie) => repondre(r, s, ANNEE);
      const poserLesProjets = (raisons: readonly Raison[]) => conserver(raisons.reduce(basculer, saisieDuParcours(r)));
      const accepteProposition = () => {
        const s = saisieDuParcours(r);
        return depart.accepteDates && ids[0]?.endsWith('.age') && ids[0] !== 'menage.age' ? conserver(accepter(s, ouvert)) : null;
      };
      const essais = ids.reduce<readonly (readonly Valeur[])[]>((suite, id) => suite.flatMap((debut) => (valeurs[id] ?? []).map((v) => [...debut, v])), [[]]);
      let acceptee: Reponses | null = null;
      const proposee = accepteProposition();
      const essayer = (essai: readonly Valeur[]) => () => essai.reduce((avant, v, i) => taper(avant, ids[i]!, v), r);
      const projets = [depart.projets, []].map((p) => () => poserLesProjets(p.length > 0 ? p : ['non']));
      for (const tentative of ouvert.projets ? projets : proposee ? [() => proposee] : ordonner(essais).map(essayer)) {
        const x = tentative();
        const s = saisieDuParcours(x);
        const { ecran } = etatDuParcours(s, ici, ANNEE);
        if (ecran.position !== ici || !estAccepte(s, ecran, verifier(s, ANNEE))) continue;
        acceptee = x;
        break;
      }
      if (acceptee === null) throw new Error(`aucune réponse acceptable à ${ids.join(' et ')}, ${JSON.stringify(depart)}`);
      r = acceptee;
    }
    expect(r).toEqual(ouvrir(r.conservee));
    return r.conservee;
  }

  const AGES = entiers(18, 69);
  const AU_PLUS_TOT: Ordonner = (essais) => essais;
  const AU_PLUS_TARD: Ordonner = (essais) => essais.toReversed();
  const CHOIX: readonly (readonly Projet[])[] = [[], ['depart'], ['logementPlusGrand'], ['depart', 'logementPlusGrand']];
  const PLACEMENTS: readonly Valeur[] = [null, 'pea', 'assurance-vie', 'compte-titres'];

  it('laisse à chaque écran une réponse acceptable et finit sans erreur, à tous les âges', { timeout: 120000 }, () => {
    for (const age of AGES)
      for (const personnes of ['1', '2'])
        for (const projets of CHOIX)
          for (const locatif of ['oui', 'non'])
            for (const enveloppe of PLACEMENTS)
              for (const ordonner of [AU_PLUS_TOT, AU_PLUS_TARD]) {
                const depart = { age, personnes, projets, locatif, enveloppe, villes: ['Lyon', 'Paris'], accepteDates: ordonner === AU_PLUS_TOT };
                const s = parcourir(depart, ordonner);
                expect(verifier(s, ANNEE), JSON.stringify(depart)).toEqual([]);
                expect(PROJETS.filter((p) => s[p].prevu === 'oui'), `à ${age} ans`).toEqual(age === 69 ? [] : projets);
                expect(PROJETS.every((p) => s[p].prevu !== null)).toBe(true);
              }
  });

  it('redemande l’âge de départ à la retraite déjà saisi quand un projet le rend trop proche', { timeout: 120000 }, () => {
    const debut = ecrans(SAISIE_ESSENTIELLE, ANNEE).find((e) => e.projets)!.position;
    for (const age of AGES)
      for (const departALaRetraite of entiers(55, 70))
        for (const enveloppe of PLACEMENTS)
          for (const projets of CHOIX.filter((c) => c.length > 0)) {
            if (departALaRetraite < age + (enveloppe === 'pea' ? 5 : 1)) continue;
            const depart = { age, personnes: '2', projets, locatif: 'non', enveloppe, villes: ['Lyon', 'Paris'], accepteDates: true };
            const reprise = menage({ age, enveloppe, departALaRetraite });
            const s = parcourir(depart, AU_PLUS_TOT, { reprise, debut });
            const cas = JSON.stringify({ ...depart, departALaRetraite });
            expect(verifier(s, ANNEE), cas).toEqual([]);
            expect(PROJETS.filter((p) => s[p].prevu === 'oui'), cas).toEqual(age === 69 ? [] : projets);
          }
  });

  it('finit sans erreur quelles que soient les réponses acceptées', { timeout: 120000 }, async () => {
    const departs = fc.record({ age: fc.constantFrom(...AGES), personnes: fc.constantFrom('1', '2'), projets: fc.constantFrom(...CHOIX), accepteDates: fc.boolean(), locatif: fc.constantFrom('oui', 'non'), enveloppe: fc.constantFrom(...PLACEMENTS), villes: fc.uniqueArray(fc.constantFrom(...Object.keys(VILLES)), { minLength: 2, maxLength: 2 }) });
    await fc.assert(
      fc.property(departs, fc.array(fc.nat(), { minLength: 20, maxLength: 20 }), (depart, tirages) => {
        let rang = 0;
        const s = parcourir(depart, (essais) => {
          const debut = tirages[rang++]! % essais.length;
          return [...essais.slice(debut), ...essais.slice(0, debut)];
        });
        expect(verifier(s, ANNEE)).toEqual([]);
        expect(calculer(s, ANNEE)).toHaveProperty('simulations');
      }),
      { numRuns: 300 },
    );
  });
});

describe('ménage', () => {
  it('demande le second revenu à un ménage de deux personnes seulement', () => {
    expect(questions(menage({ personnes: '1' }), ANNEE).map((c) => c.id)).not.toContain('menage.revenu2');
    expect(questions(menage({ personnes: '2' }), ANNEE).map((c) => c.id)).toContain('menage.revenu2');
    expect(refus(menage({ revenu2: null }))).toEqual([['menage.revenu2', 'À renseigner']]);
  });

  it('transmet au moteur la situation saisie', () => {
    const { entree } = simulation(SAISIE_ESSENTIELLE);
    expect(entree.menage).toEqual({ personnes: 2, trancheMarginale: 0.3, budgetMensuel: 2400, epargne: 60000, epargnePrecaution: 15000, epargnePrecautionUtilisable: false, revenusMensuels: [3000, 2800] });
    expect(entree.retraite).toEqual({ mode: 'rente', age: 32, ageDepart: 64, duree: 25, pensionMensuelle: 2800 });
  });

  it('n’utilise l’épargne de précaution comme apport que si le ménage le choisit', () => {
    const utilisable = (s: Saisie) => simulation(s).entree.menage.epargnePrecautionUtilisable;
    expect(proposee(SAISIE_ESSENTIELLE, 'menage.epargnePrecautionUtilisable')).toBe('non');
    expect(utilisable(ecrire(SAISIE_ESSENTIELLE, 'menage.epargnePrecautionUtilisable', 'non'))).toBe(false);
    expect(utilisable(ecrire(SAISIE_ESSENTIELLE, 'menage.epargnePrecautionUtilisable', 'oui'))).toBe(true);
  });

  describe('apport proposé quand l’épargne de précaution est utilisable', () => {
    const utilisable = (m: Partial<Menage>, base: Saisie = SAISIE_ESSENTIELLE) => menage({ ...m, epargnePrecautionUtilisable: 'oui' }, base);
    const achat = (s: Saisie, nom: string) => simulation(s).resultat.scenarios.find((x) => x.nom === nom);

    it('couvre les frais d’achat, pas davantage, quand l’épargne disponible ne suffit pas', () => {
      const s = utilisable({ epargne: 40000, precaution: 38000 });
      const apport = Number(proposee(s, 'logementAAcquerir.apport'));
      const r = achat(s, 'Acheter et y vivre');
      if (!r?.faisable) throw new Error('Acheter et y vivre');
      const { fraisNotaire, fraisGarantie } = r.faits.biens[0]!.achat;
      expect(apport - fraisNotaire - fraisGarantie).toBeGreaterThanOrEqual(0);
      expect(apport - fraisNotaire - fraisGarantie).toBeLessThan(12);
      expect(r.faits.biens[0]!.epargnePrecaution?.montantPreleve).toBeCloseTo(apport - 2000, 2);
    });

    it('ne change rien sans l’option, ni quand l’épargne disponible couvre les frais', () => {
      expect(proposee(menage({ epargne: 40000, precaution: 38000 }), 'logementAAcquerir.apport')).toBe(2000);
      expect(proposee(utilisable({}), 'logementAAcquerir.apport')).toBe(45000);
    });

    it('s’arrête à l’épargne totale quand elle ne couvre pas les frais', () => {
      const s = utilisable({ epargne: 15000, precaution: 14000 });
      expect(proposee(s, 'logementAAcquerir.apport')).toBe(15000);
      expect(achat(s, 'Acheter et y vivre')).toMatchObject({ faisable: false, raison: { code: 'apport-inferieur-aux-frais' } });
    });

    it('suit les frais de garantie saisis et ne modifie jamais un apport saisi', () => {
      const s = utilisable({ epargne: 60000, precaution: 58000 });
      const ecart = Number(proposee(ecrire(s, 'logementAAcquerir.garantie', 9000), 'logementAAcquerir.apport')) - Number(proposee(ecrire(s, 'logementAAcquerir.garantie', 0), 'logementAAcquerir.apport'));
      expect(ecart).toBe(9000);
      expect(simulation(ecrire(s, 'logementAAcquerir.apport', 3000)).entree.scenarios.find((x) => x.nom === 'Acheter et y vivre')?.evenements).toMatchObject([{ apport: 3000 }]);
    });

    it('garde le mobilier hors de l’apport d’un bien loué et couvre ses frais, droits majorés compris', () => {
      const s = utilisable({ epargne: 30000, precaution: 29000 }, ecrire(SAISIE_COMPLETE, 'locatifs.0.apport', null));
      expect(achat(s, 'Locataire + bien locatif')).toMatchObject({ faisable: true });
      expect(proposee(ecrire(utilisable({ epargne: 10000, precaution: 9000 }, s), 'locatifs.0.regime', 'lmnp-reel'), 'locatifs.0.apport')).toBe(5000);
    });

    it.each([
      ['50 000€', 50_000, 6_288],
      ['200 000€', 200_000, 18_118],
      ['900 000€', 900_000, 73_176],
    ])('vaut les frais calculés à la main pour un prix de %s\u202f: notaire, 650€ et 1%% du prix', (_, prix, frais) => {
      const s = ecrire(utilisable({ epargne: 200000, precaution: 200000 }), 'logementAAcquerir.prix', prix);
      expect(proposee(s, 'logementAAcquerir.apport')).toBe(frais);
    });

    it('n’est jamais refusé faute de couvrir les frais quand l’épargne totale le permet', async () => {
      await fc.assert(
        fc.property(fc.integer({ min: 10000, max: 1000000 }), fc.integer({ min: 0, max: 34950 }), (prix, disponible) => {
          const s = ecrire(utilisable({ epargne: disponible + 65000, precaution: 65000, revenu1: 50000, budget: 50000 }), 'logementAAcquerir.prix', prix);
          fc.pre(disponible + 65000 > 0.09 * prix + 3000);
          expect(achat(s, 'Acheter et y vivre')).toMatchObject({ faisable: true });
        }),
        { numRuns: 200 },
      );
    });
  });

  describe('mobilier réservé dans l’apport proposé', () => {
    const louer = (m: Partial<Menage>, regime: Valeur = null, surface = 25) => {
      const s = ajouterLocatif(menage({ ...m }, { ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, prix: null, loyer: null, taxe: null } }), { ville: 'Moyenne nationale', surface });
      return ecrire(s, 'locatifs.0.regime', regime);
    };
    const bien = (s: Saisie) => simulation(s).resultat.scenarios.find((x) => x.nom === 'Locataire + bien locatif')!;

    it.each<[string, Partial<Menage>]>([
      ['avec l’épargne de précaution', { epargne: 14000, precaution: 10000, epargnePrecautionUtilisable: 'oui' }],
      ['sans elle', { epargne: 24000, precaution: 10000 }],
    ])('ne refuse pas en Automatique un bien que la location nue finance, %s', (_, m) => {
      expect(bien(louer(m))).toMatchObject({ faisable: true, faits: { biens: [{ location: { regime: expect.stringContaining('foncier') } }] } });
      expect(bien(louer(m, 'lmnp-reel'))).toMatchObject({ faisable: false, raison: { code: 'apport-inferieur-aux-frais' } });
    });

    it('le garde hors de l’apport tant que le bien reste finançable', () => {
      expect(proposee(louer({}), 'locatifs.0.apport')).toBe(40000);
      expect(proposee(louer({}, 'reel-foncier'), 'locatifs.0.apport')).toBe(45000);
    });

    it('n’écarte jamais en Automatique, faute de financement, un bien finançable en location nue', async () => {
      const compte = { sauves: 0, endettes: 0 };
      await fc.assert(
        fc.property(
          fc.record({ epargne: fc.integer({ min: 5000, max: 60000 }), revenu1: fc.integer({ min: 1500, max: 3000 }), part: fc.double({ min: 0, max: 1, noNaN: true }), surface: fc.integer({ min: 15, max: 60 }), utilisable: fc.constantFrom('oui', 'non') }),
          ({ epargne, revenu1, part, surface, utilisable }) => {
            const m = { epargne, revenu1, revenu2: 0, budget: revenu1, precaution: Math.round(part * Math.min(epargne, 60000)), epargnePrecautionUtilisable: utilisable };
            const nu = bien(louer(m, 'reel-foncier', surface));
            if (!nu.faisable) return;
            const automatique = bien(louer(m, null, surface));
            if (!automatique.faisable) expect(automatique.raison.code).toBe('cout-logement-superieur-au-budget');
            const apport = Number(proposee(louer(m, null, surface), 'locatifs.0.apport'));
            if (apport === proposee(louer(m, 'reel-foncier', surface), 'locatifs.0.apport')) compte.sauves++;
            if (nu.faits.biens[0]!.achat.tauxEndettement > 0.34) compte.endettes++;
          },
        ),
        { numRuns: 600 },
      );
      expect(Math.min(compte.sauves, compte.endettes)).toBeGreaterThan(5);
    });
  });

  it('explique l’épargne de précaution selon la règle choisie, dans la Saisie et dans le parcours', () => {
    const textes = (reponse: Valeur) => {
      const { aide, precision } = questions(menage({ epargnePrecautionUtilisable: reponse }), ANNEE).find((c) => c.id === 'menage.precaution')!;
      return [precision, aide.join(' ')];
    };
    const strict = ['Jamais utilisée comme apport', expect.stringContaining('ni utilisée comme apport')];
    expect(textes(null)).toEqual(strict);
    expect(textes('non')).toEqual(strict);
    const [precision, aide] = textes('oui');
    expect(precision).toBe('Complète un apport insuffisant, puis se reconstitue');
    expect(aide).toContain('avant tout nouveau placement');
    expect(aide).not.toContain('ni utilisée comme apport');
  });

  it('ignore le second revenu d’un ménage redevenu une personne', () => {
    expect(simulation(menage({ personnes: '1' })).entree.menage.revenusMensuels).toEqual([3000]);
  });

  it.each<[string, Partial<Menage>, string, string]>([
    ['un âge non entier', { age: 32.5 }, 'menage.age', 'Nombre entier attendu'],
    ['un âge hors bornes', { age: 12 }, 'menage.age', 'Entre 18 ans et 69 ans'],
    ['un nombre illisible', { epargne: '12abc' }, 'menage.epargne', 'Nombre attendu'],
    ['une tranche inconnue', { tranche: '33' }, 'menage.tranche', 'Choix inconnu'],
    ['une précaution supérieure à l’épargne', { precaution: 60001 }, 'menage.precaution', 'Au plus votre épargne, 60 000€'],
    ['une précaution au-delà des livrets', { epargne: 90000, precaution: 69901 }, 'menage.precaution', 'Au plus 69 900€, plafond du Livret A et du LDDS'],
    ['un budget supérieur aux revenus', { budget: 5801 }, 'menage.budget', 'Au plus vos revenus, 5 800€ par mois'],
    ['une retraite trop proche avec un PEA', { age: 60, departALaRetraite: 64, enveloppe: 'pea' }, 'menage.enveloppe', 'Un PEA demande au moins 5 ans avant la retraite'],
    ['une retraite l’année en cours', { age: 60, departALaRetraite: 60, enveloppe: 'pea' }, 'menage.departALaRetraite', 'Au moins 1 an après votre âge actuel'],
  ])('refuse %s', (_, m, id, message) => {
    expect(refus(menage(m))).toEqual([[id, message]]);
    expect(calculer(menage(m), ANNEE)).toHaveProperty('erreurs');
  });

  it('accepte une retraite proche sans PEA', () => {
    expect(refus(menage({ age: 63, enveloppe: 'compte-titres' }))).toEqual([]);
  });
});

describe('nombres tapés', () => {
  const budget = champsDe(SAISIE_VIDE).find((c) => c.id === 'menage.budget')!;
  const taux = champsDe(SAISIE_VIDE).find((c) => c.id === 'logementAAcquerir.taux')!;
  const refusDuTexte = (id: string, texte: string) => {
    const c = champsDe(SAISIE_COMPLETE).find((x) => x.id === id)!;
    return refus(c.ecrire(SAISIE_COMPLETE, lireNombre(texte, c)));
  };

  it.each([
    ['2.800', 'Écrivez 2800 ou 2,8'],
    ['2,800', 'Écrivez 2800 ou 2,8'],
    ['1.234,56', 'Écrivez 1234,56'],
    ['1,234.56', 'Écrivez 1234,56'],
    ['1.234.567', 'Écrivez 1234567'],
  ])('refuse « %s », ambigu entre milliers et décimales', (texte, message) => {
    expect(refusDuTexte('menage.budget', texte)).toEqual([['menage.budget', message]]);
  });

  it('refuse l’ambiguïté dans chaque champ, marché compris, où les deux lectures sont possibles', () => {
    for (const c of [...champsDe(SAISIE_COMPLETE), ...CHAMPS_MARCHE]) {
      if (c.type !== 'nombre') continue;
      expect(typeof lireNombre('2.800', c), c.id).toBe(c.bornes.max >= 2800 ? 'string' : 'number');
    }
  });

  it.each([
    ['3.4', 3.4],
    ['0,125', 0.125],
    ['3,125', 3.125],
    [',5', 0.5],
  ])('accepte le taux « %s »', (texte, n) => {
    expect(lireNombre(texte, taux)).toBe(n);
  });

  it.each([
    ['2 800', 2800],
    ['2\u202f800,5', 2800.5],
    ['2800.75', 2800.75],
    ['0.125', 0.125],
    ['1234.567', 1234.567],
  ])('accepte le montant « %s »', (texte, n) => {
    expect(lireNombre(texte, budget)).toBe(n);
  });
});

describe('valeurs proposées', () => {
  const repondre = (s: Saisie): Saisie => {
    const question = questions(s, ANNEE).find((c) => c.valeur(s) === null);
    if (!question) return s;
    const reponse = question.id === 'menage.departALaRetraite' ? 70 : question.id === 'menage.enveloppe' ? 'compte-titres' : null;
    if (reponse === null) throw new Error(question.id);
    return repondre(question.ecrire(s, reponse));
  };

  it('garde 64 ans et le PEA tant qu’ils sont acceptables', () => {
    expect(questions(menage({ age: 59 }), ANNEE).map((c) => c.id)).toEqual(questions(SAISIE_ESSENTIELLE, ANNEE).map((c) => c.id));
    expect(refus(menage({ age: 59 }))).toEqual([]);
  });

  it('demande l’âge de départ à 60 ans, puis le placement si 64 ans est choisi', () => {
    expect(questions(menage({ age: 60 }), ANNEE).map((c) => c.id)).toContain('menage.departALaRetraite');
    expect(refus(menage({ age: 60 }))).toEqual([['menage.departALaRetraite', 'À renseigner']]);
    expect(refus(menage({ age: 60, departALaRetraite: 65 }))).toEqual([]);
    expect(questions(menage({ age: 60, departALaRetraite: 64 }), ANNEE).map((c) => c.id)).toContain('menage.enveloppe');
    expect(refus(menage({ age: 60, departALaRetraite: 64 }))).toEqual([['menage.enveloppe', 'À renseigner']]);
  });

  it('donne un résultat à tout âge une fois le parcours rempli', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 18, max: 69 }), fc.constantFrom<Valeur>(null, 'pea', 'assurance-vie', 'compte-titres'), fc.option(fc.integer({ min: 55, max: 70 })), (age, enveloppe, depart) => {
        const s = menage({ age, enveloppe, departALaRetraite: depart, duree: null });
        fc.pre(!(enveloppe === 'pea' && (depart ?? 70) < age + 5) && (depart ?? 70) > age);
        expect(refus(repondre(s))).toEqual([]);
      }),
    );
  });

  it('ne refuse jamais une valeur proposée, à aucun âge', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 18, max: 69 }), fc.option(fc.integer({ min: 55, max: 70 })), fc.constantFrom<Valeur>(null, 'pea', 'compte-titres'), fc.option(fc.integer({ min: 9, max: 400 })), fc.boolean(), (age, depart, enveloppe, surface, avecBien) => {
        const base = menage({ age, departALaRetraite: depart, enveloppe, duree: null }, avecBien ? ajouterLocatif(ajouterLocatif(SAISIE_ESSENTIELLE, { nom: 'Bien locatif 2', ville: 'Paris', surface: 20 }), { ville: 'Reims', surface: 9 }) : SAISIE_ESSENTIELLE);
        const s = { ...base, depart: { ...base.depart, prevu: surface === null ? 'non' : 'oui', ville: 'Nice', surface }, logementPlusGrand: { ...base.logementPlusGrand, prevu: surface === null ? 'non' : 'oui', surface } };
        fc.pre(surface !== 60);
        const proposes = new Set(champsDe(s).filter((c) => c.valeur(s) === null).map((c) => c.id as string));
        expect(verifier(s, ANNEE).filter((e) => !e.manquant && proposes.has(e.id))).toEqual([]);
      }),
      { numRuns: 1000 },
    );
  });

  it.each([
    ['100 000€', 115858, 1650],
    ['200 000€', 16858, 2650],
  ])('propose pour %s empruntés les frais de garantie de docs/research/valeurs-proposees.md B.3', (_, apport, garantie) => {
    const s: Saisie = { ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, prix: 200000, formalites: 0, apport } };
    expect(proposee(s, 'logementAAcquerir.garantie')).toBe(garantie);
    expect(simulation(menage({ epargne: 150000 }, s)).resultat.scenarios.find((x) => x.nom === 'Acheter et y vivre')).toMatchObject({ faisable: true });
  });
});

describe('frais de garantie d’un achat différé', () => {
  const SEUL = SAISIE_ESSENTIELLE;
  const AVEC_DEPART = ecrire(SAISIE_COMPLETE, 'menage.revenu1', 9000);
  const achats = (s: Saisie) =>
    simulations(s, ANNEE).flatMap(({ resultat }) =>
      resultat.scenarios.flatMap((r) => (r.faisable ? r.faits.biens.map(({ bien, achat }) => ({ ...achat, annee: r.faits.chronologie.find((e) => e.type === 'acheter' && e.bien === bien)!.annee })) : [])),
    );

  it('calcule 650€ indexés et 1% de l’emprunt pour un achat différé, quel que soit le montant saisi pour un achat dès maintenant', () => {
    const tous = achats(ecrire(AVEC_DEPART, 'logementAAcquerir.garantie', 12_345));
    expect(new Set(tous.filter((a) => a.annee === ANNEE && a.prix === 280_000).map((a) => a.fraisGarantie))).toEqual(new Set([12_345]));
    const differes = tous.filter((a) => a.annee > ANNEE && a.emprunt > 0);
    expect(new Set(differes.map((a) => a.annee)).size).toBeGreaterThan(1);
    for (const a of differes) expect(a.fraisGarantie).toBeCloseTo(650 * 1.02 ** (a.annee - ANNEE) + 0.01 * a.emprunt, 6);
  });

  it('le dit dans la Saisie même sans projet ni locatif, car « Louer puis acheter » achète plus tard', () => {
    const precision = (s: Saisie, id: string) => champsDe(s).find((c) => c.id === id)?.precision;
    const texte = 'Pour un achat dès maintenant, recalculés pour un achat différé';
    expect(precision(SEUL, 'logementAAcquerir.garantie')).toBe(texte);
    expect(precision(ajouterLocatif(SEUL), 'locatifs.0.garantie')).toBe(texte);
  });
});

describe('résidence principale', () => {
  const sansMontants = (ville: string, surface: number): Saisie => ({ ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_VIDE.logementAAcquerir, ville, surface } });

  it('déduit prix, loyer et taxe foncière de la ville type et de la surface', () => {
    const s = sansMontants('Lyon', 50);
    expect(['prix', 'loyer', 'taxe'].map((c) => proposee(s, `logementAAcquerir.${c}`))).toEqual([223000, 760, 760]);
  });

  it('compte la taxe d’ordures ménagères dans la taxe foncière proposée, que le ménage occupe ou loue le bien', () => {
    const s = ecrire(ajouterLocatif(sansMontants('Marseille', 100), { ville: 'Marseille', surface: 100 }), 'depart.prevu', 'oui');
    const avecDepart = ecrire(ecrire(s, 'depart.ville', 'Paris'), 'depart.surface', 100);
    expect(['logementAAcquerir', 'locatifs.0', 'depart'].map((g) => proposee(avecDepart, `${g}.taxe`))).toEqual([2330, 2330, 2500]);
  });

  it('laisse au bailleur des charges récupérables qui comprennent déjà la taxe d’ordures ménagères', () => {
    const s = ajouterLocatif(SAISIE_ESSENTIELLE, { ville: 'Marseille', surface: 100 });
    expect(proposee(s, 'locatifs.0.recuperables')).toBe(1300);
    expect(proposee(ecrire(s, 'locatifs.0.copropriete', 500), 'locatifs.0.recuperables')).toBe(500);
  });

  it('ne coûte rien au bailleur quand le locataire rembourse la taxe d’ordures ménagères', () => {
    const louer = (taxe: number, recuperables: number) => {
      const bien = { ville: 'Marseille', surface: 25, nom: 'Studio', prix: 80000, loyer: 500, regime: 'reel-foncier', taxe, recuperables };
      const s = ajouterLocatif(SAISIE_ESSENTIELLE, bien);
      const r = simulation({ ...s, marche: { ...s.marche, vacance: 0 } }).resultat.scenarios.find((x) => x.nom === 'Locataire + bien locatif');
      if (!r?.faisable) throw new Error('Locataire + bien locatif');
      return r.trajectoire.map((p) => p.constants.netLiquidable);
    };
    const [avec, sans] = [louer(580, 325), louer(440, 185)];
    avec.forEach((v, i) => expect(v).toBeCloseTo(sans[i]!, 2));
  });

  it('accepte chaque ville type sans autre réponse', () => {
    for (const ville of Object.keys(VILLES)) expect(refus(sansMontants(ville, 45)), ville).toEqual([]);
  });

  it('garde une valeur modifiée et propose de nouveau quand elle est effacée', () => {
    const s = sansMontants('Moyenne nationale', 60);
    const modifiee = ecrire(s, 'logementAAcquerir.prix', 210000);
    const prix = (x: Saisie) => simulation(x).entree.biens?.[0]?.prix;
    expect(prix(modifiee)).toBe(210000);
    expect(prix(ecrire(modifiee, 'logementAAcquerir.prix', null))).toBe(199000);
  });

  it('refuse un apport supérieur au coût de l’achat', () => {
    expect(refus(ecrire(menage({ epargne: 900000 }), 'logementAAcquerir.apport', 800000)).map(([id]) => id)).toEqual(['logementAAcquerir.apport']);
  });

  it('propose un achat sans emprunt quand l’épargne le permet', () => {
    const s = menage({ epargne: 900000 });
    expect(proposee(s, 'logementAAcquerir.garantie')).toBe(0);
    expect(refus(s)).toEqual([]);
  });

  it('ne déménage que si le ménage le prévoit', () => {
    for (const s of [SAISIE_ESSENTIELLE, { ...SAISIE_ESSENTIELLE, depart: SAISIE_VIDE.depart }, ecrire(SAISIE_COMPLETE, 'depart.prevu', 'non')]) {
      expect(champsDepart(s).map((c) => c.id)).toEqual(['depart.prevu']);
      expect(simulations(s, ANNEE).map((x) => x.groupe)).toEqual(['Je reste']);
    }
    expect(simulationDe(SAISIE_COMPLETE, ANNEE, 'Je pars, je reviens à la retraite').entree.scenarios.every((s) => s.evenements.some((e) => e.annee === ANNEE + 8))).toBe(true);
  });

  it('retrouve le logement après le départ quand la réponse redevient « Oui »', () => {
    expect(ecrire(ecrire(SAISIE_COMPLETE, 'depart.prevu', 'non'), 'depart.prevu', 'oui')).toEqual(SAISIE_COMPLETE);
  });

  const prevu = ecrire(SAISIE_ESSENTIELLE, 'depart.prevu', 'oui');
  const versLeLogement = (ville: Valeur, surface: Valeur) => ecrire(ecrire(prevu, 'depart.ville', ville), 'depart.surface', surface);
  const IDENTIQUES = [['depart.surface', 'Changez la ville ou la surface\u202f: elles sont identiques à celles du logement à acquérir'.replace('\u202f', ' ')]];

  it('demande la ville d’un départ prévu, et sa surface si la ville ne change pas', () => {
    expect(refus(prevu)).toEqual([['depart.ville', 'À renseigner']]);
    expect(refus(versLeLogement('Moyenne nationale', null))).toEqual([['depart.surface', 'À renseigner']]);
    expect(refus(versLeLogement(null, 60))).toEqual([['depart.ville', 'À renseigner']]);
  });

  it('propose la surface du logement à acquérir quand la ville change', () => {
    expect(simulation(versLeLogement('Nice', null)).entree.biens?.[1]).toEqual(simulation(versLeLogement('Nice', 60)).entree.biens?.[1]);
  });

  it('ne propose pas une surface refusée', () => {
    expect(refus(ecrire(versLeLogement('Nice', null), 'logementAAcquerir.surface', 5)).map(([id]) => id)).toEqual(['logementAAcquerir.surface']);
  });

  it('refuse un départ vers la même ville et la même surface, quel que soit l’endroit modifié', () => {
    expect(refus(versLeLogement('Moyenne nationale', 60))).toEqual(IDENTIQUES);
    expect(refus(ecrire(versLeLogement('Moyenne nationale', 80), 'logementAAcquerir.surface', 80))).toEqual(IDENTIQUES);
    expect(refus(ecrire(versLeLogement('Moyenne nationale', 60), 'depart.prevu', 'non'))).toEqual([]);
  });

  it.each([
    [32, 'Après votre âge actuel, 32 ans'],
    [60, 'Au moins 5 ans avant la retraite avec un PEA'],
  ])('refuse un déménagement à %i ans', (age, message) => {
    expect(refus(ecrire(SAISIE_COMPLETE, 'depart.age', age))).toEqual([['depart.age', message]]);
  });

  it('refuse un déménagement avant l’âge actuel sans attendre l’âge de départ', () => {
    const s = ecrire(ecrire(menage({ age: 60 }, SAISIE_COMPLETE), 'depart.age', 19), 'menage.departALaRetraite', null);
    expect(refus(s)).toContainEqual(['depart.age', 'Après votre âge actuel, 60 ans']);
  });

  const demenageant = (m: Partial<Menage>) => ecrire(ecrire(menage(m), 'depart.prevu', 'oui'), 'depart.ville', 'Nice');

  it('demande l’âge de départ dès 59 ans quand un déménagement est prévu, et laisse une année pour déménager', () => {
    expect(refus(demenageant({ age: 58 }))).toEqual([]);
    expect(refus(demenageant({ age: 59 }))).toEqual([['menage.departALaRetraite', 'À renseigner'], ['depart.age', 'À renseigner']]);
    expect(refus(demenageant({ age: 59, departALaRetraite: 60 }))).toEqual([['menage.departALaRetraite', 'Au moins 2 ans après votre âge actuel avec un déménagement']]);
    expect(refus(demenageant({ age: 59, departALaRetraite: 64 }))).toEqual([['menage.enveloppe', 'À renseigner']]);
    expect(refus(demenageant({ age: 59, departALaRetraite: 64, enveloppe: 'pea' }))).toEqual([['menage.enveloppe', 'Un PEA demande au moins 5 ans entre le déménagement et la retraite']]);
    for (const m of [{ departALaRetraite: 65 }, { departALaRetraite: 64, enveloppe: 'compte-titres' }]) expect(refus(demenageant({ age: 59, ...m }))).toEqual([]);
  });

  it('refuse un déménagement qu’aucun âge de départ ne permet', () => {
    expect(refus(demenageant({ age: 68, departALaRetraite: 70, enveloppe: 'compte-titres' }))).toEqual([]);
    expect(refus(demenageant({ age: 69, departALaRetraite: 70, enveloppe: 'compte-titres' }))).toEqual([['depart.prevu', 'À 69 ans, répondez « Non »\u202f: un déménagement doit précéder la retraite, à 70 ans au plus'.replace('\u202f', ' ')]]);
  });

  it('écarte les achats différés trop proches de la retraite sans refuser la saisie', () => {
    expect(simulation(menage({ age: 58 })).nonProposes).toContainEqual({ nom: 'Louer puis acheter', raison: 'retraite-trop-proche' });
  });
});

describe('biens locatifs', () => {
  const deux = ajouterLocatif(SAISIE_COMPLETE, { ...biensLocatifs(SAISIE_COMPLETE)[0], nom: 'Deux-pièces' });

  it('compare un scénario par bien nommé', () => {
    expect(simulation(deux).entree.scenarios.map((s) => s.nom)).toEqual(expect.arrayContaining(['Locataire + Studio', 'Locataire + Deux-pièces']));
  });

  it('nomme le bien utilisé par les scénarios qui n’en achètent qu’un quand plusieurs sont saisis', () => {
    const noms = (s: Saisie) => simulation(s).entree.scenarios.map((x) => x.nom);
    expect(noms(deux)).toEqual(expect.arrayContaining(['Investir dans Studio avant d’habiter', 'Résidence principale puis Studio']));
    expect(noms(SAISIE_COMPLETE)).toEqual(expect.arrayContaining(['Investir avant d’habiter', 'Résidence principale puis locatif']));
  });

  it('accepte trois biens au plus', () => {
    const trois = ajouterLocatif(deux, { ...biensLocatifs(SAISIE_COMPLETE)[0], nom: 'Trois-pièces' });
    expect(refus(trois)).toEqual([]);
    expect(() => ajouterLocatif(trois)).toThrow(/3 biens locatifs au plus/);
    expect(refus({ ...trois, locatifs: [...biensLocatifs(trois), { ...biensLocatifs(trois)[0]!, nom: 'Quatrième' }] })).toEqual([['locatifs', '3 biens locatifs au plus']]);
    expect(retirerLocatif(trois, 1).locatifs?.map((l) => l.nom)).toEqual(['Studio', 'Trois-pièces']);
  });

  it.each(['Studio', 'Résidence principale'])('refuse un second bien nommé « %s »', (nom) => {
    expect(refus(ecrire(deux, 'locatifs.1.nom', nom))).toEqual([['locatifs.1.nom', 'Nom déjà utilisé']]);
  });

  it('refuse un bien locatif incomplet', () => {
    expect(refus(ajouterLocatif(SAISIE_ESSENTIELLE)).map(([id]) => id)).toEqual(['locatifs.0.ville', 'locatifs.0.surface']);
  });

  it('garde le mobilier hors de l’apport proposé', () => {
    const s = ecrire(SAISIE_COMPLETE, 'locatifs.0.apport', null);
    expect(proposee(s, 'locatifs.0.apport')).toBe(40000);
    expect(proposee(ecrire(s, 'locatifs.0.regime', 'reel-foncier'), 'locatifs.0.apport')).toBe(45000);
  });

  const louant = (ville: string, loyer: number) => ecrire(ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.ville', ville), 'locatifs.0.loyer', loyer), 'locatifs.0.recuperables', 0);

  it.each([
    ['Lyon', 877, 188],
    ['Lyon', 878, 376],
    ['Lyon', 2859, 376],
    ['Lyon', 2860, 677],
    ['Moyenne nationale', 700, 169],
    ['Paris', 5000, 77],
  ])('propose à %s, pour un loyer de %i€, une cotisation foncière de %i€', (ville, loyer, cfe) => {
    expect(proposee(louant(ville, loyer), 'locatifs.0.cfe')).toBe(cfe);
  });

  it('compte les charges récupérables dans les recettes qui fixent la cotisation foncière', () => {
    const s = ecrire(ecrire(louant('Lyon', 877), 'locatifs.0.copropriete', 100), 'locatifs.0.recuperables', 100);
    expect(proposee(s, 'locatifs.0.cfe')).toBe(376);
  });

  it('demande la cotisation foncière au-delà des recettes couvertes par l’estimation', () => {
    const s = ecrire(menage({ revenu1: 30000 }, louant('Lyon', 9000)), 'locatifs.0.regime', 'lmnp-reel');
    expect(refus(s)).toEqual([['locatifs.0.cfe', 'À renseigner']]);
    expect(refus(ecrire(s, 'locatifs.0.cfe', 900))).toEqual([]);
  });

  it('ne demande que la ville d’un bien sans ville type', () => {
    const s = ecrire(SAISIE_COMPLETE, 'locatifs.0.ville', null);
    expect(proposee(s, 'locatifs.0.cfe')).toBeNull();
    expect(refus(s)).toEqual([['locatifs.0.ville', 'À renseigner']]);
  });

  it('ne demande la cotisation foncière que pour un bien qui peut être meublé', () => {
    const presente = (regime: string | null) => champsDe(ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', regime)).some((c) => c.id === 'locatifs.0.cfe');
    expect([null, 'automatique', 'micro-bic', 'lmnp-reel'].map(presente)).toEqual([true, true, true, true]);
    expect(['micro-foncier', 'reel-foncier'].map(presente)).toEqual([false, false]);
  });

  it('transmet au moteur la cotisation foncière saisie', () => {
    const { entree, resultat } = simulation(ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', 'lmnp-reel'), 'locatifs.0.cfe', 250));
    const scenario = entree.scenarios.find((s) => s.nom === 'Locataire + bien locatif');
    expect(scenario?.evenements.find((e) => e.type === 'mettre-en-location')?.meublee?.cfe).toBe(250);
    const r = resultat.scenarios.find((s) => s.nom === 'Locataire + bien locatif');
    expect(r?.faisable && r.trajectoire[0]?.location?.meublee?.cfe).toBe(0);
    expect(r?.faisable && r.trajectoire[1]?.location?.meublee?.cfe).toBeGreaterThan(250);
  });

  it('refuse des charges récupérables supérieures à la copropriété', () => {
    const s = ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.copropriete', 300), 'locatifs.0.recuperables', 301);
    expect(refus(s)).toEqual([['locatifs.0.recuperables', 'Au plus la copropriété, 300€']]);
  });

  const detenu = (s: Saisie, nom = 'Locataire + bien locatif') => {
    const { entree, resultat } = simulation(s);
    const r = resultat.scenarios.find((x) => x.nom === nom);
    const location = entree.scenarios.find((x) => x.nom === nom)?.evenements.find((e) => e.type === 'mettre-en-location');
    if (!r?.faisable || !location) throw new Error(JSON.stringify(r));
    return { regimes: regimesAppliques(r, location.bien), location };
  };
  const REGIMES: readonly RegimeFiscal[] = ['micro-foncier', 'reel-foncier', 'micro-bic', 'lmnp-reel'];

  it.each(REGIMES)('applique le régime forcé %s', (regime) => {
    const { regimes, location } = detenu(ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', regime));
    expect(regimes[0]).toEqual({ annee: ANNEE, regime });
    expect(location.regime).toBe(regime);
  });

  it('laisse par défaut le moteur comparer nu et meublé, choix vérifié par oracle/cas/regimes/nu-ou-meuble.json', () => {
    const { location } = detenu(SAISIE_COMPLETE);
    expect(location.regime).toBeUndefined();
    expect(location.meublee).toMatchObject({ mobilier: 5000, dureeMobilier: 10, partTerrain: 0.2, tourisme: false });
  });

  it('force un régime par bien', () => {
    const s = ecrire(ecrire(deux, 'locatifs.0.regime', 'micro-foncier'), 'locatifs.1.regime', 'lmnp-reel');
    expect(['Locataire + Studio', 'Locataire + Deux-pièces'].map((nom) => detenu(s, nom).regimes[0]?.regime)).toEqual(['micro-foncier', 'lmnp-reel']);
  });

  const auLoyer = (loyer: number, regime: string) => ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.loyer', loyer), 'locatifs.0.regime', regime);

  it('refuse un micro-foncier forcé dont les loyers dépassent 15 000€ dès la première année', () => {
    expect(refus(auLoyer(1315, 'micro-foncier'))).toEqual([]);
    expect(refus(auLoyer(1316, 'micro-foncier'))).toEqual([['locatifs.0.regime', 'Réservé aux loyers de 15 000€ par an au plus, ici 15 003€']]);
    expect(refus(auLoyer(1316, 'automatique'))).toEqual([]);
  });

  it('refuse un micro-BIC forcé dont les recettes dépassent 83 600€ dès la première année', () => {
    const s = ecrire(menage({ revenu1: 40000 }, auLoyer(7400, 'micro-bic')), 'locatifs.0.cfe', 900);
    expect(refus(s)).toEqual([['locatifs.0.regime', 'Réservé aux recettes de 83 600€ par an au plus, ici 84 674€']]);
  });

  it('dit l’année où l’indexation fait passer du micro-foncier au réel', () => {
    expect(detenu(auLoyer(1300, 'micro-foncier')).regimes).toEqual([
      { annee: 2027, regime: 'micro-foncier' },
      { annee: 2028, regime: 'reel-foncier' },
    ]);
  });

  it('affiche le réel, et non le micro-foncier, quand le régime automatique dépasse le plafond dès la première année', () => {
    const s = auLoyer(1500, 'automatique');
    const nom = 'Résidence principale puis locatif';
    const r = simulation(s).resultat.scenarios.find((x) => x.nom === nom);
    expect(r?.faisable && r.faits.biens.find((b) => b.bien === 'Studio')?.location?.regime).toBe('micro-foncier');
    expect(detenu(s, nom).regimes.map((x) => x.regime)).toEqual(['reel-foncier']);
  });

  it('écarte l’achat différé dont le micro-foncier forcé serait dépassé dès la première année', () => {
    const s = auLoyer(1310, 'micro-foncier');
    expect(simulation(s).nonProposes).toContainEqual({ nom: 'Résidence principale puis locatif', raison: 'plafond-micro-depasse' });
  });

  it('écarte l’achat différé d’un bien forcé en meublé', () => {
    expect(simulation(ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', 'lmnp-reel')).nonProposes).toContainEqual({ nom: 'Résidence principale puis locatif', raison: 'locatif-meuble-differe' });
  });
});

describe('marché', () => {
  const prudent = marcheDuProfil('prudent');

  it('refuse une hypothèse hors bornes et un événement de marché hors de la période', () => {
    const inflation = (v: Valeur) => refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, valeurs: { ...prudent.valeurs, inflation: v } } });
    expect(inflation(0.4)).toEqual([['marche.inflation', 'Entre −5% et 15%']]);
    expect(inflation('abc')).toEqual([['marche.inflation', 'Nombre attendu']]);
    expect(inflation(null)).toEqual([['marche.inflation', 'À renseigner']]);
    expect(refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, evenementsMarche: [{ type: 'krach', annee: 2090, ...TAUX_KRACH }] } })).toEqual([['marche.evenementsMarche', 'Événement de marché hors de la période de 2027 à 2083']]);
    expect(refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, evenementsMarche: [{ type: 'crise-japonaise', debut: 2074 }] } })).toEqual([]);
    expect(refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, evenementsMarche: [{ type: 'crise-japonaise', debut: 2075 }] } })).toEqual([['marche.evenementsMarche', 'Événement de marché hors de la période de 2027 à 2083']]);
  });

  it.each<[string, Valeur, string]>([
    ['vide', null, 'À renseigner'],
    ['illisible', '2x', 'Nombre attendu'],
    ['positif', 0.01, 'Entre −90% et 0%'],
    ['de −100%', -1, 'Entre −90% et 0%'],
  ])('refuse un taux de krach %s et retire les résultats', (_, taux, message) => {
    const evenementsMarche = [{ type: 'krach', annee: 2030, rendementPlacements: taux, haussePrixImmobilier: taux }] as const;
    expect(refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, evenementsMarche } })).toEqual([
      ['marche.evenementsMarche.0.rendementPlacements', message],
      ['marche.evenementsMarche.0.haussePrixImmobilier', message],
    ]);
  });

  it.each([-0.9, 0])('accepte un krach au taux limite de %s', (taux) => {
    const evenementsMarche = [{ type: 'krach', annee: 2030, rendementPlacements: taux, haussePrixImmobilier: taux }] as const;
    expect(refus({ ...SAISIE_ESSENTIELLE, marche: { ...prudent, evenementsMarche } })).toEqual([]);
  });
});

describe('taux saisis sous un événement de marché', () => {
  const PERIODE = { debut: 2027, fin: 2056 };
  const champ = (cle: string) => CHAMPS_MARCHE.find((c) => c.id === `marche.${cle}`)!;
  const stagnation = (duree: number): Saisie => {
    const s = menage({ age: 59, departALaRetraite: 64, duree: 25 });
    return { ...s, marche: { ...s.marche, evenementsMarche: [{ type: 'stagnation', debut: 2027, duree }] } };
  };
  const avecRendement = (s: Saisie, v: Valeur): Saisie => ({ ...s, marche: { ...s.marche, valeurs: { ...s.marche.valeurs, rendementPlacements: v } } });

  it('situe les années où un taux saisi est remplacé', () => {
    const { evenementsMarche } = stagnation(10).marche;
    expect(portee(champ('rendementPlacements'), evenementsMarche, PERIODE)).toEqual({ remplacements: [{ debut: 2027, fin: 2036 }], remplacePartout: false });
    expect(portee(champ('hausseLoyers'), evenementsMarche, PERIODE)).toEqual({ remplacements: [], remplacePartout: false });
    expect(portee(champ('fraisRevente'), evenementsMarche, PERIODE)).toEqual({ remplacements: [], remplacePartout: false });
    expect(portee(champ('tauxLivret'), [{ type: 'crise-japonaise', debut: 2030 }], PERIODE)).toEqual({ remplacements: [{ debut: 2030, fin: 2039 }], remplacePartout: false });
  });

  it('prive d’effet les seuls taux remplacés pendant toute la période simulée', () => {
    const { evenementsMarche } = stagnation(30).marche;
    expect(CHAMPS_MARCHE.filter((c) => portee(c, evenementsMarche, PERIODE).remplacePartout).map((c) => c.id)).toEqual(['marche.rendementPlacements', 'marche.haussePrixImmobilier']);
    expect(portee(champ('rendementPlacements'), evenementsMarche, { ...PERIODE, fin: 2057 }).remplacePartout).toBe(false);
    expect(portee(champ('rendementPlacements'), evenementsMarche, null).remplacePartout).toBe(false);
  });

  it.each([['hors bornes', 0.4], ['vide', null], ['illisible', '2x']] as const)('calcule malgré un taux %s privé d’effet, et le refuse dès qu’il compte', (_, v) => {
    expect(simulation(avecRendement(stagnation(30), v)).resultat).toEqual(simulation(stagnation(30)).resultat);
    expect(refus(avecRendement(stagnation(20), v)).map(([id]) => id)).toEqual(['marche.rendementPlacements']);
  });
});

describe('villes types', () => {
  it('couvre la moyenne nationale et une douzaine de grandes villes', () => {
    expect(Object.keys(VILLES)[0]).toBe('Moyenne nationale');
    expect(Object.keys(VILLES)).toHaveLength(13);
  });
});

describe('modèle de la saisie', () => {
  it('survit à un aller-retour JSON', () => {
    expect(JSON.parse(JSON.stringify(SAISIE_COMPLETE))).toEqual(SAISIE_COMPLETE);
  });

  it('propose une valeur à chaque champ laissé vide', () => {
    const s = ajouterLocatif(
      { ...SAISIE_VIDE, menage: SAISIE_ESSENTIELLE.menage, logementAAcquerir: { ...SAISIE_VIDE.logementAAcquerir, ville: 'Moyenne nationale', surface: 60 }, depart: { ...SAISIE_VIDE.depart, prevu: 'oui', ville: 'Nice' }, logementPlusGrand: { ...SAISIE_VIDE.logementPlusGrand, prevu: 'oui', prix: 300000 } },
      { ville: 'Moyenne nationale', surface: 30 },
    );
    for (const c of champsDe(s)) if (c.valeur(s) === null) expect(c.proposition(s), c.id).not.toBeNull();
    expect(refus(s)).toEqual([]);
  });

  it('ne laisse le moteur refuser aucune saisie vérifiée', { timeout: 120000 }, async () => {
    const nombre = (min: number, max: number, entier: boolean) => (entier ? fc.integer({ min, max }) : fc.integer({ min: Math.ceil(min * 100), max: Math.floor(max * 100) }).map((v) => v / 100));
    const modeles = [SAISIE_ESSENTIELLE, SAISIE_COMPLETE, ajouterLocatif(SAISIE_COMPLETE, { ...biensLocatifs(SAISIE_COMPLETE)[0], nom: 'Deux-pièces', apport: null })];
    const saisies = fc.constantFrom(...modeles).chain((s) =>
      fc.subarray([...champsDe(s)], { maxLength: 6 }).chain((choisis) =>
        fc
          .tuple(...choisis.map((c): fc.Arbitrary<string | number> => (c.type === 'choix' ? fc.constantFrom(...c.options.map((o) => o.value)) : c.type === 'texte' ? fc.constantFrom('Studio', 'T2') : nombre(c.bornes.min, c.bornes.max, c.entier))))
          .map((valeurs) => choisis.reduce((x, c, i) => c.ecrire(x, valeurs[i] ?? null), s)),
      ),
    );
    let calculees = 0;
    await fc.assert(
      fc.property(saisies, (s) => {
        if ('simulations' in calculer(s, ANNEE)) calculees++;
      }),
      { numRuns: 300 },
    );
    expect(calculees).toBeGreaterThan(20);
  });

  it('borne l’âge de départ et la durée à des saisies valides', () => {
    const s: Saisie = { ...SAISIE_COMPLETE, marche: { ...SAISIE_COMPLETE.marche, evenementsMarche: [{ type: 'krach', annee: 2080, ...TAUX_KRACH }] } };
    const { departALaRetraite, duree } = limitesRetraite(s, ANNEE);
    expect(refus(menage({ departALaRetraite: departALaRetraite.min }, s))).toEqual([]);
    expect(refus(menage({ departALaRetraite: departALaRetraite.min - 1 }, s))).not.toEqual([]);
    expect(refus(menage({ duree: duree.min }, s))).toEqual([]);
    expect(refus(menage({ duree: duree.min - 1 }, s))).not.toEqual([]);
  });

  it('identifie chaque champ une seule fois', () => {
    const ids = champsDe(SAISIE_COMPLETE).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(champsLogementAAcquerir(SAISIE_VIDE).map((c) => c.id)).toEqual(champsLogementAAcquerir(SAISIE_ESSENTIELLE).map((c) => c.id));
    expect(champsLocatif(SAISIE_VIDE, 2)[0]?.id).toBe('locatifs.2.nom');
  });
});

describe('saisie vide', () => {
  const pose = (age: Valeur): Saisie => ({ ...SAISIE_VIDE, menage: { ...SAISIE_VIDE.menage, age } });

  it('l’est par son contenu, même relue dans un autre ordre', () => {
    const relue = Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(SAISIE_VIDE)) as Saisie).reverse()) as unknown as Saisie;
    expect([SAISIE_VIDE, pose(null), relue].map(estVide)).toEqual([true, true, true]);
  });

  it.each([
    ['une réponse', pose(41)],
    ['une réponse illisible', pose('abc')],
    ['un bien locatif sans réponse', ajouterLocatif(SAISIE_VIDE)],
    ['un autre profil', { ...SAISIE_VIDE, marche: marcheDuProfil('pessimiste') }],
    ['une hypothèse de marché modifiée', { ...SAISIE_VIDE, marche: { ...SAISIE_VIDE.marche, vacance: 0.08 } }],
  ])('ne l’est plus avec %s', (_, s) => {
    expect(estVide(s)).toBe(false);
  });
});
