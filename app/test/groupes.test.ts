import { describe, expect, it } from 'vitest';
import { occupations, type Occupation } from '../src/moteur/parcours';
import type { Entree, Evenement } from '../src/moteur/simuler';
import type { NomGroupe } from '../src/saisie/groupes';
import { marcheDuProfil } from '../src/saisie/marche';
import type { Saisie } from '../src/saisie/saisie';
import { ecrire, LOGEMENT_PLUS_GRAND as PLUS_GRAND, SAISIE_COMPLETE, SAISIE_DEUX_PRETS, SAISIE_ESSENTIELLE, simulationDe, simulations } from './exemples';
import { chargerCas } from './oracle/harnais';

const ANNEE = 2027;
const RESTE = 'Je reste';
const RETOUR = 'Je pars, je reviens à la retraite';
const DEFINITIF = 'Je pars pour de bon';
const PLUS_VALUE = 'Plus-value';

const SANS_DEPART = ecrire(SAISIE_COMPLETE, 'depart.prevu', 'non');

const groupes = (s: Saisie) => simulations(s, ANNEE).map((x) => x.groupe);

const decrire = (e: Evenement) => [e.type, e.annee, 'bien' in e ? e.bien : e.logement.loyerMensuel];
const suites = (s: Saisie, groupe: NomGroupe) => Object.fromEntries(simulationDe(s, ANNEE, groupe).entree.scenarios.map((x) => [x.nom, x.evenements.map(decrire)]));

describe('groupes proposés', () => {
  it.each<[string, Saisie, readonly NomGroupe[]]>([
    ['sans projet', SANS_DEPART, [RESTE]],
    ['avec un départ', SAISIE_COMPLETE, [RESTE, RETOUR, DEFINITIF]],
    ['avec un logement plus grand seulement', { ...SANS_DEPART, logementPlusGrand: PLUS_GRAND }, [RESTE, PLUS_VALUE]],
    ['avec les deux projets', { ...SAISIE_COMPLETE, logementPlusGrand: PLUS_GRAND }, [RESTE, RETOUR, DEFINITIF, PLUS_VALUE]],
  ])('%s', (_, saisie, attendus) => {
    expect(groupes(saisie)).toEqual(attendus);
  });
});

describe('groupe « Je reste »', () => {
  it('ne déménage, ne revend et ne met en location sa résidence dans aucun scénario, même si un départ est prévu', () => {
    expect(suites(SAISIE_COMPLETE, RESTE)).toEqual({
      'Rester locataire': [],
      'Acheter et y vivre': [['acheter', 2027, 'Résidence principale']],
      'Louer puis acheter': [['acheter', 2030, 'Résidence principale']],
      'Locataire + bien locatif': [['acheter', 2027, 'Studio'], ['mettre-en-location', 2027, 'Studio']],
      'Investir avant d’habiter': [['acheter', 2027, 'Studio'], ['mettre-en-location', 2027, 'Studio'], ['acheter', 2030, 'Résidence principale']],
      'Résidence principale puis locatif': [['acheter', 2027, 'Résidence principale'], ['acheter', 2029, 'Studio'], ['mettre-en-location', 2029, 'Studio']],
    });
  });
});

describe('indépendance des groupes', () => {
  const SANS_PROJET: Saisie = { ...SANS_DEPART, logementPlusGrand: { ...PLUS_GRAND, prevu: 'non' } };
  const DEPARTS = [SAISIE_COMPLETE.depart, { ...SAISIE_COMPLETE.depart, ville: 'Nice', surface: 40, age: 52, prix: 210000, loyer: 800 }];
  const PLUS_GRANDS = [PLUS_GRAND, { ...PLUS_GRAND, surface: 120, age: 55, prix: 600000, loyer: 2100 }];

  const avecMarche = (s: Saisie, revenu1: number, mode: string, enveloppe: string, profil: 'prudent' | 'favorable'): Saisie => ({ ...s, menage: { ...s.menage, revenu1, mode, enveloppe }, marche: marcheDuProfil(profil) });
  const resultats = (s: Saisie, ...noms: readonly NomGroupe[]) =>
    simulations(s, ANNEE)
      .filter((x) => noms.includes(x.groupe))
      .map(({ groupe, resultat, nonProposes }) => ({ groupe, resultat, nonProposes }));

  it.each([
    ['prudent', 'rente', 'pea', 3000],
    ['prudent', 'rente', 'assurance-vie', 4500],
    ['favorable', 'capital-preserve', 'assurance-vie', 3000],
    ['favorable', 'capital-preserve', 'pea', 4500],
  ] as const)('ne fait dépendre un groupe que de son propre projet\u202f: %s, %s, %s, revenu de %i€', (profil, mode, enveloppe, revenu1) => {
    const saisie = (projets: Partial<Pick<Saisie, 'depart' | 'logementPlusGrand'>>) => avecMarche({ ...SANS_PROJET, ...projets }, revenu1, mode, enveloppe, profil);
    const reste = resultats(saisie({}), RESTE);
    expect(reste).toHaveLength(1);
    for (const depart of DEPARTS)
      for (const logementPlusGrand of PLUS_GRANDS) {
        const deux = saisie({ depart, logementPlusGrand });
        expect(resultats(deux, RESTE)).toEqual(reste);
        expect(resultats(saisie({ depart }), RESTE, RETOUR, DEFINITIF)).toEqual(resultats(deux, RESTE, RETOUR, DEFINITIF));
        expect(resultats(saisie({ logementPlusGrand }), RESTE, PLUS_VALUE)).toEqual(resultats(deux, RESTE, PLUS_VALUE));
        expect(simulations(deux, ANNEE)).toHaveLength(4);
      }
  });
});

describe('groupe « Je pars, je reviens à la retraite »', () => {
  const PARTIR = ['demenager', 2035, 1250];
  const REVENIR = ['demenager', 2059, 1100];

  it('loge chaque ménage là-bas pendant le départ, puis dans son logement de départ à la retraite', () => {
    expect(suites(SAISIE_COMPLETE, RETOUR)).toEqual({
      'Rester locataire': [PARTIR, REVENIR],
      'Acheter, louer mon logement, puis y revenir': [
        ['acheter', 2027, 'Résidence principale'],
        PARTIR,
        ['mettre-en-location', 2035, 'Résidence principale'],
        ['demenager', 2059, 'Résidence principale'],
      ],
      'Locataire + bien locatif': [['acheter', 2027, 'Studio'], ['mettre-en-location', 2027, 'Studio'], PARTIR, REVENIR],
    });
  });

  it('calcule tous ses scénarios, avec le même coût du logement à la retraite pour les deux locataires', () => {
    const { resultat, nonProposes } = simulationDe(SAISIE_COMPLETE, ANNEE, RETOUR);
    expect(nonProposes).toEqual([]);
    expect(resultat.scenarios.map((s) => s.faisable)).toEqual([true, true, true]);
    const cout = (nom: string) => {
      const s = resultat.scenarios.find((x) => x.nom === nom);
      return s?.faisable ? s.retraite?.resteAVivre.coutLogement : undefined;
    };
    expect(cout('Locataire + bien locatif')).toBe(cout('Rester locataire'));
    expect(cout('Acheter, louer mon logement, puis y revenir')).toBeLessThan(cout('Rester locataire')!);
  });

  it.each([62, 67, 70])('revient l’année de la retraite, à %i ans', (depart) => {
    const { entree } = simulationDe(ecrire(SAISIE_COMPLETE, 'menage.departALaRetraite', depart), ANNEE, RETOUR);
    for (const s of entree.scenarios) expect(s.evenements.at(-1), s.nom).toMatchObject({ type: 'demenager', annee: ANNEE + depart - 32 });
  });

  it('explique qu’il manque un bien locatif', () => {
    const sansLocatif: Saisie = { ...SAISIE_ESSENTIELLE, depart: SAISIE_COMPLETE.depart };
    expect(simulationDe(sansLocatif, ANNEE, RETOUR).nonProposes).toEqual([{ nom: 'Locataire + bien locatif', raison: 'sans-bien-locatif' }]);
  });
});

const REVENDRE_LA_BAS = 'Acheter, revendre, racheter là-bas';
const GARDER_LA_BAS = 'Acheter, garder et louer mon logement, acheter là-bas';
const LA_BAS = 'Logement après le départ';

const occupes = (s: Saisie, groupe: NomGroupe) => {
  const { entree } = simulationDe(s, ANNEE, groupe);
  const loyer = (o: Occupation) => ('logement' in o ? o.logement : entree.biens?.find((b) => b.nom === o.bien)?.logementEquivalent)?.loyerMensuel;
  return entree.scenarios.map((x) => occupations(x.evenements, entree.logement, ANNEE, entree.hypotheses.length).map(loyer));
};

const annees = (loyer: number, nombre: number) => Array.from({ length: nombre }, () => loyer);

describe('groupe « Je pars pour de bon »', () => {
  it('loge chaque ménage là-bas dès le départ, sans retour', () => {
    expect(suites(SAISIE_COMPLETE, DEFINITIF)).toEqual({
      'Rester locataire': [['demenager', 2035, 1250]],
      [REVENDRE_LA_BAS]: [['acheter', 2027, 'Résidence principale'], ['revendre', 2035, 'Résidence principale'], ['acheter', 2035, LA_BAS]],
      [GARDER_LA_BAS]: [['acheter', 2027, 'Résidence principale'], ['mettre-en-location', 2035, 'Résidence principale'], ['acheter', 2035, LA_BAS]],
    });
  });

  it('occupe un logement équivalent chaque année, retraite comprise', () => {
    for (const loyers of occupes(SAISIE_COMPLETE, DEFINITIF)) expect(loyers).toEqual([...annees(1100, 8), ...annees(1250, 49)]);
  });

  it('garde ses deux autres scénarios quand les deux prêts dépassent le taux d’endettement', () => {
    const { resultat } = simulationDe(SAISIE_COMPLETE, ANNEE, DEFINITIF);
    expect(resultat.scenarios.map((s) => [s.nom, s.faisable ? null : s.raison.code])).toEqual([
      ['Rester locataire', null],
      [REVENDRE_LA_BAS, null],
      [GARDER_LA_BAS, 'taux-endettement-hcsf'],
    ]);
  });
});

const REVENDRE_PLUS_GRAND = 'Acheter, revendre, racheter plus grand';
const GARDER_PLUS_GRAND = 'Acheter, garder et louer mon logement, acheter plus grand';

describe('groupe « Plus-value »', () => {
  const SAISIE: Saisie = { ...SAISIE_DEUX_PRETS, depart: SANS_DEPART.depart, logementPlusGrand: { ...PLUS_GRAND, prix: 350000, loyer: 1400 } };

  const scenario = (nom: string) => {
    const s = simulationDe(SAISIE, ANNEE, PLUS_VALUE).resultat.scenarios.find((x) => x.nom === nom);
    if (!s?.faisable) throw new Error(nom);
    return s;
  };

  it('fait passer chaque ménage au logement plus grand à sa propre date, avec ou sans départ', () => {
    const attendues = {
      'Rester locataire': [['demenager', 2040, 1400]],
      [REVENDRE_PLUS_GRAND]: [['acheter', 2027, 'Résidence principale'], ['revendre', 2040, 'Résidence principale'], ['acheter', 2040, 'Logement plus grand']],
      [GARDER_PLUS_GRAND]: [['acheter', 2027, 'Résidence principale'], ['mettre-en-location', 2040, 'Résidence principale'], ['acheter', 2040, 'Logement plus grand']],
    };
    expect(suites(SAISIE, PLUS_VALUE)).toEqual(attendues);
    expect(suites({ ...SAISIE, depart: SAISIE_COMPLETE.depart }, PLUS_VALUE)).toEqual(attendues);
    for (const loyers of occupes(SAISIE, PLUS_VALUE)) expect(loyers).toEqual([...annees(1100, 13), ...annees(1400, 44)]);
  });

  it('impose la plus-value du logement gardé, pas celle du logement revendu', () => {
    const impot = (nom: string) => scenario(nom).trajectoire.filter((p) => p.annee >= 2040).map((p) => p.location?.impotRevente ?? 0);
    expect(impot(REVENDRE_PLUS_GRAND).every((v) => v === 0)).toBe(true);
    expect(impot(GARDER_PLUS_GRAND)[0]).toBeGreaterThan(0);
  });

  it('explique l’apport du second logement par la revente et les placements, au centime', () => {
    const [premier, second] = scenario(REVENDRE_PLUS_GRAND).faits.biens;
    const { annee, prix, frais, capitalRembourse, indemnites, produitNet } = premier!.revente!;
    expect(annee).toBe(2040);
    expect(prix - frais - capitalRembourse - indemnites).toBeCloseTo(produitNet, 2);
    expect(produitNet).toBeGreaterThan(0);
    const origine = second!.origineApport!;
    expect(origine.produitRevente).toBe(produitNet);
    expect(origine.placementsVendus + origine.produitRevente).toBeCloseTo(second!.achat.apport + origine.replace, 2);
    expect(premier!.origineApport).toBeNull();
    const [garde, suivant] = scenario(GARDER_PLUS_GRAND).faits.biens;
    expect(garde!.revente).toBeNull();
    expect(suivant!.origineApport).toMatchObject({ placementsVendus: expect.closeTo(origine.placementsVendus, 2), produitRevente: 0 });
  });
});

describe('suites vérifiées par l’oracle', () => {
  const casDe = new Map(chargerCas().map((c) => [c.fichier, c.entree as unknown as Entree]));
  const forme = (evenements: readonly Evenement[]) => {
    const biens = [...new Set(evenements.flatMap((e) => ('bien' in e ? [e.bien] : [])))];
    const mouvement = evenements.at(-1)!.annee;
    return evenements.map((e) => [e.type, e.annee === mouvement ? 'déménagement' : 'départ', 'bien' in e ? biens.indexOf(e.bien) : 'loué']);
  };

  it.each<[NomGroupe, string]>([[DEFINITIF, 'chaines/depart-definitif-retraite.json'], [PLUS_VALUE, 'chaines/plus-grand-retraite.json']])('%s\u202f: %s', (groupe, fichier) => {
    const formes = (scenarios: Entree['scenarios']) => scenarios.map((s) => forme(s.evenements));
    expect(formes(simulationDe({ ...SAISIE_COMPLETE, logementPlusGrand: PLUS_GRAND }, ANNEE, groupe).entree.scenarios)).toEqual(formes(casDe.get(fichier)!.scenarios.slice(0, 3)));
  });
});
