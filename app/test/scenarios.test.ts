import { describe, expect, it } from 'vitest';
import { simuler } from '../src/moteur/simuler';
import { proposer, type SaisieModeles } from '../src/saisie/modeles';
import { EXPLICATIONS } from '../src/scenarios/explications';
import { simulerExemple } from './exemples';

describe('scénarios d’une saisie complète', () => {
  const MODELES_PROPOSES = [
    'Rester locataire',
    'Acheter la résidence principale',
    'Acheter puis redevenir locataire',
    'Acheter puis louer la résidence principale',
    'Locataire + bien locatif',
    'Louer puis acheter',
    'Investir avant d’habiter',
    'Résidence principale puis locatif',
  ];

  it.each(['pessimiste', 'prudent', 'favorable'] as const)('donne tous les scénarios faisables avec le profil %s', (profil) => {
    const { resultat } = simulerExemple(2027, profil);
    expect(resultat.scenarios.map((s) => [s.nom, s.faisable])).toEqual(MODELES_PROPOSES.map((nom) => [nom, true]));
  });

  it('propose tous les modèles de la v1', () => {
    expect(simulerExemple(2027, 'prudent').nonProposes).toEqual([]);
  });

  it('explique chaque scénario des résultats, sous le même nom', () => {
    const { resultat, nonProposes } = simulerExemple(2027, 'prudent');
    const noms = [...resultat.scenarios, ...nonProposes].map((s) => s.nom);
    expect(EXPLICATIONS.map((e) => e.nom).sort()).toEqual(noms.sort());
  });

  it('garde louée pendant la retraite la résidence principale d’« Acheter puis louer », sans retour', () => {
    const s = simulerExemple(2027, 'prudent').resultat.scenarios.find((x) => x.nom === 'Acheter puis louer la résidence principale');
    if (!s?.faisable) throw new Error('Acheter puis louer la résidence principale');
    expect(s.retraite?.resteAVivre.loyersNets).toBeGreaterThan(0);
  });

  it('revend la résidence principale et rachète le logement après le départ au déménagement', () => {
    for (const s of simulerExemple(2027, 'prudent').resultat.scenarios.filter((x) => !['Rester locataire', 'Locataire + bien locatif', 'Acheter puis redevenir locataire', 'Acheter puis louer la résidence principale'].includes(x.nom))) {
      if (!s.faisable) throw new Error(s.nom);
      expect(s.faits.chronologie.filter((e) => e.type === 'revendre' || (e.type === 'acheter' && e.bien !== 'Studio')).map((e) => [e.type, e.annee]).slice(-2), s.nom).toEqual([
        ['revendre', 2035],
        ['acheter', 2035],
      ]);
      expect(s.faits.biens.find((b) => b.bien === 'Logement après le départ')?.achat.prix, s.nom).toBeGreaterThan(320000);
    }
  });

  it('fait revendre la résidence principale puis louer le logement après le départ à « Acheter puis redevenir locataire »', () => {
    const { resultat } = simulerExemple(2027, 'prudent');
    const [redevenu, locataire] = ['Acheter puis redevenir locataire', 'Rester locataire'].map((nom) => {
      const s = resultat.scenarios.find((x) => x.nom === nom);
      if (!s?.faisable) throw new Error(nom);
      return s;
    });
    expect(redevenu!.faits.chronologie.map((e) => [e.type, e.annee])).toEqual([
      ['acheter', 2027],
      ['revendre', 2035],
      ['demenager', 2035],
    ]);
    expect(redevenu!.retraite!.resteAVivre.coutLogement).toBe(locataire!.retraite!.resteAVivre.coutLogement);
  });

  it('fait quitter le logement de départ à tous les scénarios l’année du déménagement', () => {
    const { entree } = simulerExemple(2027, 'prudent');
    for (const s of entree.scenarios) {
      const departs = s.evenements.filter((e) => (e.type === 'demenager' && 'logement' in e) || e.type === 'revendre').map((e) => e.annee);
      expect(departs[0], s.nom).toBe(2035);
    }
  });

  it.each([55, 62, 64, 67, 70])('simule une retraite à %i ans sans retour au logement de départ', (ageDepart) => {
    const { entree, resultat } = simulerExemple(2027, 'prudent', { mode: 'rente', ageDepart, duree: 25 });
    for (const s of entree.scenarios) expect(s.evenements.filter((e) => e.type === 'demenager' && e.annee > 2035), s.nom).toEqual([]);
    expect(resultat.scenarios.length).toBe(MODELES_PROPOSES.length);
  });

  it('achète le bien locatif la première année où le scénario est faisable', () => {
    const { entree } = simulerExemple(2027, 'prudent');
    const scenario = entree.scenarios.find((s) => s.nom === 'Résidence principale puis locatif')!;
    const annee = scenario.evenements.find((e) => e.type === 'acheter' && e.bien === 'Studio')!.annee;
    const plusTot = scenario.evenements.map((e) => ('bien' in e && e.bien === 'Studio' ? { ...e, annee: annee - 1 } : e));
    const [resultat] = simuler({ ...entree, scenarios: [{ ...scenario, evenements: plusTot }] }).scenarios;
    expect(resultat?.faisable).toBe(false);
  });

  it('compte des loyers nets positifs à la retraite pour le bien loué', () => {
    const locatif = simulerExemple(2027, 'prudent').resultat.scenarios.find((s) => s.nom === 'Locataire + bien locatif');
    if (!locatif?.faisable) throw new Error('Locataire + bien locatif');
    expect(locatif.retraite?.resteAVivre.loyersNets).toBeGreaterThan(0);
  });

  it('fait calculer par le moteur une retraite à 64 ans, trente-deux ans après le départ, pendant vingt-cinq ans', () => {
    for (const s of simulerExemple(2027, 'prudent').resultat.scenarios) {
      if (!s.faisable) continue;
      expect(s.retraite?.annee, s.nom).toBe(2059);
      expect(s.retraite?.trajectoire.map((p) => p.annee).at(-1), s.nom).toBe(2083);
      expect(s.trajectoire.find((p) => p.annee === 2059)?.courants.netLiquidable, s.nom).toBeGreaterThan(0);
      expect(s.trajectoire.at(-1)?.annee, s.nom).toBe(2083);
    }
  });

  it('suit le mode, l’âge de départ et la durée choisis', () => {
    const { resultat } = simulerExemple(2027, 'prudent', { mode: 'capital-preserve', ageDepart: 67, duree: 20 });
    const [locataire] = resultat.scenarios;
    if (!locataire?.faisable) throw new Error('Rester locataire');
    expect(locataire.retraite?.annee).toBe(2062);
    expect(locataire.retraite?.trajectoire).toHaveLength(20);
  });
});

describe('modèle « Acheter puis redevenir locataire »', () => {
  const NOM = 'Acheter puis redevenir locataire';
  const { entree } = simulerExemple(2027, 'prudent');
  const evenementsDe = (nom: string) => entree.scenarios.find((s) => s.nom === nom)!.evenements;
  const [achat] = evenementsDe(NOM);
  const depart = evenementsDe('Rester locataire')[0]!;
  const location = evenementsDe('Acheter puis louer la résidence principale').find((e) => e.type === 'mettre-en-location')!;
  if (achat?.type !== 'acheter' || depart.type !== 'demenager' || !('logement' in depart)) throw new Error(NOM);
  const saisie: SaisieModeles = {
    anneeDepart: 2027,
    enveloppe: 'pea',
    residence: { bien: achat.bien, apport: achat.apport!, financement: achat, tauxFutur: achat.tauxAnnuel, anneesAvantAchat: 3 },
    locatifs: [],
    demenagement: { annee: depart.annee, logement: depart.logement, location },
  };

  it('est proposé sans prix d’achat pour le logement après le départ', () => {
    const { scenarios, nonProposes } = proposer(saisie, entree);
    expect(scenarios.map((s) => s.nom)).toContain(NOM);
    expect(nonProposes).toContainEqual({ nom: 'Acheter la résidence principale', raison: 'sans-bien-equivalent' });
  });

  it('reste locataire après un retour dans un logement équivalent au départ', () => {
    const retour = { annee: 2059, logement: entree.logement };
    const { scenarios } = proposer({ ...saisie, retour }, entree);
    expect(scenarios.find((s) => s.nom === NOM)?.evenements.slice(1)).toEqual([
      { type: 'revendre', annee: 2035, bien: achat.bien },
      { type: 'demenager', annee: 2035, logement: depart.logement },
      { type: 'demenager', annee: 2059, logement: entree.logement },
    ]);
    expect(() => simuler({ ...entree, scenarios })).not.toThrow();
  });

  it('demande une résidence principale et un déménagement', () => {
    const raison = ({ residence, demenagement, ...reste }: SaisieModeles, garder: 'residence' | 'demenagement') =>
      proposer({ ...reste, ...(garder === 'residence' ? { residence: residence! } : { demenagement: demenagement! }) }, entree).nonProposes.find((n) => n.nom === NOM)?.raison;
    expect(raison(saisie, 'residence')).toBe('sans-demenagement');
    expect(raison(saisie, 'demenagement')).toBe('sans-residence');
  });
});
