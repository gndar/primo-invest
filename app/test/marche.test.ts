import { describe, expect, it } from 'vitest';
import { CHAMPS_MARCHE, type MarcheAffiche } from '../src/saisie/champsMarche';
import { avancesModifies, changerProfil, estParDefaut, marcheDuProfil, profilDe, profilDesTaux, type MarcheSaisi } from '../src/saisie/marche';
import { simulerExemple } from './exemples';
import type { ResultatScenario } from '../src/moteur/simuler';

const affiche = (marche: MarcheSaisi): MarcheAffiche => ({ marche, champs: CHAMPS_MARCHE });

const netEn = (scenarios: readonly ResultatScenario[], nom: string, annee: number) => {
  const s = scenarios.find((x) => x.nom === nom);
  if (!s?.faisable) throw new Error(`${nom} infaisable`);
  return s.trajectoire.find((p) => p.annee === annee)!.courants.netLiquidable;
};

describe('profil d’un marché', () => {
  it.each(['prudent', 'central', 'favorable'] as const)('reconnaît le profil %s tant qu’aucune valeur n’est modifiée', (profil) => {
    expect(profilDe(affiche(marcheDuProfil(profil)))).toBe(profil);
  });

  it('retient des frais de revente prudents de 6%', () => {
    expect(marcheDuProfil('central').fraisRevente).toBe(0.06);
  });

  it.each([
    ['inflation', { valeurs: { ...marcheDuProfil('central').valeurs, inflation: 0.021 } }],
    ['taux du Livret A', { valeurs: { ...marcheDuProfil('central').valeurs, tauxLivret: 0.03 } }],
    ['frais de revente', { fraisRevente: 0.05 }],
  ])('devient personnalisé quand %s change', (_, modification) => {
    expect(profilDe(affiche({ ...marcheDuProfil('central'), ...modification }))).toBeNull();
  });

  it('garde le profil sous un événement de marché', () => {
    expect(profilDe(affiche({ ...marcheDuProfil('favorable'), evenementsMarche: [{ type: 'krach', annee: 2030 }] }))).toBe('favorable');
  });
});

describe('changement de profil', () => {
  const krach = [{ type: 'krach', annee: 2030 }] as const;
  const central = marcheDuProfil('central');
  const modifie = { ...central, valeurs: { ...central.valeurs, rendementPlacements: 0.09, tauxLivret: 0.03 }, vacance: 0.08, mobilier: 'abc', evenementsMarche: krach };

  it('remplace les quatre taux que les profils distinguent et garde tout le reste', () => {
    expect(changerProfil(modifie, 'prudent')).toEqual({
      valeurs: { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025, tauxLivret: 0.03 },
      fraisRevente: 0.06,
      vacance: 0.08,
      gestion: 0.1,
      grosTravauxM2: 25,
      mobilier: 'abc',
      evenementsMarche: krach,
    });
  });

  it('reconnaît le profil des taux et nomme les paramètres avancés modifiés, sans le dire Prudent', () => {
    const prudent = changerProfil(modifie, 'prudent');
    expect(profilDesTaux(modifie)).toBeNull();
    expect(profilDesTaux(prudent)).toBe('prudent');
    expect(avancesModifies(affiche(prudent))).toEqual(['tauxLivret', 'vacance', 'mobilier']);
    expect(profilDe(affiche(prudent))).toBeNull();
  });
});

describe('valeurs par défaut du marché', () => {
  const central = marcheDuProfil('central');

  it('sont le profil Central, les paramètres avancés d’origine et aucun événement de marché', () => {
    expect(estParDefaut(affiche(central))).toBe(true);
  });

  it.each([
    ['un autre profil', marcheDuProfil('prudent')],
    ['un taux', { ...central, valeurs: { ...central.valeurs, inflation: null } }],
    ['un paramètre avancé', { ...central, gestion: 0.07 }],
    ['un événement de marché', { ...central, evenementsMarche: [{ type: 'krach', annee: 2030 }] as const }],
  ])('ne le sont plus avec %s', (_, marche) => {
    expect(estParDefaut(affiche(marche))).toBe(false);
  });
});

describe('saisie complète sous un marché', () => {
  it('perd du patrimoine placé l’année d’un krach', () => {
    const sans = simulerExemple(2027, marcheDuProfil('central')).resultat.scenarios;
    const avec = simulerExemple(2027, { ...marcheDuProfil('central'), evenementsMarche: [{ type: 'krach', annee: 2027 }] }).resultat.scenarios;
    expect(netEn(avec, 'Rester locataire', 2027)).toBeLessThan(netEn(sans, 'Rester locataire', 2027));
  });

  it('applique les frais de revente à la résidence principale', () => {
    const bas = simulerExemple(2027, { ...marcheDuProfil('central'), fraisRevente: 0.04 }).resultat.scenarios;
    const haut = simulerExemple(2027, { ...marcheDuProfil('central'), fraisRevente: 0.08 }).resultat.scenarios;
    expect(netEn(haut, 'Acheter la résidence principale', 2040)).toBeLessThan(netEn(bas, 'Acheter la résidence principale', 2040));
    expect(netEn(haut, 'Rester locataire', 2040)).toBe(netEn(bas, 'Rester locataire', 2040));
  });

  it('refuse un événement de marché hors de la période simulée', () => {
    expect(() => simulerExemple(2027, { ...marcheDuProfil('central'), evenementsMarche: [{ type: 'krach', annee: 2090 }] })).toThrow(/hors de la période de 2027 à 2083/);
  });
});
