import { describe, expect, it } from 'vitest';
import type { Evenement } from '../src/moteur/simuler';
import type { NomGroupe } from '../src/saisie/groupes';
import { marcheDuProfil } from '../src/saisie/marche';
import type { Saisie } from '../src/saisie/saisie';
import type { Simulation } from '../src/saisie/simulation';
import { ecrire, SAISIE_COMPLETE, SAISIE_ESSENTIELLE, simulationDe, simulations } from './exemples';

const ANNEE = 2027;
const RESTE = 'Je reste';
const RETOUR = 'Je pars, je reviens à la retraite';

const SANS_DEPART = ecrire(SAISIE_COMPLETE, 'depart.prevu', 'non');
const PLUS_GRAND = { ...SAISIE_COMPLETE.logementPlusGrand, prevu: 'oui', surface: 90, age: 45 };

const groupes = (s: Saisie) => simulations(s, ANNEE).map((x) => x.groupe);

const decrire = (e: Evenement) => [e.type, e.annee, 'bien' in e ? e.bien : e.logement.loyerMensuel];
const suites = (s: Saisie, groupe: NomGroupe) => Object.fromEntries(simulationDe(s, ANNEE, groupe).entree.scenarios.map((x) => [x.nom, x.evenements.map(decrire)]));

describe('groupes proposés', () => {
  it.each<[string, Saisie, readonly NomGroupe[]]>([
    ['sans projet', SANS_DEPART, [RESTE]],
    ['avec un départ', SAISIE_COMPLETE, [RESTE, RETOUR]],
    ['avec un logement plus grand seulement', { ...SANS_DEPART, logementPlusGrand: PLUS_GRAND }, [RESTE]],
    ['avec les deux projets', { ...SAISIE_COMPLETE, logementPlusGrand: PLUS_GRAND }, [RESTE, RETOUR]],
  ])('%s', (_, saisie, attendus) => {
    expect(groupes(saisie)).toEqual(attendus);
  });

  it('ne tient pas compte du logement plus grand dans les montants', () => {
    const resultats = (s: Saisie) => simulations(s, ANNEE).map((x) => [x.groupe, x.resultat, x.nonProposes]);
    expect(resultats({ ...SAISIE_COMPLETE, logementPlusGrand: PLUS_GRAND })).toEqual(resultats(SAISIE_COMPLETE));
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

  it('donne les mêmes montants avec ou sans départ prévu', () => {
    expect(simulationDe(SAISIE_COMPLETE, ANNEE).resultat).toEqual(simulationDe(SANS_DEPART, ANNEE).resultat);
  });
});

type MontantsReleves = readonly [nom: string, netCourantEn2045: number, netConstantEn2059: number, netCourantEn2083: number, resteAVivre: number];

const RELEVES_AVANT_LES_GROUPES: readonly { readonly profil: 'prudent' | 'favorable'; readonly mode: string; readonly enveloppe: string; readonly montants: readonly MontantsReleves[] }[] = [
  {
    profil: 'prudent',
    mode: 'rente',
    enveloppe: 'pea',
    montants: [
      ['Rester locataire', 682790.41, 907074.77, 39208.98, 6086.42],
      ['Acheter et y vivre', 671584.72, 911592.99, 852967.74, 5508.46],
      ['Locataire + bien locatif', 643636.61, 867457.38, 468026.78, 5404.84],
      ['Louer puis acheter', 648740.05, 889036.70, 852967.74, 5395.46],
      ['Investir avant d’habiter', 620485.80, 862179.90, 1281785.54, 4790.32],
      ['Résidence principale puis locatif', 647684.85, 873195.96, 1282047.90, 4845.20],
    ],
  },
  {
    profil: 'favorable',
    mode: 'capital-preserve',
    enveloppe: 'assurance-vie',
    montants: [
      ['Rester locataire', 667040.86, 1072478.30, 2413978.95, 5487.24],
      ['Acheter et y vivre', 735091.95, 1182513.28, 3068759.73, 5446.47],
      ['Locataire + bien locatif', 659010.30, 1062633.47, 2605193.83, 4879.66],
      ['Louer puis acheter', 691330.72, 1127634.54, 2942883.32, 5214.13],
      ['Investir avant d’habiter', 699625.44, 1151044.64, 3225389.87, 4763.34],
      ['Résidence principale puis locatif', 737074.31, 1177367.14, 3284964.79, 4873.29],
    ],
  },
];

const montants = ({ resultat }: Simulation) =>
  resultat.scenarios.map((s) => {
    if (!s.faisable || !s.retraite) throw new Error(s.nom);
    const en = (annee: number) => s.trajectoire.find((p) => p.annee === annee)!;
    return [s.nom, en(2045).courants.netLiquidable, en(2059).constants.netLiquidable, en(2083).courants.netLiquidable, s.retraite.resteAVivre.total] as const;
  });

describe('montants de « Je reste » sans départ prévu', () => {
  it.each(RELEVES_AVANT_LES_GROUPES)('sont ceux relevés avant les groupes de scénarios\u202f: $profil, $mode, $enveloppe', ({ profil, mode, enveloppe, montants: attendus }) => {
    const saisie: Saisie = { ...SANS_DEPART, menage: { ...SANS_DEPART.menage, mode, enveloppe }, marche: marcheDuProfil(profil) };
    const obtenus = new Map(montants(simulationDe(saisie, ANNEE)).map(([nom, ...m]) => [nom, m]));
    expect([...obtenus.keys()].sort()).toEqual(attendus.map(([nom]) => nom).sort());
    for (const [nom, ...m] of attendus) m.forEach((v, i) => expect(obtenus.get(nom)?.[i], `${nom}, montant ${i + 1}`).toBeCloseTo(v, 2));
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
    const { entree } = simulationDe(ecrire(SAISIE_COMPLETE, 'menage.depart', depart), ANNEE, RETOUR);
    for (const s of entree.scenarios) expect(s.evenements.at(-1), s.nom).toMatchObject({ type: 'demenager', annee: ANNEE + depart - 32 });
  });

  it('explique qu’il manque un bien locatif', () => {
    const sansLocatif: Saisie = { ...SAISIE_ESSENTIELLE, depart: SAISIE_COMPLETE.depart };
    expect(simulationDe(sansLocatif, ANNEE, RETOUR).nonProposes).toEqual([{ nom: 'Locataire + bien locatif', raison: 'sans-bien-locatif' }]);
  });
});
