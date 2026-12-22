import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TAUX_KRACH, type RegimeFiscal } from '../src/moteur/simuler';
import { CHAMPS_MARCHE, portee } from '../src/saisie/champsMarche';
import { lireNombre } from '../src/saisie/controle';
import { champsDe, champsLocatif, champsLogementAAcquerir, champsLogementALaRetraite, valeurEffective } from '../src/saisie/champs';
import { marcheDuProfil } from '../src/saisie/marche';
import { ecrans, ecranSuivant, estAccepte, etatDuParcours, premierIncomplet, questions, repondre, retireDesBiens, saisieDuParcours, type Reponses } from '../src/saisie/parcours';
import { ajouterLocatif, biensLocatifs, estVide, retirerLocatif, SAISIE_VIDE, type Menage, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer, type Simulation } from '../src/saisie/simulation';
import { regimesAppliques } from '../src/saisie/regimes';
import { limitesRetraite, verifier } from '../src/saisie/verifier';
import { VILLES } from '../src/saisie/villes';
import { ecrire, SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const ANNEE = 2027;

const menage = (m: Partial<Menage>, s = SAISIE_ESSENTIELLE): Saisie => ({ ...s, menage: { ...s.menage, ...m } });
const refus = (s: Saisie) => verifier(s, ANNEE).map((e) => [e.id, e.message.replace(/[\u00a0\u202f]/g, ' ')]);
const simulation = (s: Saisie): Simulation => {
  const c = calculer(s, ANNEE);
  if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
  return c.simulation;
};
const proposee = (s: Saisie, id: string) => champsDe(s).find((c) => c.id === id)?.proposition(s);

describe('saisie vide', () => {
  const SANS_REPONSE: readonly string[] = ['logementALaRetraite.demenagement', 'locatifs.prevu'];

  it('ne propose aucune valeur que le parcours demande, sauf de ne pas déménager ni louer', () => {
    for (const c of questions(SAISIE_VIDE)) expect(valeurEffective(SAISIE_VIDE, c), c.id).toBe(SANS_REPONSE.includes(c.id) ? 'non' : null);
  });

  it('signale chaque réponse manquante et ne donne aucun résultat', () => {
    const c = calculer(SAISIE_VIDE, ANNEE);
    if (!('erreurs' in c)) throw new Error('résultat inattendu');
    expect(c.erreurs.every((e) => e.manquant)).toBe(true);
    expect(c.erreurs.map((e) => e.id).sort()).toEqual(questions(SAISIE_VIDE).map((q) => q.id).filter((id) => !SANS_REPONSE.includes(id)).sort());
  });
});

const ouvrir = (conservee: Saisie): Reponses => ({ conservee, demenagementEnAttente: false, bienEnAttente: null });
const lue = (s: Saisie, id: string) => questions(s).find((c) => c.id === id)?.valeur(s);
const taper = (r: Reponses, id: string, v: Valeur) => {
  const s = saisieDuParcours(r);
  return repondre(r, questions(s).find((c) => c.id === id)!.ecrire(s, v), ANNEE);
};

describe('étapes du parcours guidé', () => {
  const plan = (s: Saisie) => ecrans(s).map((e) => [e.etape, ...e.questions.map((c) => c.id)]);

  it('regroupe les questions en étapes, deux par écran au plus', () => {
    expect(plan(SAISIE_ESSENTIELLE)).toEqual([
      ['Vous', 'menage.personnes', 'menage.age'],
      ['Vous', 'menage.revenu1', 'menage.revenu2'],
      ['Vous', 'menage.tranche'],
      ['Budget', 'menage.epargne', 'menage.precaution'],
      ['Budget', 'menage.budget'],
      ['Logement', 'logementAAcquerir.ville', 'logementAAcquerir.surface'],
      ['Logement', 'logementALaRetraite.demenagement'],
      ['Locatif', 'locatifs.prevu'],
      ['Retraite', 'menage.pension'],
    ]);
  });

  it('ajoute deux écrans pour un déménagement prévu et un pour un bien locatif', () => {
    expect(plan(SAISIE_COMPLETE).slice(5)).toEqual([
      ['Logement', 'logementAAcquerir.ville', 'logementAAcquerir.surface'],
      ['Logement', 'logementALaRetraite.demenagement'],
      ['Logement', 'logementALaRetraite.age'],
      ['Logement', 'logementALaRetraite.ville', 'logementALaRetraite.surface'],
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
    expect(plan(menage({ age: 60, depart: 64 })).slice(8)).toEqual([
      ['Retraite', 'menage.pension'],
      ['Retraite', 'menage.depart'],
      ['Retraite', 'menage.enveloppe'],
    ]);
  });

  it.each<[string, Saisie, string]>([
    ['une saisie vide', SAISIE_VIDE, 'menage.personnes'],
    ['une saisie complète', SAISIE_ESSENTIELLE, 'menage.personnes'],
    ['une saisie complète sans réponse sur le déménagement', { ...SAISIE_ESSENTIELLE, logementALaRetraite: SAISIE_VIDE.logementALaRetraite }, 'logementALaRetraite.demenagement'],
    ['une saisie complète sans réponse sur les biens locatifs', { ...SAISIE_ESSENTIELLE, locatifs: null }, 'locatifs.prevu'],
    ['une saisie complète dont le seul bien locatif est retiré', retirerLocatif(ajouterLocatif(SAISIE_ESSENTIELLE), 0), 'locatifs.prevu'],
    ['un second revenu manquant', menage({ revenu2: null }), 'menage.revenu1'],
    ['une surface manquante', { ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_ESSENTIELLE.logementAAcquerir, surface: null } }, 'logementAAcquerir.ville'],
  ])('s’ouvre au bon écran avec %s', (_, s, id) => {
    expect(premierIncomplet(s).questions[0]?.id).toBe(id);
  });

  it('garde sa place quand des écrans apparaissent ou disparaissent', () => {
    const agee = menage({ age: 60, depart: 64 });
    const placement = ecrans(agee).at(-1)!.position;
    expect(etatDuParcours(agee, placement)).toMatchObject({ rang: 11, total: 11 });
    const repondu = menage({ age: 60, depart: 64, enveloppe: 'compte-titres' });
    expect(etatDuParcours(repondu, placement)).toMatchObject({ rang: 10, total: 10, precedent: { etape: 'Retraite' } });
    expect(etatDuParcours(repondu, placement).precedent?.questions.map((c) => c.id)).toEqual(['menage.pension']);
    expect(etatDuParcours(SAISIE_ESSENTIELLE, placement)).toMatchObject({ rang: 9, total: 9, ecran: { etape: 'Retraite' } });
  });

  it('pose toujours la question de l’âge de départ pendant qu’il est tapé', () => {
    for (const depart of [null, 6, 64, 66]) expect(questions(menage({ age: 60, depart })).map((c) => c.id), String(depart)).toContain('menage.depart');
  });

  it('enchaîne sur l’écran que la réponse vient d’ajouter', () => {
    const pension = ecrans(SAISIE_ESSENTIELLE).at(-1)!.position;
    expect(ecranSuivant(SAISIE_ESSENTIELLE, pension)).toBeNull();
    expect(ecranSuivant(menage({ age: 60 }), pension)?.questions.map((c) => c.id)).toEqual(['menage.depart']);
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
    expect(retireDesBiens(videe.conservee, questions(saisieDuParcours(videe)).find((c) => c.id === 'locatifs.prevu')!.ecrire(saisieDuParcours(videe), 'non'))).toBe(true);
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
      return retireDesBiens(r.conservee, questions(s).find((c) => c.id === 'locatifs.prevu')!.ecrire(s, 'non'));
    };
    expect([ouvrir(SAISIE_COMPLETE), cree, oui, ouvrir(SAISIE_ESSENTIELLE)].map(non)).toEqual([true, true, false, false]);
  });
});

describe('cotisation foncière dans le parcours guidé', () => {
  const louer = (surface: number) => ['ville', 'surface'].reduce((r, cle) => taper(r, `locatifs.0.${cle}`, cle === 'ville' ? 'Paris' : surface), taper(ouvrir({ ...SAISIE_ESSENTIELLE, locatifs: null }), 'locatifs.prevu', 'oui'));
  const demandee = (s: Saisie) => questions(s).some((c) => c.id === 'locatifs.0.cfe');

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

describe('déménagement du parcours guidé', () => {
  const SANS_REPONSE: Saisie = { ...SAISIE_ESSENTIELLE, logementALaRetraite: SAISIE_VIDE.logementALaRetraite };
  const prevoir = (s: Saisie) => taper(ouvrir(s), 'logementALaRetraite.demenagement', 'oui');
  const decrire = (r: Reponses, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [cle, v]) => taper(x, `logementALaRetraite.${cle}`, v), r);
  const COMPLET = { age: 50, ville: 'Nice', surface: 80 };

  it('garde les résultats entre « Oui » et la dernière réponse acceptée', () => {
    const resultats = simulation(SANS_REPONSE);
    const oui = prevoir(SANS_REPONSE);
    for (const r of [oui, decrire(oui, { age: 50 }), decrire(oui, { age: 50, ville: 'Nice' }), decrire(oui, { ...COMPLET, surface: 5 }), decrire(oui, { ...COMPLET, age: 60 }), decrire(oui, { ...COMPLET, ville: 'Moyenne nationale', surface: 60 })]) {
      expect(simulation(r.conservee)).toEqual(resultats);
      expect(lue(r.conservee, 'logementALaRetraite.demenagement')).toBeNull();
      expect(champsLogementALaRetraite(r.conservee)).toHaveLength(1);
      expect(lue(saisieDuParcours(r), 'logementALaRetraite.demenagement')).toBe('oui');
    }
  });

  it('l’enregistre avec sa dernière réponse acceptée', () => {
    const { conservee, demenagementEnAttente } = decrire(prevoir(SANS_REPONSE), COMPLET);
    expect(conservee.logementALaRetraite).toEqual({ ...SAISIE_VIDE.logementALaRetraite, demenagement: 'oui', ...COMPLET });
    expect(demenagementEnAttente).toBe(false);
    expect(simulation(conservee).nonProposes.map((n) => n.raison)).not.toContain('sans-demenagement');
  });

  it('retrouve au retour les réponses déjà données', () => {
    const quittee = decrire(prevoir(SANS_REPONSE), { age: 50, ville: 'Nice' }).conservee;
    expect(taper(prevoir(quittee), 'logementALaRetraite.surface', 80).conservee.logementALaRetraite).toMatchObject({ demenagement: 'oui', ...COMPLET });
  });

  it('modifie sur place un déménagement déjà enregistré, et le retire avec « Non »', () => {
    const videe = taper(ouvrir(SAISIE_COMPLETE), 'logementALaRetraite.age', null);
    expect(videe).toEqual(ouvrir(ecrire(SAISIE_COMPLETE, 'logementALaRetraite.age', null)));
    expect(taper(videe, 'logementALaRetraite.demenagement', 'non').conservee.logementALaRetraite.demenagement).toBe('non');
  });

  it('demande l’âge de départ puis le placement avant l’âge au déménagement qu’ils bornent, et ne les demande qu’une fois', () => {
    const plan = (m: Partial<Menage>) => ecrans(menage(m, { ...SAISIE_COMPLETE, locatifs: [] })).slice(6).map((e) => `${e.etape} ${e.questions[0]?.id}`);
    expect(plan({ age: 59, depart: 64 })).toEqual([
      'Logement logementALaRetraite.demenagement',
      'Logement menage.depart',
      'Logement menage.enveloppe',
      'Logement logementALaRetraite.age',
      'Logement logementALaRetraite.ville',
      'Locatif locatifs.prevu',
      'Retraite menage.pension',
    ]);
    expect(plan({ age: 58 })).not.toContain('Logement menage.depart');
  });
});

describe('parcours guidé, de bout en bout', () => {
  type Depart = { readonly age: number; readonly personnes: string; readonly demenagement: string; readonly locatif: string; readonly enveloppe: Valeur; readonly villes: readonly string[] };
  type Ordonner = (essais: readonly (readonly Valeur[])[]) => readonly (readonly Valeur[])[];

  const entiers = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const souhaits = ({ age, personnes, demenagement, locatif, villes }: Depart): Readonly<Record<string, readonly Valeur[]>> => ({
    'menage.personnes': [personnes],
    'menage.age': [age],
    'menage.revenu1': [4000],
    'menage.revenu2': [3000],
    'menage.tranche': ['30'],
    'menage.epargne': [60000],
    'menage.precaution': [10000],
    'menage.budget': [1500],
    'menage.pension': [1800],
    'menage.depart': entiers(55, 70),
    'menage.enveloppe': ['pea', 'assurance-vie', 'compte-titres'],
    'logementAAcquerir.ville': villes,
    'logementAAcquerir.surface': [60, 400],
    'logementALaRetraite.demenagement': demenagement === 'oui' ? ['oui', 'non'] : ['non'],
    'logementALaRetraite.age': entiers(19, 69),
    'logementALaRetraite.ville': villes,
    'logementALaRetraite.surface': [60, 400],
    'locatifs.prevu': [locatif],
    'locatifs.0.ville': villes,
    'locatifs.0.surface': [60, 400],
    'locatifs.0.cfe': [900],
  });

  function parcourir(depart: Depart, ordonner: Ordonner): Saisie {
    const valeurs = souhaits(depart);
    let r = ouvrir({ ...SAISIE_VIDE, menage: { ...SAISIE_VIDE.menage, enveloppe: depart.enveloppe } });
    for (let position: number | undefined = 0; position !== undefined; position = ecranSuivant(saisieDuParcours(r), position)?.position) {
      const ici = position;
      const ids = etatDuParcours(saisieDuParcours(r), ici).ecran.questions.map((c) => c.id);
      const essais = ids.reduce<readonly (readonly Valeur[])[]>((suite, id) => suite.flatMap((debut) => (valeurs[id] ?? []).map((v) => [...debut, v])), [[]]);
      let acceptee: Reponses | null = null;
      for (const essai of ids[0] === 'logementALaRetraite.demenagement' ? essais : ordonner(essais)) {
        const x = essai.reduce((avant, v, i) => taper(avant, ids[i]!, v), r);
        const s = saisieDuParcours(x);
        const { ecran } = etatDuParcours(s, ici);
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
  const PLACEMENTS: readonly Valeur[] = [null, 'pea', 'assurance-vie', 'compte-titres'];

  it('laisse à chaque écran une réponse acceptable et finit sans erreur, à tous les âges', { timeout: 120000 }, () => {
    for (const age of AGES)
      for (const personnes of ['1', '2'])
        for (const demenagement of ['oui', 'non'])
          for (const locatif of ['oui', 'non'])
            for (const enveloppe of PLACEMENTS)
              for (const ordonner of [(essais) => essais, (essais) => essais.toReversed()] satisfies readonly Ordonner[]) {
                const depart = { age, personnes, demenagement, locatif, enveloppe, villes: ['Lyon', 'Paris'] };
                const s = parcourir(depart, ordonner);
                expect(verifier(s, ANNEE), JSON.stringify(depart)).toEqual([]);
                expect(s.logementALaRetraite.demenagement, `à ${age} ans`).toBe(age === 69 ? 'non' : demenagement);
              }
  });

  it('finit sans erreur quelles que soient les réponses acceptées', { timeout: 120000 }, async () => {
    const departs = fc.record({ age: fc.constantFrom(...AGES), personnes: fc.constantFrom('1', '2'), demenagement: fc.constantFrom('oui', 'non'), locatif: fc.constantFrom('oui', 'non'), enveloppe: fc.constantFrom(...PLACEMENTS), villes: fc.uniqueArray(fc.constantFrom(...Object.keys(VILLES)), { minLength: 2, maxLength: 2 }) });
    await fc.assert(
      fc.property(departs, fc.array(fc.nat(), { minLength: 20, maxLength: 20 }), (depart, tirages) => {
        let rang = 0;
        const s = parcourir(depart, (essais) => {
          const debut = tirages[rang++]! % essais.length;
          return [...essais.slice(debut), ...essais.slice(0, debut)];
        });
        expect(verifier(s, ANNEE)).toEqual([]);
        expect(calculer(s, ANNEE)).toHaveProperty('simulation');
      }),
      { numRuns: 300 },
    );
  });
});

describe('ménage', () => {
  it('demande le second revenu à un ménage de deux personnes seulement', () => {
    expect(questions(menage({ personnes: '1' })).map((c) => c.id)).not.toContain('menage.revenu2');
    expect(questions(menage({ personnes: '2' })).map((c) => c.id)).toContain('menage.revenu2');
    expect(refus(menage({ revenu2: null }))).toEqual([['menage.revenu2', 'À renseigner']]);
  });

  it('transmet au moteur la situation saisie', () => {
    const { entree } = simulation(SAISIE_ESSENTIELLE);
    expect(entree.menage).toEqual({ personnes: 2, trancheMarginale: 0.3, budgetMensuel: 2400, epargne: 60000, epargnePrecaution: 15000, revenusMensuels: [3000, 2800] });
    expect(entree.retraite).toEqual({ mode: 'rente', age: 32, ageDepart: 64, duree: 25, pensionMensuelle: 2800 });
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
    ['une retraite trop proche avec un PEA', { age: 60, depart: 64, enveloppe: 'pea' }, 'menage.enveloppe', 'Un PEA demande au moins 5 ans avant la retraite'],
    ['une retraite l’année en cours', { age: 60, depart: 60, enveloppe: 'pea' }, 'menage.depart', 'Au moins 1 an après votre âge actuel'],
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
    const question = questions(s).find((c) => c.valeur(s) === null);
    if (!question) return s;
    const reponse = question.id === 'menage.depart' ? 70 : question.id === 'menage.enveloppe' ? 'compte-titres' : null;
    if (reponse === null) throw new Error(question.id);
    return repondre(question.ecrire(s, reponse));
  };

  it('garde 64 ans et le PEA tant qu’ils sont acceptables', () => {
    expect(questions(menage({ age: 59 })).map((c) => c.id)).toEqual(questions(SAISIE_ESSENTIELLE).map((c) => c.id));
    expect(refus(menage({ age: 59 }))).toEqual([]);
  });

  it('demande l’âge de départ à 60 ans, puis le placement si 64 ans est choisi', () => {
    expect(questions(menage({ age: 60 })).map((c) => c.id)).toContain('menage.depart');
    expect(refus(menage({ age: 60 }))).toEqual([['menage.depart', 'À renseigner']]);
    expect(refus(menage({ age: 60, depart: 65 }))).toEqual([]);
    expect(questions(menage({ age: 60, depart: 64 })).map((c) => c.id)).toContain('menage.enveloppe');
    expect(refus(menage({ age: 60, depart: 64 }))).toEqual([['menage.enveloppe', 'À renseigner']]);
  });

  it('donne un résultat à tout âge une fois le parcours rempli', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 18, max: 69 }), fc.constantFrom<Valeur>(null, 'pea', 'assurance-vie', 'compte-titres'), fc.option(fc.integer({ min: 55, max: 70 })), (age, enveloppe, depart) => {
        const s = menage({ age, enveloppe, depart, duree: null });
        fc.pre(!(enveloppe === 'pea' && (depart ?? 70) < age + 5) && (depart ?? 70) > age);
        expect(refus(repondre(s))).toEqual([]);
      }),
    );
  });

  it('ne refuse jamais une valeur proposée, à aucun âge', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 18, max: 69 }), fc.option(fc.integer({ min: 55, max: 70 })), fc.constantFrom<Valeur>(null, 'pea', 'compte-titres'), fc.option(fc.integer({ min: 9, max: 400 })), fc.boolean(), (age, depart, enveloppe, surface, avecBien) => {
        const base = menage({ age, depart, enveloppe, duree: null }, avecBien ? ajouterLocatif(ajouterLocatif(SAISIE_ESSENTIELLE, { nom: 'Bien locatif 2', ville: 'Paris', surface: 20 }), { ville: 'Reims', surface: 9 }) : SAISIE_ESSENTIELLE);
        const s = { ...base, logementALaRetraite: { ...base.logementALaRetraite, demenagement: surface === null ? 'non' : 'oui', surface } };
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
    expect(simulation(menage({ epargne: 150000 }, s)).resultat.scenarios.find((x) => x.nom === 'Acheter la résidence principale')).toMatchObject({ faisable: true });
  });
});

describe('résidence principale', () => {
  const sansMontants = (ville: string, surface: number): Saisie => ({ ...SAISIE_ESSENTIELLE, logementAAcquerir: { ...SAISIE_VIDE.logementAAcquerir, ville, surface } });

  it('déduit prix, loyer et taxe foncière de la ville type et de la surface', () => {
    const s = sansMontants('Lyon', 50);
    expect(['prix', 'loyer', 'taxe'].map((c) => proposee(s, `logementAAcquerir.${c}`))).toEqual([223000, 760, 660]);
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
    for (const s of [SAISIE_ESSENTIELLE, { ...SAISIE_ESSENTIELLE, logementALaRetraite: SAISIE_VIDE.logementALaRetraite }, ecrire(SAISIE_COMPLETE, 'logementALaRetraite.demenagement', 'non')]) {
      expect(champsLogementALaRetraite(s).map((c) => c.id)).toEqual(['logementALaRetraite.demenagement']);
      expect(simulation(s).nonProposes).toContainEqual({ nom: 'Acheter puis louer la résidence principale', raison: 'sans-demenagement' });
    }
    expect(simulation(SAISIE_COMPLETE).entree.scenarios.every((s) => s.evenements.some((e) => e.annee === ANNEE + 8))).toBe(true);
  });

  it('retrouve le logement à la retraite quand la réponse redevient « Oui »', () => {
    expect(ecrire(ecrire(SAISIE_COMPLETE, 'logementALaRetraite.demenagement', 'non'), 'logementALaRetraite.demenagement', 'oui')).toEqual(SAISIE_COMPLETE);
  });

  const prevu = ecrire(SAISIE_ESSENTIELLE, 'logementALaRetraite.demenagement', 'oui');
  const versLeLogement = (ville: Valeur, surface: Valeur) => ecrire(ecrire(prevu, 'logementALaRetraite.ville', ville), 'logementALaRetraite.surface', surface);
  const IDENTIQUES = [['logementALaRetraite.surface', 'Changez la ville ou la surface\u202f: elles sont identiques à celles du logement à acquérir'.replace('\u202f', ' ')]];

  it('demande la ville et la surface d’un déménagement prévu', () => {
    expect(refus(prevu)).toEqual([
      ['logementALaRetraite.ville', 'À renseigner'],
      ['logementALaRetraite.surface', 'À renseigner'],
    ]);
    expect(refus(versLeLogement('Moyenne nationale', null))).toEqual([['logementALaRetraite.surface', 'À renseigner']]);
    expect(refus(versLeLogement(null, 60))).toEqual([['logementALaRetraite.ville', 'À renseigner']]);
  });

  it('propose la ville ou la surface du logement à acquérir quand l’autre change', () => {
    expect(simulation(versLeLogement(null, 80)).entree.biens?.[1]).toEqual(simulation(versLeLogement('Moyenne nationale', 80)).entree.biens?.[1]);
    expect(simulation(versLeLogement('Nice', null)).entree.biens?.[1]).toEqual(simulation(versLeLogement('Nice', 60)).entree.biens?.[1]);
  });

  it('ne propose pas une ville ou une surface refusée', () => {
    expect(refus(ecrire(versLeLogement('Nice', null), 'logementAAcquerir.surface', 5)).map(([id]) => id)).toEqual(['logementAAcquerir.surface']);
  });

  it('refuse un déménagement vers la même ville et la même surface, quel que soit l’endroit modifié', () => {
    expect(refus(versLeLogement('Moyenne nationale', 60))).toEqual(IDENTIQUES);
    expect(refus(ecrire(versLeLogement('Moyenne nationale', 80), 'logementAAcquerir.surface', 80))).toEqual(IDENTIQUES);
    expect(refus(ecrire(versLeLogement('Moyenne nationale', 60), 'logementALaRetraite.demenagement', 'non'))).toEqual([]);
  });

  it.each([
    [32, 'Après votre âge actuel, 32 ans'],
    [60, 'Au moins 5 ans avant la retraite avec un PEA'],
  ])('refuse un déménagement à %i ans', (age, message) => {
    expect(refus(ecrire(SAISIE_COMPLETE, 'logementALaRetraite.age', age))).toEqual([['logementALaRetraite.age', message]]);
  });

  it('refuse un déménagement avant l’âge actuel sans attendre l’âge de départ', () => {
    const s = ecrire(ecrire(menage({ age: 60 }, SAISIE_COMPLETE), 'logementALaRetraite.age', 19), 'menage.depart', null);
    expect(refus(s)).toContainEqual(['logementALaRetraite.age', 'Après votre âge actuel, 60 ans']);
  });

  const demenageant = (m: Partial<Menage>) => ecrire(ecrire(menage(m), 'logementALaRetraite.demenagement', 'oui'), 'logementALaRetraite.surface', 80);

  it('demande l’âge de départ dès 59 ans quand un déménagement est prévu, et laisse une année pour déménager', () => {
    expect(refus(demenageant({ age: 58 }))).toEqual([]);
    expect(refus(demenageant({ age: 59 }))).toEqual([['menage.depart', 'À renseigner'], ['logementALaRetraite.age', 'À renseigner']]);
    expect(refus(demenageant({ age: 59, depart: 60 }))).toEqual([['menage.depart', 'Au moins 2 ans après votre âge actuel avec un déménagement']]);
    expect(refus(demenageant({ age: 59, depart: 64 }))).toEqual([['menage.enveloppe', 'À renseigner']]);
    expect(refus(demenageant({ age: 59, depart: 64, enveloppe: 'pea' }))).toEqual([['menage.enveloppe', 'Un PEA demande au moins 5 ans entre le déménagement et la retraite']]);
    for (const m of [{ depart: 65 }, { depart: 64, enveloppe: 'compte-titres' }]) expect(refus(demenageant({ age: 59, ...m }))).toEqual([]);
  });

  it('refuse un déménagement qu’aucun âge de départ ne permet', () => {
    expect(refus(demenageant({ age: 68, depart: 70, enveloppe: 'compte-titres' }))).toEqual([]);
    expect(refus(demenageant({ age: 69, depart: 70, enveloppe: 'compte-titres' }))).toEqual([['logementALaRetraite.demenagement', 'À 69 ans, répondez « Non »\u202f: un déménagement doit précéder la retraite, à 70 ans au plus'.replace('\u202f', ' ')]]);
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
    const s = menage({ age: 59, depart: 64, duree: 25 });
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
      { ...SAISIE_VIDE, menage: SAISIE_ESSENTIELLE.menage, logementAAcquerir: { ...SAISIE_VIDE.logementAAcquerir, ville: 'Moyenne nationale', surface: 60 }, logementALaRetraite: { ...SAISIE_VIDE.logementALaRetraite, demenagement: 'oui', surface: 80 } },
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
        if ('simulation' in calculer(s, ANNEE)) calculees++;
      }),
      { numRuns: 300 },
    );
    expect(calculees).toBeGreaterThan(20);
  });

  it('borne l’âge de départ et la durée à des saisies valides', () => {
    const s: Saisie = { ...SAISIE_COMPLETE, marche: { ...SAISIE_COMPLETE.marche, evenementsMarche: [{ type: 'krach', annee: 2080, ...TAUX_KRACH }] } };
    const { depart, duree } = limitesRetraite(s, ANNEE);
    expect(refus(menage({ depart: depart.min }, s))).toEqual([]);
    expect(refus(menage({ depart: depart.min - 1 }, s))).not.toEqual([]);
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
