import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BAREMES } from '../src/moteur/baremes';
import { mensualite } from '../src/moteur/pret';
import { simuler, type Entree } from '../src/moteur/simuler';

const GARANTIE = { auDepart: { fraisGarantie: 2_000 }, plusTard: { regleGarantie: { partFixe: 650, taux: 0.01 } } };

const pret = fc.record({
  capital: fc.integer({ min: 1_000, max: 2_000_000 }),
  tauxAnnuel: fc.integer({ min: 0, max: 1_000 }).map((pdb) => pdb / 10_000),
  dureeMois: fc.integer({ min: 12, max: 360 }),
});

describe('invariants du prêt', () => {
  it('à taux nul, la somme des mensualités rembourse exactement le capital', async () => {
    await fc.assert(
      fc.property(pret, ({ capital, dureeMois }) => {
        expect(mensualite({ capital, tauxAnnuel: 0, dureeMois }) * dureeMois).toBeCloseTo(capital, 6);
      }),
    );
  });

  it('la somme des mensualités ne rembourse jamais moins que le capital', async () => {
    await fc.assert(
      fc.property(pret, (p) => {
        expect(mensualite(p) * p.dureeMois).toBeGreaterThanOrEqual(p.capital - 1e-6);
      }),
    );
  });
});

const taux = (min: number, max: number) => fc.integer({ min, max }).map((pdb) => pdb / 10_000);

const entreeSansInflation: fc.Arbitrary<Entree> = fc
  .record({
    anneeDepart: fc.integer({ min: 2026, max: 2040 }),
    personnes: fc.constantFrom(1 as const, 2 as const),
    trancheMarginale: fc.constantFrom(0, 0.11, 0.3, 0.41, 0.45),
    budgetMensuel: fc.integer({ min: 0, max: 8_000 }),
    epargne: fc.integer({ min: 0, max: 500_000 }),
    partPrecaution: fc.integer({ min: 0, max: 100 }),
    loyerMensuel: fc.integer({ min: 0, max: 3_000 }),
    chargesMensuelles: fc.integer({ min: 0, max: 300 }),
    annees: fc.array(fc.record({ rendementPlacements: taux(-4_000, 1_500), hausseLoyers: taux(-200, 600), tauxLivret: taux(0, 400) }), {
      minLength: 1,
      maxLength: 40,
    }),
    enveloppe: fc.constantFrom('pea' as const, 'assurance-vie' as const, 'compte-titres' as const),
  })
  .map((x) => ({
    anneeDepart: x.anneeDepart,
    menage: {
      personnes: x.personnes,
      trancheMarginale: x.trancheMarginale,
      budgetMensuel: x.budgetMensuel,
      epargne: x.epargne,
      epargnePrecaution: Math.min(x.epargne, Math.floor((x.epargne * x.partPrecaution) / 100), 34_950 * x.personnes),
    },
    logement: { loyerMensuel: x.loyerMensuel, chargesMensuelles: x.chargesMensuelles },
    hypotheses: x.annees.map((a) => ({ ...a, inflation: 0 })),
    baremes: BAREMES,
    scenarios: [{ nom: 'Rester locataire', enveloppe: x.enveloppe, evenements: [] }],
  }));

describe('invariants de la simulation', () => {
  it('à inflation nulle, les euros constants égalent les euros courants', async () => {
    await fc.assert(
      fc.property(entreeSansInflation, (entree) => {
        for (const scenario of simuler(entree).scenarios) {
          if (!scenario.faisable) continue;
          for (const point of scenario.trajectoire) expect(point.constants).toEqual(point.courants);
        }
      }),
    );
  });

  it('en mode Rente, le dernier retrait épuise les placements', async () => {
    const avecRetraite = fc.record({
      entree: entreeSansInflation,
      age: fc.integer({ min: 20, max: 60 }),
      activite: fc.integer({ min: 5, max: 20 }),
      duree: fc.integer({ min: 1, max: 20 }),
      inflation: taux(-100, 600),
    });
    await fc.assert(
      fc.property(avecRetraite, ({ entree, age, activite, duree, inflation }) => {
        const annees = activite + duree;
        const hypotheses = Array.from({ length: annees }, (_, i) => ({ ...entree.hypotheses[i % entree.hypotheses.length]!, inflation }));
        const menage = { ...entree.menage, epargnePrecaution: 0 };
        const retraite = { age, ageDepart: age + activite, duree, pensionMensuelle: 1000, mode: 'rente' as const };
        for (const scenario of simuler({ ...entree, menage, hypotheses, retraite }).scenarios) {
          if (!scenario.faisable) continue;
          expect(scenario.retraite?.trajectoire.at(-1)?.capital.courants).toBeCloseTo(0, 6);
        }
      }),
    );
  });
});

const reventePuisLocation = (rendement: fc.Arbitrary<number>) =>
  fc
    .record({
      enveloppe: fc.constantFrom('pea' as const, 'assurance-vie' as const, 'compte-titres' as const),
      prix: fc.integer({ min: 80_000, max: 600_000 }),
      prixDuRachat: fc.integer({ min: 20_000, max: 400_000 }),
      partApport: fc.integer({ min: 10, max: 60 }),
      epargneRestante: fc.integer({ min: 0, max: 100_000 }),
      budgetMensuel: fc.integer({ min: 2_500, max: 6_000 }),
      fraisRevente: taux(0, 1_000),
      hausses: fc.array(taux(-2_500, 800), { minLength: 10, maxLength: 10 }),
      rendement,
      inflation: taux(0, 400),
      rang: fc.integer({ min: 1, max: 9 }),
      loyerMensuel: fc.integer({ min: 0, max: 2_000 }),
    })
    .map(({ enveloppe, prix, prixDuRachat, partApport, epargneRestante, budgetMensuel, fraisRevente, hausses, rendement: rendementPlacements, inflation, rang, loyerMensuel }) => {
      const anneeDepart = 2027;
      const annee = anneeDepart + rang;
      const bien = { nom: 'T3', prix, taxeFonciere: 1_000, copropriete: 1_200, entretien: 800, assuranceHabitation: 250, fraisRevente, grosTravaux: 0 };
      const pret = { type: 'acheter' as const, fraisFormalites: 0, tauxAnnuel: 0.034, dureeMois: 300, assurances: [{ taux: 0.003, quotite: 1 }] };
      const apport = (prix * partApport) / 100;
      const achat = { ...pret, ...GARANTIE.auDepart, annee: anneeDepart, bien: 'T3', apport };
      const logement = { loyerMensuel, chargesMensuelles: 80 };
      const vente = { type: 'revendre' as const, annee, bien: 'T3' };
      const entree = (evenements: Entree['scenarios'][number]['evenements']): Entree => ({
        anneeDepart,
        menage: { personnes: 1, trancheMarginale: 0.3, budgetMensuel, epargne: apport + epargneRestante, epargnePrecaution: 0, revenusMensuels: [20_000] },
        logement,
        biens: [bien, { ...bien, nom: 'T4', prix: prixDuRachat }],
        hypotheses: hausses.map((haussePrixImmobilier) => ({ rendementPlacements, inflation, hausseLoyers: 0, tauxLivret: 0, haussePrixImmobilier })),
        baremes: BAREMES,
        scenarios: [{ nom: 'Acheter', enveloppe, evenements }],
      });
      return {
        annee,
        indice: (1 + inflation) ** rang,
        garder: entree([achat]),
        louer: entree([achat, vente, { type: 'demenager', annee, logement }]),
        racheter: entree([achat, vente, { ...pret, ...GARANTIE.plusTard, annee, bien: 'T4' }]),
      };
    });

describe('invariants d’une revente suivie d’une location', () => {
  const premier = (entree: Entree) => simuler(entree).scenarios[0]!;
  const avantLaVente = (garder: Entree, annee: number) => {
    const s = premier(garder);
    return s.faisable ? s.trajectoire.find((p) => p.annee === annee - 1)!.courants : null;
  };
  const sansRendement = reventePuisLocation(fc.constant(0));

  it('sans rendement, le patrimoine ne change l’année de la revente que des versements du ménage', async () => {
    let produitsNegatifs = 0;
    await fc.assert(
      fc.property(sansRendement, ({ annee, louer }) => {
        const s = premier(louer);
        if (!s.faisable) return;
        const [avant, apres] = [annee - 1, annee].map((a) => s.trajectoire.find((p) => p.annee === a)!);
        if (avant!.courants.immobilier < 0) produitsNegatifs++;
        expect(apres!.courants.immobilier).toBe(0);
        expect(apres!.courants.netLiquidable).toBeCloseTo(avant!.courants.netLiquidable + apres!.versements, 5);
      }),
      { numRuns: 1000 },
    );
    expect(produitsNegatifs).toBeGreaterThan(20);
  });

  it('sans rendement, la vente n’écarte le scénario que si les placements ne comblent pas le manque, du montant qui reste dû', async () => {
    let manques = 0;
    await fc.assert(
      fc.property(sansRendement, ({ annee, indice, garder, louer }) => {
        const avant = avantLaVente(garder, annee);
        if (avant === null || Math.abs(avant.netLiquidable) < 0.01) return;
        const s = premier(louer);
        const raison = s.faisable ? null : s.raison;
        expect(raison?.code === 'vente-inferieure-au-pret').toBe(avant.netLiquidable < 0);
        if (raison?.code !== 'vente-inferieure-au-pret') return;
        manques++;
        expect(raison).toEqual({ code: 'vente-inferieure-au-pret', annee, bien: 'T3', montant: expect.closeTo(-avant.netLiquidable / indice, 5) });
      }),
      { numRuns: 1000 },
    );
    expect(manques).toBeGreaterThan(20);
  });

  it('n’est jamais écarté par la vente quand la même vente suivie d’un rachat est faisable', async () => {
    let produitsNegatifs = 0;
    await fc.assert(
      fc.property(reventePuisLocation(taux(-1_000, 1_000)), ({ annee, garder, louer, racheter }) => {
        if (!premier(racheter).faisable) return;
        if ((avantLaVente(garder, annee)?.immobilier ?? 0) < 0) produitsNegatifs++;
        const s = premier(louer);
        expect(s.faisable ? null : s.raison.code).not.toBe('vente-inferieure-au-pret');
      }),
      { numRuns: 1000 },
    );
    expect(produitsNegatifs).toBeGreaterThan(20);
  });
});

const garderEtRacheter = fc
  .record({
    prix: fc.integer({ min: 80_000, max: 400_000 }),
    prixDuSecond: fc.integer({ min: 80_000, max: 500_000 }),
    partApport: fc.integer({ min: 15, max: 60 }),
    epargneRestante: fc.integer({ min: 20_000, max: 150_000 }),
    revenus: fc.integer({ min: 3_000, max: 12_000 }),
    inflation: taux(0, 400),
    hausseLoyers: taux(0, 400),
    dureeMois: fc.constantFrom(36, 240, 300),
    rang: fc.integer({ min: 1, max: 5 }),
    loyers: fc.tuple(fc.integer({ min: 0, max: 1_000 }), fc.integer({ min: 1_001, max: 2_500 })),
  })
  .map(({ prix, prixDuSecond, partApport, epargneRestante, revenus, inflation, hausseLoyers, dureeMois, rang, loyers }) => {
    const anneeDepart = 2027;
    const annee = anneeDepart + rang;
    const bien = { nom: 'T3', prix, taxeFonciere: 1_000, copropriete: 1_200, entretien: 800, assuranceHabitation: 250, fraisRevente: 0.05, grosTravaux: 0 };
    const pret = { type: 'acheter' as const, fraisFormalites: 0, tauxAnnuel: 0.034, dureeMois: 240, assurances: [{ taux: 0.003, quotite: 1 }] };
    const apport = (prix * partApport) / 100;
    const scenario = (loyerMensuel: number): Entree => ({
      anneeDepart,
      menage: { personnes: 1, trancheMarginale: 0.3, budgetMensuel: 6_000, epargne: apport + epargneRestante, epargnePrecaution: 0, revenusMensuels: [revenus] },
      logement: { loyerMensuel: 900, chargesMensuelles: 80 },
      biens: [bien, { ...bien, nom: 'T4', prix: prixDuSecond }],
      hypotheses: Array.from({ length: 6 }, () => ({ rendementPlacements: 0, inflation, hausseLoyers, tauxLivret: 0, haussePrixImmobilier: 0 })),
      baremes: BAREMES,
      scenarios: [
        {
          nom: 'Garder et racheter',
          enveloppe: 'compte-titres',
          evenements: [
            { ...pret, ...GARANTIE.auDepart, annee: anneeDepart, bien: 'T3', apport, dureeMois },
            { type: 'mettre-en-location', annee, bien: 'T3', loyerMensuel, chargesRecuperables: 600, vacance: 0.04, gestion: 0.07, assuranceProprietaire: 150, rotation: { annees: 3, frais: 600 } },
            { ...pret, ...GARANTIE.plusTard, annee, bien: 'T4' },
          ],
        },
      ],
    });
    const revenusRetenus = (loyerMensuel: number) => revenus * (1 + inflation) ** rang + 0.7 * loyerMensuel * (1 + hausseLoyers) ** rang;
    return { annee, premierPretEnCours: 12 * rang < dureeMois, essais: loyers.map((loyer) => ({ entree: scenario(loyer), revenusRetenus: revenusRetenus(loyer) })) };
  });

describe('invariants d’un logement gardé en location suivi de l’achat d’un autre', () => {
  it('le second achat compte les deux prêts sur les revenus et 70% du loyer, et n’est écarté qu’au-delà de 35%', async () => {
    let faisables = 0;
    let ecartes = 0;
    await fc.assert(
      fc.property(garderEtRacheter, ({ annee, premierPretEnCours, essais }) => {
        const charges = essais.flatMap(({ entree, revenusRetenus }) => {
          const s = simuler(entree).scenarios[0]!;
          if (!s.faisable) {
            if (s.raison.code !== 'taux-endettement-hcsf' || s.raison.annee !== annee || s.raison.tauxEndettement === 'aucun-revenu') return [];
            ecartes++;
            expect(s.raison.bien).toBe('T4');
            expect(s.raison.tauxEndettement).toBeGreaterThan(0.35);
            return [s.raison.tauxEndettement * revenusRetenus];
          }
          const [premier, second] = s.faits.biens.map((b) => b.achat);
          if (second!.emprunt === 0) return [];
          faisables++;
          expect(second!.tauxEndettement).toBeLessThanOrEqual(0.35);
          const mensuel = (a: typeof premier) => a!.mensualite + a!.assuranceMensuelle;
          expect(second!.tauxEndettement * revenusRetenus).toBeCloseTo((premierPretEnCours ? mensuel(premier) : 0) + mensuel(second), 6);
          return [second!.tauxEndettement * revenusRetenus];
        });
        for (const c of charges) expect(c).toBeCloseTo(charges[0]!, 6);
      }),
      { numRuns: 500 },
    );
    expect(faisables).toBeGreaterThan(50);
    expect(ecartes).toBeGreaterThan(50);
  });
});

const achatsAvecPrecaution = fc
  .record({
    enveloppe: fc.constantFrom('pea' as const, 'assurance-vie' as const, 'compte-titres' as const),
    prix: fc.integer({ min: 80_000, max: 300_000 }),
    epargneDisponible: fc.integer({ min: 0, max: 40_000 }),
    epargnePrecaution: fc.integer({ min: 0, max: 34_950 }),
    partApport: fc.integer({ min: 9, max: 40 }),
    budgetMensuel: fc.integer({ min: 1_200, max: 3_500 }),
    rendementPlacements: taux(-1_000, 1_000),
    tauxLivret: taux(0, 400),
    inflation: taux(0, 400),
    rang: fc.integer({ min: 0, max: 4 }),
    regleGarantie: fc.record({ partFixe: fc.integer({ min: 0, max: 3_000 }), taux: taux(0, 300) }),
  })
  .map(({ enveloppe, prix, epargneDisponible, epargnePrecaution, partApport, budgetMensuel, rendementPlacements, tauxLivret, inflation, rang, regleGarantie }) => {
    const apport = Math.round((prix * partApport) / 100);
    const entree = (epargnePrecautionUtilisable?: boolean, epargne = epargneDisponible + epargnePrecaution): Entree => ({
      anneeDepart: 2027,
      menage: { personnes: 1, trancheMarginale: 0.3, budgetMensuel, epargne, epargnePrecaution, revenusMensuels: [10_000], ...(epargnePrecautionUtilisable === undefined ? {} : { epargnePrecautionUtilisable }) },
      logement: { loyerMensuel: 700, chargesMensuelles: 80 },
      biens: [{ nom: 'T3', prix, taxeFonciere: 1_000, copropriete: 1_200, entretien: 800, assuranceHabitation: 250, fraisRevente: 0.05, grosTravaux: 0 }],
      hypotheses: Array.from({ length: 10 }, () => ({ rendementPlacements, inflation, hausseLoyers: 0, tauxLivret, haussePrixImmobilier: 0 })),
      baremes: BAREMES,
      scenarios: [
        {
          nom: 'Acheter',
          enveloppe,
          evenements: [{ type: 'acheter', annee: 2027 + rang, bien: 'T3', fraisFormalites: 0, tauxAnnuel: 0.034, dureeMois: 300, assurances: [{ taux: 0.003, quotite: 1 }], ...(rang === 0 ? { ...GARANTIE.auDepart, apport } : { regleGarantie }) }],
        },
      ],
    });
    return { apport, epargneDisponible, epargnePrecaution, rang, regleGarantie, partFixeDeLAnnee: regleGarantie.partFixe * (1 + inflation) ** rang, entree };
  });

describe('invariants de l’épargne de précaution utilisable', () => {
  const premier = (entree: Entree) => simuler(entree).scenarios[0]!;

  it('désactivée, elle donne les résultats d’un ménage qui n’a rien choisi', async () => {
    await fc.assert(
      fc.property(achatsAvecPrecaution, ({ entree }) => {
        expect(simuler(entree(false))).toEqual(simuler(entree()));
      }),
    );
  });

  it('activée, elle ne change rien à un achat que l’épargne disponible permet déjà', async () => {
    let permis = 0;
    await fc.assert(
      fc.property(achatsAvecPrecaution, ({ entree }) => {
        const strict = premier(entree());
        if (!strict.faisable) return;
        permis++;
        const { faits, trajectoire, ...reste } = strict;
        const biens = faits.biens.map((b) => ({ ...b, epargnePrecaution: { montantPreleve: 0, moisReconstitution: 0 } }));
        expect(premier(entree(true))).toEqual({ ...reste, faits: { ...faits, biens }, trajectoire: trajectoire.map((p) => ({ ...p, reconstitution: 0 })) });
      }),
      { numRuns: 1000 },
    );
    expect(permis).toBeGreaterThan(50);
  });

  it('activée, elle n’est prélevée que du montant manquant, sans dépasser le solde des livrets, et jamais reconstituée au-delà', async () => {
    const preleves = { auDepart: 0, differes: 0 };
    await fc.assert(
      fc.property(achatsAvecPrecaution, ({ entree, apport, epargneDisponible, epargnePrecaution, rang }) => {
        const s = premier(entree(true));
        if (!s.faisable) return;
        const [{ achat, origineApport, epargnePrecaution: faits } = { achat: undefined, origineApport: null, epargnePrecaution: undefined }] = s.faits.biens;
        const { montantPreleve, moisReconstitution } = faits!;
        const manque = rang === 0 ? apport - epargneDisponible : achat!.fraisNotaire + achat!.fraisGarantie - origineApport!.placementsVendus;
        expect(montantPreleve).toBeCloseTo(Math.max(0, manque), 5);
        const interets = entree().hypotheses.slice(0, rang).reduce((f, h) => f * (1 + h.tauxLivret), 1);
        expect(montantPreleve).toBeLessThanOrEqual(epargnePrecaution * interets + 1e-6);
        const reconstitue = s.trajectoire.reduce((somme, p) => somme + p.reconstitution!, 0);
        if (moisReconstitution === null) expect(reconstitue).toBeLessThan(montantPreleve);
        else expect(reconstitue).toBeCloseTo(montantPreleve, 2);
        if (montantPreleve > 0) preleves[rang === 0 ? 'auDepart' : 'differes']++;
      }),
      { numRuns: 2000 },
    );
    expect(Math.min(preleves.auDepart, preleves.differes)).toBeGreaterThan(20);
  });

  it('activée, le ménage épargne chaque année autant que s’il avait eu le montant manquant', async () => {
    let compares = 0;
    await fc.assert(
      fc.property(achatsAvecPrecaution, ({ entree, apport, epargneDisponible, epargnePrecaution, rang }) => {
        if (rang > 0 || apport <= epargneDisponible) return;
        const [preleve, dote] = [premier(entree(true)), premier(entree(true, apport + epargnePrecaution))];
        if (!preleve.faisable || !dote.faisable) return;
        compares++;
        for (const [k, p] of preleve.trajectoire.entries()) expect(p.versements + p.reconstitution!).toBeCloseTo(dote.trajectoire[k]!.versements, 5);
      }),
      { numRuns: 2000 },
    );
    expect(compares).toBeGreaterThan(20);
  });
});

describe('invariants de la garantie d’un achat différé', () => {
  it('applique la règle à l’emprunt réel, qui la finance et ne dépasse jamais le prix', async () => {
    const vus = { empruntes: 0, comptants: 0 };
    await fc.assert(
      fc.property(achatsAvecPrecaution, fc.integer({ min: 0, max: 400_000 }), fc.boolean(), ({ entree, epargneDisponible, epargnePrecaution, rang, regleGarantie, partFixeDeLAnnee }, supplement, utilisable) => {
        const s = simuler(entree(utilisable, epargneDisponible + epargnePrecaution + supplement)).scenarios[0]!;
        if (rang === 0 || !s.faisable) return;
        const { prix, fraisNotaire, fraisGarantie, apport, emprunt } = s.faits.biens[0]!.achat;
        expect(emprunt).toBeCloseTo(prix + fraisNotaire + fraisGarantie - apport, 5);
        expect(emprunt).toBeLessThanOrEqual(prix + 1e-6);
        vus[emprunt > 0 ? 'empruntes' : 'comptants']++;
        expect(fraisGarantie).toBeCloseTo(emprunt > 0 ? partFixeDeLAnnee + regleGarantie.taux * emprunt : 0, 5);
      }),
      { numRuns: 1000 },
    );
    expect(Math.min(vus.empruntes, vus.comptants)).toBeGreaterThan(20);
  });
});

const retraites = fc
  .record({
    enveloppe: fc.constantFrom('pea' as const, 'compte-titres' as const, 'assurance-vie' as const),
    mode: fc.constantFrom('rente' as const, 'capital-preserve' as const),
    trancheMarginale: fc.constantFrom(0, 0.11, 0.3, 0.45),
    pensionMensuelle: fc.integer({ min: 0, max: 1_800 }),
    epargneDisponible: fc.integer({ min: 25_000, max: 300_000 }),
    epargnePrecaution: fc.integer({ min: 0, max: 34_950 }),
    budgetMensuel: fc.integer({ min: 1_300, max: 3_000 }),
    activite: fc.integer({ min: 6, max: 15 }),
    duree: fc.integer({ min: 1, max: 20 }),
    rendement: taux(-300, 1_000),
    rendementsRetraite: fc.array(taux(-4_000, 1_000), { minLength: 20, maxLength: 20 }),
    tauxLivret: taux(0, 300),
    inflation: taux(0, 400),
    hausseLoyers: taux(0, 500),
    achete: fc.boolean(),
  })
  .map((x) => {
    const { activite, duree, inflation, hausseLoyers, epargnePrecaution, achete } = x;
    const entree = (enRetraite: (k: number) => { readonly rendementPlacements: number; readonly tauxLivret: number }, supplementDePension = 0): Entree => ({
      anneeDepart: 2027,
      menage: { personnes: 1, trancheMarginale: x.trancheMarginale, budgetMensuel: x.budgetMensuel, epargne: x.epargneDisponible + epargnePrecaution, epargnePrecaution, revenusMensuels: [10_000] },
      logement: { loyerMensuel: 850, chargesMensuelles: 80 },
      biens: [{ nom: 'T3', prix: 150_000, taxeFonciere: 1_000, copropriete: 1_200, entretien: 800, assuranceHabitation: 250, fraisRevente: 0.05, grosTravaux: 500 }],
      retraite: { age: 50, ageDepart: 50 + activite, duree, pensionMensuelle: x.pensionMensuelle + supplementDePension, mode: x.mode },
      hypotheses: Array.from({ length: activite + duree }, (_, i) => ({ inflation, hausseLoyers, haussePrixImmobilier: 0.01, ...(i < activite ? { rendementPlacements: x.rendement, tauxLivret: x.tauxLivret } : enRetraite(i - activite)) })),
      baremes: BAREMES,
      scenarios: [
        {
          nom: 'Retraite',
          enveloppe: x.enveloppe,
          evenements: achete ? [{ type: 'acheter', ...GARANTIE.auDepart, annee: 2027, bien: 'T3', apport: 20_000, fraisFormalites: 0, tauxAnnuel: 0.034, dureeMois: 240, assurances: [{ taux: 0.003, quotite: 1 }] }] : [],
        },
      ],
    });
    return {
      enveloppe: x.enveloppe,
      indice: (annee: number) => (1 + inflation) ** (annee - 2027),
      variable: (supplementDePension = 0) => entree((k) => ({ rendementPlacements: x.rendementsRetraite[k]!, tauxLivret: x.tauxLivret }), supplementDePension),
      sansRendement: entree(() => ({ rendementPlacements: 0, tauxLivret: 0 })),
    };
  });

describe('invariants du déficit à la retraite', () => {
  const premier = (entree: Entree) => simuler(entree).scenarios[0]!;

  it('un scénario faisable paie le logement chaque année, sans reste à vivre négatif', async () => {
    let deficits = 0;
    await fc.assert(
      fc.property(retraites, ({ variable }) => {
        const s = premier(variable());
        if (!s.faisable) return;
        expect(s.retraite!.resteAVivre.total).toBeGreaterThanOrEqual(0);
        for (const p of s.retraite!.trajectoire) {
          expect(p.resteAVivre).toBeGreaterThanOrEqual(0);
          expect(p.pension + p.revenuPatrimoine + p.loyersNets + p.prelevementDeficitRetraite - p.coutLogement).toBeCloseTo(p.resteAVivre, 2);
          expect(p.capital.courants).toBeGreaterThanOrEqual(-1e-6);
          if (p.prelevementDeficitRetraite === 0) continue;
          deficits++;
          expect(p.resteAVivre).toBe(0);
        }
      }),
      { numRuns: 1000 },
    );
    expect(deficits).toBeGreaterThan(100);
  });

  it('sans rendement, l’épargne baisse chaque année du revenu versé et du déficit prélevé, impôt compris', async () => {
    const preleves = { placements: 0, livrets: 0 };
    await fc.assert(
      fc.property(retraites, ({ enveloppe, indice, sansRendement }) => {
        const s = premier(sansRendement);
        if (enveloppe === 'assurance-vie' || !s.faisable) return;
        for (const p of s.retraite!.trajectoire) {
          const avant = s.trajectoire.find((x) => x.annee === p.annee - 1)!.courants.liquide;
          expect(avant - p.capital.courants).toBeCloseTo(12 * indice(p.annee) * (p.revenuPatrimoine + p.prelevementDeficitRetraite), 4);
          if (p.deficitRetraite.retrait > 0) preleves.placements++;
          if (p.deficitRetraite.livrets > 0) preleves.livrets++;
        }
      }),
      { numRuns: 3000 },
    );
    expect(Math.min(preleves.placements, preleves.livrets)).toBeGreaterThan(20);
  });

  it('une pension plus haute du montant annoncé couvre l’année qui écartait le scénario', async () => {
    let ecartes = 0;
    await fc.assert(
      fc.property(retraites, ({ variable }) => {
        const s = premier(variable());
        if (s.faisable || s.raison.code !== 'deficit-retraite-non-finance') return;
        ecartes++;
        const corrige = premier(variable(s.raison.montant + 0.01));
        if (!corrige.faisable) expect(corrige.raison.annee).toBeGreaterThan(s.raison.annee);
      }),
      { numRuns: 1000 },
    );
    expect(ecartes).toBeGreaterThan(50);
  });
});
