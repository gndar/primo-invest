import { describe, expect, it } from 'vitest';
import { BAREMES } from '../src/moteur/baremes';
import { simuler, type AcheterPlusTard, type Entree, type RegimeFiscal } from '../src/moteur/simuler';

const valide: Entree = {
  anneeDepart: 2027,
  menage: { personnes: 1, trancheMarginale: 0.3, budgetMensuel: 1800, epargne: 40000, epargnePrecaution: 10000 },
  logement: { loyerMensuel: 950, chargesMensuelles: 80 },
  hypotheses: [{ rendementPlacements: 0.05, inflation: 0.02, hausseLoyers: 0.015, tauxLivret: 0.017 }],
  baremes: BAREMES,
  scenarios: [{ nom: 'Rester locataire', enveloppe: 'pea', evenements: [] }],
};

describe('saisie refusée par le moteur', () => {
  it('refuse une épargne de précaution au-delà des plafonds du Livret A et du LDDS', () => {
    expect(() => simuler({ ...valide, menage: { ...valide.menage, epargne: 100000, epargnePrecaution: 35000 } })).toThrow(
      /au-delà de 34950€, plafond du Livret A et du LDDS/,
    );
  });

  it('refuse une épargne inférieure à l’épargne de précaution', () => {
    expect(() => simuler({ ...valide, menage: { ...valide.menage, epargne: 5000 } })).toThrow(/supérieure à l’épargne/);
  });

  it('refuse une réponse autre que oui ou non sur l’épargne de précaution utilisable', () => {
    const menage = { ...valide.menage, epargnePrecautionUtilisable: 'oui' as unknown as boolean };
    expect(() => simuler({ ...valide, menage })).toThrow(/épargne de précaution utilisable/);
  });

  it('refuse un événement hors de la période simulée', () => {
    const demenager = { type: 'demenager' as const, annee: 2030, logement: valide.logement };
    expect(() => simuler({ ...valide, scenarios: [{ ...valide.scenarios[0]!, evenements: [demenager] }] })).toThrow(/événement en 2030/);
  });

  it('refuse une simulation sans barème', () => {
    expect(() => simuler({ ...valide, baremes: [] })).toThrow(/Aucun barème/);
  });

  it('applique le barème le plus récent', () => {
    const ancien = { ...BAREMES[0]!, anneeApplication: 2020, prelevementsSociauxPlacements: { valeur: 0.5, reference: 'test' } };
    expect(simuler({ ...valide, baremes: [...BAREMES, ancien] })).toEqual(simuler(valide));
  });
});

const bien = { nom: 'T3', prix: 200000, taxeFonciere: 1000, copropriete: 1200, entretien: 800, assuranceHabitation: 250, fraisRevente: 0.05, grosTravaux: 0 };
const acheter = {
  type: 'acheter' as const,
  annee: 2027,
  bien: 'T3',
  apport: 25000,
  fraisGarantie: 2000,
  fraisFormalites: 0,
  tauxAnnuel: 0.034,
  dureeMois: 300,
  assurances: [{ taux: 0.003, quotite: 1 }],
};
const acheterPlusTard = (annee: number): AcheterPlusTard => ({
  type: 'acheter',
  annee,
  bien: 'T3',
  regleGarantie: { partFixe: 650, taux: 0.01 },
  fraisFormalites: 0,
  tauxAnnuel: 0.034,
  dureeMois: 300,
  assurances: [{ taux: 0.003, quotite: 1 }],
});
const acheteur: Entree = {
  ...valide,
  menage: { ...valide.menage, revenusMensuels: [4000] },
  biens: [bien],
  hypotheses: [{ ...valide.hypotheses[0]!, haussePrixImmobilier: 0.02 }],
  scenarios: [{ nom: 'Acheter et y vivre', enveloppe: 'pea', evenements: [acheter] }],
};
const avecAchat = (modif: Partial<typeof acheter>, entree: Partial<Entree> = {}): Entree => ({
  ...acheteur,
  ...entree,
  scenarios: [{ nom: 'Acheter et y vivre', enveloppe: 'pea', evenements: [{ ...acheter, ...modif }] }],
});

describe('achat de la résidence principale', () => {
  it('compte droits de mutation, émolument du notaire avec TVA et contribution de sécurité immobilière', () => {
    const [scenario] = simuler(acheteur).scenarios;
    expect(scenario?.faisable && scenario.faits.biens[0]?.achat.fraisNotaire).toBeCloseTo(11613.3 + 1995.25 * 1.2 + 200, 2);
  });

  it('refuse un apport saisi pour un achat différé', () => {
    const entree = { ...acheteur, hypotheses: [acheteur.hypotheses[0]!, acheteur.hypotheses[0]!] };
    expect(() => simuler({ ...entree, scenarios: [{ nom: 'Louer puis acheter', enveloppe: 'pea', evenements: [{ ...acheter, annee: 2028 }] }] })).toThrow(
      /apport saisi pour un achat différé/,
    );
  });

  it.each<[string, number, Record<string, unknown>, RegExp]>([
    ['un montant de garantie pour un achat différé', 2028, { fraisGarantie: 2000 }, /montant de garantie pour un achat différé, une règle est attendue/],
    ['un achat différé sans règle de garantie', 2028, { regleGarantie: undefined }, /règle de garantie manquante pour un achat différé/],
    ['une part fixe négative', 2028, { regleGarantie: { partFixe: -1, taux: 0.01 } }, /part fixe de la garantie -1/],
    ['un taux de garantie de 100%', 2028, { regleGarantie: { partFixe: 650, taux: 1 } }, /taux de garantie 1 hors de \[0, 1\[/],
    ['une règle de garantie pour un achat l’année de départ', 2027, { apport: 25000, fraisGarantie: 2000 }, /règle de garantie pour un achat en 2027, un montant est attendu/],
    ['un achat l’année de départ sans frais de garantie', 2027, { apport: 25000, regleGarantie: undefined }, /frais de garantie undefined/],
  ])('refuse %s', (_, annee, modif, message) => {
    const h = acheteur.hypotheses[0]!;
    const achat = { ...acheterPlusTard(annee), ...modif } as unknown as AcheterPlusTard;
    expect(() => simuler({ ...acheteur, hypotheses: [h, h, h], scenarios: [{ nom: 'Louer puis acheter', enveloppe: 'pea', evenements: [achat] }] })).toThrow(message);
  });

  it('refuse un achat hors de la période d’activité', () => {
    expect(() => simuler({ ...acheteur, scenarios: [{ nom: 'Louer puis acheter', enveloppe: 'pea', evenements: [acheterPlusTard(2028)] }] })).toThrow(/acheter en 2028, hors de 2027-2027/);
  });

  it('refuse un bien inconnu', () => {
    expect(() => simuler(avecAchat({ bien: 'Maison' }))).toThrow(/bien « Maison » inconnu/);
  });

  it('refuse un ménage sans revenu par personne', () => {
    expect(() => simuler(avecAchat({}, { menage: valide.menage }))).toThrow(/un revenu mensuel par personne/);
  });

  it('refuse une assurance emprunteur manquante pour une personne du ménage', () => {
    const couple = { ...valide.menage, personnes: 2 as const, revenusMensuels: [2000, 2000] };
    expect(() => simuler(avecAchat({}, { menage: couple }))).toThrow(/une assurance emprunteur par personne/);
  });

  it('refuse un apport supérieur au coût de l’achat', () => {
    expect(() => simuler(avecAchat({ apport: 300000 }, { menage: { ...acheteur.menage, epargne: 400000 } }))).toThrow(
      /apport supérieur au coût de l’achat/,
    );
  });

  it('refuse un achat sans hausse des prix immobiliers', () => {
    expect(() => simuler(avecAchat({}, { hypotheses: valide.hypotheses }))).toThrow(/hausse des prix immobiliers manquante/);
  });

  it('refuse le déménagement d’un propriétaire occupant qui ne met pas sa résidence principale en location', () => {
    const entree = { ...acheteur, hypotheses: [acheteur.hypotheses[0]!, acheteur.hypotheses[0]!] };
    const demenager = { type: 'demenager' as const, annee: 2028, logement: valide.logement };
    expect(() => simuler({ ...entree, scenarios: [{ ...entree.scenarios[0]!, evenements: [acheter, demenager] }] })).toThrow(
      /déménagement en 2028 sans mise en location de la résidence principale/,
    );
  });
});

const louer = {
  type: 'mettre-en-location' as const,
  annee: 2027,
  bien: 'T3',
  loyerMensuel: 900,
  chargesRecuperables: 600,
  vacance: 0.04,
  gestion: 0.07,
  assuranceProprietaire: 150,
  rotation: { annees: 3, frais: 600 },
};
const avecLocation = (modif: Partial<typeof louer> | Record<string, unknown>, evenements: Entree['scenarios'][number]['evenements'] = [acheter]): Entree => ({
  ...acheteur,
  scenarios: [{ nom: 'Locataire + bien locatif', enveloppe: 'pea', evenements: [...evenements, { ...louer, ...modif } as typeof louer] }],
});

describe('bien locatif en location nue', () => {
  it('refuse une mise en location sans achat', () => {
    expect(() => simuler(avecLocation({}, []))).toThrow(/mise en location sans achat/);
  });

  it('refuse la mise en location d’un autre bien que celui acheté', () => {
    expect(() => simuler(avecLocation({ bien: 'Maison' }))).toThrow(/mise en location de « Maison », bien non acheté/);
  });

  it('refuse la mise en location de la résidence principale sans déménagement', () => {
    const entree = { ...avecLocation({ annee: 2028 }), hypotheses: [acheteur.hypotheses[0]!, acheteur.hypotheses[0]!] };
    expect(() => simuler(entree)).toThrow(/mise en location de la résidence principale sans déménagement ni achat d’une autre résidence principale la même année/);
  });

  it('refuse une vacance ou une gestion hors de [0, 1[', () => {
    expect(() => simuler(avecLocation({ vacance: 1 }))).toThrow(/vacance 1 hors de \[0, 1\[/);
    expect(() => simuler(avecLocation({ gestion: -0.1 }))).toThrow(/gestion -0.1 hors de \[0, 1\[/);
  });

  it('refuse des charges récupérables supérieures à la copropriété', () => {
    expect(() => simuler(avecLocation({ chargesRecuperables: 1500 }))).toThrow(/charges récupérables supérieures à la copropriété/);
  });

  it('refuse un bail de durée nulle', () => {
    expect(() => simuler(avecLocation({ rotation: { annees: 0, frais: 600 } }))).toThrow(/bail de 0 ans/);
  });

  it('refuse un régime fiscal inconnu', () => {
    expect(() => simuler(avecLocation({ regime: 'pinel' }))).toThrow(/régime fiscal « pinel » inconnu/);
  });

  it('refuse un régime meublé pour un bien sans les données de la location meublée', () => {
    expect(() => simuler(avecLocation({ regime: 'lmnp-reel' }))).toThrow(/régime fiscal « lmnp-reel » sans les données de la location meublée/);
  });

  it('accepte le déménagement du ménage locataire', () => {
    const entree = avecLocation({});
    const deuxAns = { ...entree, hypotheses: [entree.hypotheses[0]!, entree.hypotheses[0]!] };
    const demenager = { type: 'demenager' as const, annee: 2028, logement: valide.logement };
    const [scenario] = simuler({ ...deuxAns, scenarios: [{ ...deuxAns.scenarios[0]!, evenements: [...deuxAns.scenarios[0]!.evenements, demenager] }] }).scenarios;
    expect(scenario?.faisable).toBe(true);
  });

  it('retient le régime forcé', () => {
    const [scenario] = simuler(avecLocation({ regime: 'micro-foncier' })).scenarios;
    expect(scenario?.faisable && scenario.faits.biens[0]?.location?.regime).toBe('micro-foncier');
  });

  it('compte les loyers nets d’un bien locatif conservé à la retraite', () => {
    const entree = avecLocation({});
    const avecRetraite = { ...entree, retraite: { age: 55, ageDepart: 62, duree: 3, pensionMensuelle: 1400, mode: 'rente' as const }, hypotheses: Array.from({ length: 10 }, () => entree.hypotheses[0]!) };
    const [scenario] = simuler(avecRetraite).scenarios;
    expect(scenario?.faisable && scenario.retraite?.resteAVivre.loyersNets).not.toBe(0);
    expect(scenario?.faisable && scenario.trajectoire.at(-1)?.location).toBeDefined();
  });
});

const meublee = { mobilier: 5000, dureeMobilier: 7, partTerrain: 0.15, tourisme: false, cfe: 0 };
const studio = { ...bien, nom: 'Studio', prix: 120000 };
const acheterStudio = { ...acheter, bien: 'Studio', apport: 15000 };
const louerStudio = { ...louer, bien: 'Studio', loyerMensuel: 650 };
const meubles = (evenements: Entree['scenarios'][number]['evenements']): Entree => ({
  ...acheteur,
  menage: { ...acheteur.menage, epargne: 60000, revenusMensuels: [6000] },
  biens: [bien, studio, { ...studio, nom: 'Garage' }, { ...studio, nom: 'Parking' }],
  scenarios: [{ nom: 'Locataire + biens meublés', enveloppe: 'pea', evenements }],
});

describe('biens locatifs en location meublée', () => {
  it('simule deux biens meublés dans le même foyer', () => {
    const [scenario] = simuler(meubles([acheter, { ...louer, meublee }, acheterStudio, { ...louerStudio, meublee }])).scenarios;
    expect(scenario?.faisable && scenario.faits.biens.map((b) => b.bien)).toEqual(['T3', 'Studio']);
  });

  it('retient le régime le plus avantageux parmi la location nue et la location meublée d’un bien', () => {
    const final = (regime?: RegimeFiscal) => {
      const [s] = simuler(meubles([acheter, { ...louer, meublee, ...(regime ? { regime } : {}) }])).scenarios;
      return s?.faisable ? { regime: s.faits.biens[0]?.location?.regime, valeur: s.trajectoire.at(-1)!.courants.netLiquidable } : null;
    };
    const forces = (['micro-foncier', 'reel-foncier', 'micro-bic', 'lmnp-reel'] as const).map((r) => final(r)!);
    const meilleur = forces.reduce((m, f) => (f.valeur > m.valeur ? f : m));
    expect(final()).toEqual(meilleur);
  });

  it('départage une égalité au centime par le moins de biens au réel, pas par l’ordre de simulation (ADR 0016)', () => {
    const sansRevenu = { ...louer, loyerMensuel: 0, chargesRecuperables: 0, gestion: 0, assuranceProprietaire: 0, rotation: { annees: 3, frais: 0 } };
    const gratuit = { ...bien, taxeFonciere: 0, copropriete: 0, entretien: 0 };
    const entree = meubles([acheter, { ...sansRevenu, meublee: { ...meublee, mobilier: 0 } }, acheterStudio, { ...sansRevenu, bien: 'Studio', regime: 'reel-foncier' }]);
    const [scenario] = simuler({ ...entree, menage: { ...entree.menage, trancheMarginale: 0, budgetMensuel: 6000, revenusMensuels: [20000] }, biens: [gratuit, { ...gratuit, nom: 'Studio', prix: 120000 }] }).scenarios;
    expect(scenario?.faisable && scenario.faits.biens.map((b) => b.location?.regime)).toEqual(['micro-bic', 'reel-foncier']);
  });

  it('retient la location nue forcée d’un bien qui porte les données du meublé', () => {
    const [scenario] = simuler(meubles([acheter, { ...louer, meublee, regime: 'micro-foncier' }])).scenarios;
    expect(scenario?.faisable && scenario.faits.biens[0]?.location?.regime).toBe('micro-foncier');
  });

  it('refuse deux régimes différents pour les biens meublés du ménage', () => {
    const evenements = [acheter, { ...louer, meublee, regime: 'micro-bic' as const }, acheterStudio, { ...louerStudio, meublee, regime: 'lmnp-reel' as const }];
    expect(() => simuler(meubles(evenements))).toThrow(/deux régimes fiscaux différents pour les biens loués meublés du ménage/);
  });

  it('impose séparément un bien loué nu et un bien loué meublé du même ménage', () => {
    const [scenario] = simuler(meubles([acheter, { ...louer, meublee, regime: 'lmnp-reel' }, acheterStudio, { ...louerStudio, regime: 'micro-foncier' }])).scenarios;
    if (!scenario?.faisable) throw new Error('infaisable');
    expect(scenario.faits.biens.map((b) => b.location?.regime)).toEqual(['lmnp-reel', 'micro-foncier']);
    expect(Object.keys(scenario.trajectoire.at(-1)?.location ?? {}).sort()).toEqual(['impotRevente', 'meublee', 'nue']);
  });

  it('refuse le statut de loueur en meublé professionnel', () => {
    const entree = meubles([acheter, { ...louer, loyerMensuel: 2500, meublee, regime: 'micro-bic' }]);
    const [scenario] = simuler({ ...entree, menage: { ...entree.menage, revenusMensuels: [1500] } }).scenarios;
    expect(scenario).toMatchObject({ faisable: false, raison: { code: 'statut-lmp', annee: 2027 } });
  });

  it('refuse deux biens occupés en même temps par le ménage', () => {
    expect(() => simuler(meubles([acheter, acheterStudio]))).toThrow(/achat de « Studio » en 2027 pendant l’occupation de « T3 »/);
  });

  it('refuse plus de trois biens', () => {
    const evenements = ['T3', 'Studio', 'Garage', 'Parking'].flatMap((b) => [{ ...acheterStudio, bien: b }, { ...louerStudio, bien: b, meublee }]);
    expect(() => simuler(meubles(evenements))).toThrow(/3 biens au plus/);
  });

  it('refuse une cotisation foncière absente ou négative', () => {
    const sansCfe = { ...meublee, cfe: undefined } as unknown as typeof meublee;
    expect(() => simuler(meubles([acheter, { ...louer, meublee: sansCfe }]))).toThrow(/cotisation foncière des entreprises manquante/);
    expect(() => simuler(meubles([acheter, { ...louer, meublee: { ...meublee, cfe: -1 } }]))).toThrow(/cotisation foncière des entreprises -1/);
  });

  it('refuse un mobilier, une durée d’amortissement ou une part du terrain invalides', () => {
    expect(() => simuler(meubles([acheter, { ...louer, meublee: { ...meublee, mobilier: -1 } }]))).toThrow(/mobilier -1/);
    expect(() => simuler(meubles([acheter, { ...louer, meublee: { ...meublee, dureeMobilier: 0 } }]))).toThrow(/mobilier sur 0 ans/);
    expect(() => simuler(meubles([acheter, { ...louer, meublee: { ...meublee, partTerrain: 1 } }]))).toThrow(/part du terrain 1 hors de \[0, 1\[/);
  });
});

const retraite = { age: 55, ageDepart: 62, duree: 3, pensionMensuelle: 1400, mode: 'rente' as const };
const retraitable: Entree = { ...valide, retraite, hypotheses: Array.from({ length: 10 }, () => valide.hypotheses[0]!) };

describe('retraite refusée par le moteur', () => {
  it('refuse des hypothèses qui ne couvrent pas exactement l’activité et la retraite', () => {
    expect(() => simuler({ ...retraitable, hypotheses: retraitable.hypotheses.slice(1) })).toThrow(/9 années d’hypothèses, 10 attendues/);
  });

  it('refuse un départ à la retraite qui ne suit pas l’âge', () => {
    expect(() => simuler({ ...retraitable, retraite: { ...retraite, ageDepart: 55, duree: 10 } })).toThrow(/doit dépasser l’âge 55/);
  });

  it('refuse une retraite moins de 5 ans après l’ouverture du PEA', () => {
    expect(() => simuler({ ...retraitable, retraite: { ...retraite, age: 58, duree: 6 } })).toThrow(/moins de 5 ans après l’ouverture du PEA/);
  });

  it('accepte la même retraite en assurance vie', () => {
    const scenarios = [{ nom: 'Rester locataire', enveloppe: 'assurance-vie' as const, evenements: [] }];
    expect(() => simuler({ ...retraitable, scenarios, retraite: { ...retraite, age: 58, duree: 6 } })).not.toThrow();
  });

  it('refuse une durée de retraite nulle', () => {
    expect(() => simuler({ ...retraitable, retraite: { ...retraite, duree: 0 }, hypotheses: retraitable.hypotheses.slice(3) })).toThrow(/au moins un an/);
  });
});

describe('retraite', () => {
  it('prolonge la trajectoire du patrimoine pendant la retraite, sans rupture avec le capital restant', () => {
    const [scenario] = simuler(retraitable).scenarios;
    if (!scenario?.faisable) throw new Error('infaisable');
    expect(scenario.trajectoire.map((p) => p.annee)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036]);
    expect(scenario.retraite?.trajectoire.map((p) => p.annee)).toEqual([2034, 2035, 2036]);
    const pendant = scenario.trajectoire.slice(7);
    expect(pendant.map((p) => p.versements)).toEqual([0, 0, 0]);
    expect(pendant.map((p) => p.courants.liquide)).toEqual(scenario.retraite?.trajectoire.map((p) => p.capital.courants));
    expect(pendant.map((p) => p.constants.netLiquidable)).toEqual(scenario.retraite?.trajectoire.map((p) => p.capital.constants));
  });

  it('cumule les impôts payés\u202f: rien pendant l’activité du locataire, puis l’impôt des retraits', () => {
    const [scenario] = simuler(retraitable).scenarios;
    if (!scenario?.faisable) throw new Error('infaisable');
    expect(scenario.trajectoire.slice(0, 7).map((p) => p.impotsPayes.courants)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    const retraits = scenario.retraite?.trajectoire.map((p) => p.impots) ?? [];
    expect(scenario.trajectoire.at(-1)?.impotsPayes.courants).toBeCloseTo(retraits.reduce((s, v) => s + v, 0), 6);
  });

  it('ne calcule pas de retraite sans saisie de retraite', () => {
    const [scenario] = simuler(valide).scenarios;
    expect(scenario?.faisable && scenario.retraite).toBeNull();
  });
});

describe('déménagement d’un propriétaire', () => {
  const troisAns = { ...acheteur, hypotheses: [0, 1, 2].map(() => acheteur.hypotheses[0]!) };
  const partir = { type: 'demenager' as const, annee: 2028, logement: valide.logement };
  const revenir = { type: 'demenager' as const, annee: 2029, bien: 'T3' };
  const scenario = (evenements: Entree['scenarios'][number]['evenements']): Entree => ({
    ...troisAns,
    scenarios: [{ nom: 'Acheter puis louer', enveloppe: 'pea', evenements }],
  });

  it('refuse la location meublée d’une ancienne résidence principale', () => {
    const meublee = { mobilier: 5000, dureeMobilier: 7, partTerrain: 0.15, tourisme: false, cfe: 0 };
    expect(() => simuler(scenario([acheter, partir, { ...louer, annee: 2028, meublee }]))).toThrow(/location meublée d’une ancienne résidence principale/);
  });

  it('refuse deux déménagements la même année', () => {
    expect(() => simuler(scenario([partir, partir]))).toThrow(/deux déménagements la même année/);
  });

  it('refuse un retour dans une résidence principale qui n’est pas louée', () => {
    expect(() => simuler(scenario([acheter, revenir]))).toThrow(/retour dans un bien qui n’est pas une résidence principale louée/);
  });

  it('refuse un déménagement l’année d’un achat différé', () => {
    expect(() => simuler(scenario([acheterPlusTard(2028), partir]))).toThrow(/déménagement l’année de l’achat/);
  });

  it('refuse un retour après l’année de la retraite', () => {
    const retraite = { age: 62, ageDepart: 63, duree: 1, pensionMensuelle: 1500, mode: 'rente' as const };
    const evenements = [acheter, partir, { ...louer, annee: 2028 }, { ...revenir, annee: 2029 }];
    expect(() => simuler({ ...scenario(evenements), retraite, scenarios: [{ nom: 'Acheter puis louer', enveloppe: 'assurance-vie', evenements }] })).toThrow(/retour en 2029, après l’année de la retraite/);
  });

  it('garde louée pendant la retraite une résidence principale sans retour, comme un bien locatif', () => {
    const retraite = { age: 62, ageDepart: 64, duree: 1, pensionMensuelle: 1500, mode: 'rente' as const };
    const [resultat] = simuler({ ...scenario([acheter, partir, { ...louer, annee: 2028 }]), retraite, scenarios: [{ nom: 'Acheter puis louer', enveloppe: 'assurance-vie', evenements: [acheter, partir, { ...louer, annee: 2028 }] }] }).scenarios;
    if (!resultat?.faisable) throw new Error('infaisable');
    expect(resultat.retraite?.resteAVivre.loyersNets).not.toBe(0);
    expect(resultat.trajectoire.at(-1)?.location?.nue).toBeDefined();
  });

  it('refuse un PEA rouvert par un achat différé moins de cinq ans avant la retraite', () => {
    const retraite = { age: 55, ageDepart: 57, duree: 1, pensionMensuelle: 1500, mode: 'rente' as const };
    expect(() => simuler({ ...scenario([acheterPlusTard(2028)]), retraite })).toThrow(/moins de 5 ans après un achat différé ou une revente avec un PEA/);
  });
});

describe('scénarios chaînés', () => {
  const grand = { ...bien, nom: 'T4', prix: 260000 };
  const cinqAns = { ...acheteur, biens: [bien, grand], hypotheses: [0, 1, 2, 3, 4].map(() => acheteur.hypotheses[0]!) };
  const revendre = { type: 'revendre' as const, annee: 2030, bien: 'T3' };
  const racheter = { ...acheterPlusTard(2030), bien: 'T4' };
  const redevenirLocataire = { type: 'demenager' as const, annee: 2030, logement: valide.logement };
  const scenario = (evenements: Entree['scenarios'][number]['evenements']): Entree => ({ ...cinqAns, scenarios: [{ nom: 'Racheter', enveloppe: 'pea', evenements }] });

  it('revend la résidence principale et rachète un bien plus cher la même année', () => {
    const [resultat] = simuler(scenario([acheter, revendre, racheter])).scenarios;
    if (!resultat?.faisable) throw new Error('infaisable');
    expect(resultat.faits.biens.map((b) => b.bien)).toEqual(['T3', 'T4']);
    expect(resultat.trajectoire.at(-1)?.courants.immobilier).toBeGreaterThan(0);
  });

  it('refuse une revente sans rachat ni déménagement la même année', () => {
    const refus = /revente de « T3 » en 2030 sans rachat d’une résidence principale ni déménagement vers un logement loué la même année/;
    expect(() => simuler(scenario([acheter, revendre]))).toThrow(refus);
    expect(() => simuler(scenario([acheter, revendre, { ...redevenirLocataire, annee: 2031 }]))).toThrow(refus);
  });

  it('revend la résidence principale et loue un logement la même année', () => {
    const [resultat] = simuler(scenario([acheter, revendre, redevenirLocataire])).scenarios;
    if (!resultat?.faisable) throw new Error('infaisable');
    expect(resultat.trajectoire.map((p) => p.courants.immobilier > 0)).toEqual([true, true, true, false, false]);
  });

  describe('dont le produit ne rembourse pas le prêt', () => {
    const effondrement = (annees: number) => Array.from({ length: annees }, (_, i) => ({ ...acheteur.hypotheses[0]!, rendementPlacements: 0.1, haussePrixImmobilier: i === 2 ? -0.4 : 0 }));
    const vendre = (epargne: number, enveloppe: 'pea' | 'assurance-vie' = 'pea'): Entree => ({
      ...cinqAns,
      menage: { ...cinqAns.menage, budgetMensuel: 2000, epargne },
      hypotheses: effondrement(5),
      scenarios: [{ nom: 'Redevenir locataire', enveloppe, evenements: [acheter, revendre, redevenirLocataire] }],
    });

    it('vend tous les placements, paie l’impôt sur leurs gains et place le reste', () => {
      const [resultat] = simuler(vendre(200000)).scenarios;
      if (!resultat?.faisable) throw new Error('infaisable');
      const [avant, apres] = [2029, 2030].map((annee) => resultat.trajectoire.find((p) => p.annee === annee)!);
      expect(avant!.courants.immobilier).toBeLessThan(0);
      expect(avant!.impotsPayes.courants).toBe(0);
      expect(apres!.impotsPayes.courants).toBeCloseTo(avant!.impots, 6);
      expect(apres!.versements).toBeLessThan(12 * 2000 * 1.02 ** 3);
    });
  });

  it('refuse avec un PEA une revente moins de cinq ans avant la retraite, quel que soit son produit', () => {
    const retraite = { age: 58, ageDepart: 64, duree: 1, pensionMensuelle: 1500, mode: 'rente' as const };
    const versLaRetraite = (hausse: number, enveloppe: 'pea' | 'assurance-vie'): Entree => ({
      ...cinqAns,
      menage: { ...cinqAns.menage, budgetMensuel: 2000, epargne: 200000 },
      hypotheses: Array.from({ length: 7 }, () => ({ ...acheteur.hypotheses[0]!, haussePrixImmobilier: hausse })),
      retraite,
      scenarios: [{ nom: 'Redevenir locataire', enveloppe, evenements: [acheter, revendre, redevenirLocataire] }],
    });
    for (const hausse of [-0.15, 0.02]) {
      expect(() => simuler(versLaRetraite(hausse, 'pea'))).toThrow(/moins de 5 ans après un achat différé ou une revente avec un PEA/);
      expect(simuler(versLaRetraite(hausse, 'assurance-vie')).scenarios[0]?.faisable).toBe(true);
    }
  });

  it('refuse un rachat de résidence une année qui suit une revente sans rachat', () => {
    expect(() => simuler(scenario([acheter, revendre, redevenirLocataire, { ...racheter, annee: 2031 }]))).toThrow(/achat de « T4 » en 2031, après une revente sans rachat/);
  });

  it('refuse un achat locatif l’année d’une revente sans rachat', () => {
    expect(() => simuler(scenario([acheter, revendre, redevenirLocataire, racheter, { ...louer, bien: 'T4', annee: 2030 }]))).toThrow(/achat de « T4 » en 2030, l’année d’une revente sans rachat/);
  });

  it('refuse la revente d’un bien loué', () => {
    const partir = { type: 'demenager' as const, annee: 2028, logement: valide.logement };
    expect(() => simuler(scenario([acheter, partir, { ...louer, annee: 2028 }, revendre, racheter]))).toThrow(/revente de « T3 » en 2030, bien qui n’est pas la résidence occupée/);
  });

  it('refuse un événement sur un bien revendu', () => {
    expect(() => simuler(scenario([acheter, revendre, racheter, { ...louer, annee: 2031 }]))).toThrow(/événement concernant « T3 » après sa revente/);
  });

  it('refuse l’achat d’une seconde résidence pendant l’occupation de la première', () => {
    expect(() => simuler(scenario([acheter, racheter]))).toThrow(/achat de « T4 » en 2030 pendant l’occupation de « T3 »/);
  });

  describe('qui gardent la résidence principale en location et en achètent une autre', () => {
    const garder = { ...louer, annee: 2030 };
    const partir = { type: 'demenager' as const, annee: 2031, logement: valide.logement };
    const revenir = { type: 'demenager' as const, annee: 2031, bien: 'T3' };

    it('accepte les deux événements la même année, dans n’importe quel ordre', () => {
      const aise = (evenements: Entree['scenarios'][number]['evenements']): Entree => ({ ...scenario(evenements), menage: { ...cinqAns.menage, budgetMensuel: 3500, revenusMensuels: [8000] } });
      const [resultat] = simuler(aise([acheter, garder, racheter])).scenarios;
      if (!resultat?.faisable) throw new Error('infaisable');
      expect(resultat.faits.biens.map((b) => [b.bien, b.location !== null])).toEqual([['T3', true], ['T4', false]]);
      expect(simuler(aise([racheter, garder, acheter])).scenarios[0]).toMatchObject({ faits: { biens: resultat.faits.biens }, trajectoire: resultat.trajectoire });
    });

    it.each([
      ['une mise en location un an avant l’achat', [acheter, { ...garder, annee: 2029 }, racheter], /mise en location de la résidence principale sans déménagement ni achat d’une autre résidence principale la même année/],
      ['une mise en location un an après l’achat', [acheter, racheter, { ...garder, annee: 2031 }], /achat de « T4 » en 2030 pendant l’occupation de « T3 »/],
      ['l’achat d’un bien locatif au lieu d’une résidence', [acheter, garder, racheter, { ...garder, bien: 'T4' }], /mise en location de la résidence principale sans déménagement ni achat d’une autre résidence principale la même année/],
      ['un déménagement la même année', [acheter, garder, racheter, { ...partir, annee: 2030 }], /déménagement l’année de l’achat de la résidence principale/],
      ['un retour dans le logement gardé pendant l’occupation du second', [acheter, garder, racheter, revenir], /déménagement en 2031 sans mise en location de la résidence principale/],
      ['la revente du logement gardé', [acheter, garder, racheter, { ...revendre, annee: 2031 }], /revente de « T3 » en 2031, bien qui n’est pas la résidence occupée/],
    ])('refuse %s', (_, evenements, message) => {
      expect(() => simuler(scenario(evenements))).toThrow(message);
    });
  });

  it('refuse un achat différé loué meublé', () => {
    const meublee = { mobilier: 5000, dureeMobilier: 7, partTerrain: 0.15, tourisme: false, cfe: 0 };
    expect(() => simuler(scenario([racheter, { ...louer, bien: 'T4', annee: 2030, meublee }]))).toThrow(/achat différé d’un bien loué meublé/);
  });

  it('compte le prêt de la résidence principale dans le taux d’endettement d’un achat locatif différé', () => {
    const studio = { ...bien, nom: 'Studio', prix: 120000 };
    const entree = { ...scenario([acheter, { ...acheterPlusTard(2029), bien: 'Studio' }, { ...louer, bien: 'Studio', annee: 2029 }]), biens: [bien, studio] };
    const [seul] = simuler({ ...entree, scenarios: [{ nom: 'Locatif seul', enveloppe: 'pea', evenements: [{ ...acheterPlusTard(2029), bien: 'Studio' }, { ...louer, bien: 'Studio', annee: 2029 }] }] }).scenarios;
    const [apres] = simuler(entree).scenarios;
    if (!seul?.faisable || !apres?.faisable) throw new Error('infaisable');
    const taux = (r: typeof seul) => r.faits.biens.find((b) => b.bien === 'Studio')!.achat.tauxEndettement;
    expect(taux(apres) - taux(seul)).toBeGreaterThan(0.1);
  });
});

describe('logement équivalent entre scénarios', () => {
  const deuxAns = { ...acheteur, hypotheses: [0, 1].map(() => acheteur.hypotheses[0]!) };
  const locataire = { nom: 'Rester locataire', enveloppe: 'pea' as const, evenements: [] };
  const proprietaire = { nom: 'Acheter et y vivre', enveloppe: 'pea' as const, evenements: [acheter] };

  it('accepte un propriétaire occupant dont le bien équivaut au logement loué', () => {
    const entree = { ...deuxAns, biens: [{ ...bien, logementEquivalent: valide.logement }], scenarios: [locataire, proprietaire] };
    expect(simuler(entree).scenarios.every((s) => s.faisable)).toBe(true);
  });

  it('refuse un bien occupé sans logement équivalent face à un locataire', () => {
    expect(() => simuler({ ...deuxAns, scenarios: [locataire, proprietaire] })).toThrow(
      /logement non équivalent en 2027 : « Rester locataire » loue 950€ \+ 80€ de charges, « Acheter et y vivre » occupe « T3 », sans logement équivalent/,
    );
  });

  it('refuse un déménagement qui ne s’applique pas à tous les scénarios', () => {
    const partir = { type: 'demenager' as const, annee: 2028, logement: { loyerMensuel: 1200, chargesMensuelles: 90 } };
    const entree = { ...deuxAns, biens: [{ ...bien, logementEquivalent: valide.logement }], scenarios: [{ ...locataire, evenements: [partir] }, proprietaire] };
    expect(() => simuler(entree)).toThrow(/logement non équivalent en 2028 : « Rester locataire » loue 1200€ \+ 90€ de charges, « Acheter et y vivre » occupe « T3 », équivalent à 950€ \+ 80€ de charges/);
  });
});
