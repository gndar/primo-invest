import { describe, expect, it } from 'vitest';
import { CHAMPS_MARCHE, type MarcheAffiche } from '../src/saisie/champsMarche';
import { avancesModifies, changerProfil, estParDefaut, marcheDuProfil, profilDe, profilDesTaux, tauxPersonnalises, type MarcheSaisi } from '../src/saisie/marche';
import { simulerExemple } from './exemples';
import { TAUX_KRACH, type ResultatScenario } from '../src/moteur/simuler';

const affiche = (marche: MarcheSaisi): MarcheAffiche => ({ marche, champs: CHAMPS_MARCHE });

const netEn = (scenarios: readonly ResultatScenario[], nom: string, annee: number) => {
  const s = scenarios.find((x) => x.nom === nom);
  if (!s?.faisable) throw new Error(`${nom} infaisable`);
  return s.trajectoire.find((p) => p.annee === annee)!.courants.netLiquidable;
};

describe('profil d’un marché', () => {
  it.each(['pessimiste', 'prudent', 'favorable'] as const)('reconnaît le profil %s tant qu’aucune valeur n’est modifiée', (profil) => {
    expect(profilDe(affiche(marcheDuProfil(profil)))).toBe(profil);
  });

  it('retient des frais de revente prudents de 6%', () => {
    expect(marcheDuProfil('prudent').fraisRevente).toBe(0.06);
  });

  it.each([
    ['inflation', { valeurs: { ...marcheDuProfil('prudent').valeurs, inflation: 0.021 } }],
    ['taux du Livret A', { valeurs: { ...marcheDuProfil('prudent').valeurs, tauxLivret: 0.03 } }],
    ['frais de revente', { fraisRevente: 0.05 }],
  ])('devient personnalisé quand %s change', (_, modification) => {
    expect(profilDe(affiche({ ...marcheDuProfil('prudent'), ...modification }))).toBeNull();
  });

  it('garde le profil sous un événement de marché', () => {
    expect(profilDe(affiche({ ...marcheDuProfil('favorable'), evenementsMarche: [{ type: 'krach', annee: 2030, ...TAUX_KRACH }] }))).toBe('favorable');
  });
});

describe('changement de profil', () => {
  const krach = [{ type: 'krach', annee: 2030, ...TAUX_KRACH }] as const;
  const prudent = marcheDuProfil('prudent');
  const modifie = { ...prudent, valeurs: { ...prudent.valeurs, rendementPlacements: 0.09, tauxLivret: 0.03 }, vacance: 0.08, mobilier: 'abc', evenementsMarche: krach };

  it('remplace les quatre taux que les profils distinguent et garde tout le reste', () => {
    expect(changerProfil(modifie, 'pessimiste')).toEqual({
      valeurs: { rendementPlacements: 0.04, haussePrixImmobilier: 0.005, hausseLoyers: 0.015, inflation: 0.025, tauxLivret: 0.03 },
      fraisRevente: 0.06,
      vacance: 0.08,
      gestion: 0.1,
      grosTravauxM2: 25,
      mobilier: 'abc',
      evenementsMarche: krach,
    });
  });

  it('reconnaît le profil des taux et nomme les paramètres avancés modifiés, sans le dire Pessimiste', () => {
    const pessimiste = changerProfil(modifie, 'pessimiste');
    expect(profilDesTaux(modifie)).toBeNull();
    expect(profilDesTaux(pessimiste)).toBe('pessimiste');
    expect(avancesModifies(affiche(pessimiste))).toEqual(['tauxLivret', 'vacance', 'mobilier']);
    expect(profilDe(affiche(pessimiste))).toBeNull();
  });
});

describe('taux personnalisés', () => {
  const pessimiste = marcheDuProfil('pessimiste');

  it.each(['pessimiste', 'prudent', 'favorable'] as const)('sont absents du profil %s', (profil) => {
    expect(tauxPersonnalises(affiche(marcheDuProfil(profil)))).toEqual([]);
  });

  it('sont comparés au profil de départ, pas au profil par défaut', () => {
    expect(tauxPersonnalises(affiche({ ...pessimiste, valeurs: { ...pessimiste.valeurs, rendementPlacements: 0.05 } }))).toEqual(['rendementPlacements']);
  });

  it('comprennent les paramètres avancés modifiés', () => {
    expect(tauxPersonnalises(affiche({ ...pessimiste, vacance: 0.08 }))).toEqual(['vacance']);
  });
});

describe('valeurs par défaut du marché', () => {
  const prudent = marcheDuProfil('prudent');

  it('sont le profil Prudent, les paramètres avancés d’origine et aucun événement de marché', () => {
    expect(estParDefaut(affiche(prudent))).toBe(true);
  });

  it.each([
    ['un autre profil', marcheDuProfil('pessimiste')],
    ['un taux', { ...prudent, valeurs: { ...prudent.valeurs, inflation: null } }],
    ['un paramètre avancé', { ...prudent, gestion: 0.07 }],
    ['un événement de marché', { ...prudent, evenementsMarche: [{ type: 'krach', annee: 2030, ...TAUX_KRACH }] as const }],
  ])('ne le sont plus avec %s', (_, marche) => {
    expect(estParDefaut(affiche(marche))).toBe(false);
  });
});

describe('saisie complète sous un marché', () => {
  it('perd du patrimoine placé l’année d’un krach', () => {
    const sans = simulerExemple(2027, marcheDuProfil('prudent')).resultat.scenarios;
    const avec = simulerExemple(2027, { ...marcheDuProfil('prudent'), evenementsMarche: [{ type: 'krach', annee: 2027, ...TAUX_KRACH }] }).resultat.scenarios;
    expect(netEn(avec, 'Rester locataire', 2027)).toBeLessThan(netEn(sans, 'Rester locataire', 2027));
  });

  it.each([
    ['la bourse', { rendementPlacements: -0.6 }, 'Rester locataire'],
    ['l’immobilier', { haussePrixImmobilier: -0.25 }, 'Acheter la résidence principale'],
  ])('perd davantage quand le krach touche plus fort %s', (_, plusFort, nom) => {
    const sous = (taux: object) => simulerExemple(2027, { ...marcheDuProfil('prudent'), evenementsMarche: [{ type: 'krach', annee: 2030, ...TAUX_KRACH, ...taux }] }).resultat.scenarios;
    expect(netEn(sous(plusFort), nom, 2030)).toBeLessThan(netEn(sous({}), nom, 2030));
  });

  it('applique les frais de revente à la résidence principale', () => {
    const bas = simulerExemple(2027, { ...marcheDuProfil('prudent'), fraisRevente: 0.04 }).resultat.scenarios;
    const haut = simulerExemple(2027, { ...marcheDuProfil('prudent'), fraisRevente: 0.08 }).resultat.scenarios;
    expect(netEn(haut, 'Acheter la résidence principale', 2040)).toBeLessThan(netEn(bas, 'Acheter la résidence principale', 2040));
    expect(netEn(haut, 'Rester locataire', 2040)).toBe(netEn(bas, 'Rester locataire', 2040));
  });

  it('refuse un événement de marché hors de la période simulée', () => {
    expect(() => simulerExemple(2027, { ...marcheDuProfil('prudent'), evenementsMarche: [{ type: 'krach', annee: 2090, ...TAUX_KRACH }] })).toThrow(/hors de la période de 2027 à 2083/);
  });
});
