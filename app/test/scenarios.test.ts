import { describe, expect, it } from 'vitest';
import { simuler } from '../src/moteur/simuler';
import { GROUPES } from '../src/saisie/groupes';
import { EXPLICATIONS } from '../src/scenarios/explications';
import { SAISIE_DEUX_PRETS, simulerExemple } from './exemples';

describe('scénarios d’une saisie complète', () => {
  it.each(GROUPES.flatMap(({ nom }) => (['pessimiste', 'prudent', 'favorable'] as const).map((profil) => [nom, profil] as const)))('donne tous les scénarios faisables\u202f: %s, profil %s', (groupe, profil) => {
    const { resultat, nonProposes } = simulerExemple(2027, profil, { groupe, base: SAISIE_DEUX_PRETS });
    expect(nonProposes).toEqual([]);
    expect(resultat.scenarios.map((s) => [s.nom, s.faisable])).toEqual(GROUPES.find((g) => g.nom === groupe)!.modeles.map((m) => [m.nom, true]));
  });

  it('explique chaque scénario des résultats dans son groupe, dans le même ordre et sous le même nom', () => {
    const resultats = GROUPES.map(({ nom: groupe }) => [groupe, simulerExemple(2027, 'prudent', { groupe, base: SAISIE_DEUX_PRETS }).resultat.scenarios.map((s) => s.nom)]);
    expect(EXPLICATIONS.map(({ nom, scenarios }) => [nom, scenarios.map((s) => s.nom)])).toEqual(resultats);
  });

  it.each([55, 62, 64, 67, 70])('simule une retraite à %i ans dans chaque groupe', (ageDepart) => {
    for (const { nom: groupe, modeles } of GROUPES) {
      const { resultat } = simulerExemple(2027, 'prudent', { groupe, retraite: { mode: 'rente', ageDepart, duree: 25 } });
      expect(resultat.scenarios.length, groupe).toBe(modeles.length);
    }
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
    const { resultat } = simulerExemple(2027, 'prudent', { retraite: { mode: 'capital-preserve', ageDepart: 67, duree: 20 } });
    const [locataire] = resultat.scenarios;
    if (!locataire?.faisable) throw new Error('Rester locataire');
    expect(locataire.retraite?.annee).toBe(2062);
    expect(locataire.retraite?.trajectoire).toHaveLength(20);
  });
});
