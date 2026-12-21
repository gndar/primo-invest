import { describe, expect, it } from 'vitest';
import { CHAMPS_MARCHE, profilDe } from '../src/saisie/champsMarche';
import { marcheDuProfil } from '../src/saisie/marche';
import { simulerExemple } from './exemples';
import type { ResultatScenario } from '../src/moteur/simuler';

const netEn = (scenarios: readonly ResultatScenario[], nom: string, annee: number) => {
  const s = scenarios.find((x) => x.nom === nom);
  if (!s?.faisable) throw new Error(`${nom} infaisable`);
  return s.trajectoire.find((p) => p.annee === annee)!.courants.netLiquidable;
};

describe('profil d’un marché', () => {
  it.each(['prudent', 'central', 'favorable'] as const)('reconnaît le profil %s tant qu’aucune valeur n’est modifiée', (profil) => {
    expect(profilDe(marcheDuProfil(profil), CHAMPS_MARCHE)).toBe(profil);
  });

  it('retient des frais de revente prudents de 6%', () => {
    expect(marcheDuProfil('central').fraisRevente).toBe(0.06);
  });

  it.each([
    ['inflation', { valeurs: { ...marcheDuProfil('central').valeurs, inflation: 0.021 } }],
    ['taux du Livret A', { valeurs: { ...marcheDuProfil('central').valeurs, tauxLivret: 0.03 } }],
    ['frais de revente', { fraisRevente: 0.05 }],
  ])('devient personnalisé quand %s change', (_, modification) => {
    expect(profilDe({ ...marcheDuProfil('central'), ...modification }, CHAMPS_MARCHE)).toBeNull();
  });

  it('garde le profil sous un événement de marché', () => {
    expect(profilDe({ ...marcheDuProfil('favorable'), evenementsMarche: [{ type: 'krach', annee: 2030 }] }, CHAMPS_MARCHE)).toBe('favorable');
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
