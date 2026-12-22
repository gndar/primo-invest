import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { champsDe } from '../src/saisie/champs';
import { ajouterLocatif, biensLocatifs, type Saisie, type Valeur } from '../src/saisie/saisie';
import type { RaisonInfaisabilite } from '../src/moteur/simuler';
import type { Cible } from '../src/saisie/cibles';
import { calculer, type Simulation } from '../src/saisie/simulation';
import { verifier } from '../src/saisie/verifier';
import { hypothesesNonValides, nonProposes, signalements } from '../src/synthese/donnees';
import { ecrire, SAISIE_COMPLETE, SAISIE_DEUX_PRETS, SAISIE_ESSENTIELLE, simulationDe, simulations } from './exemples';

const tout = (s: Saisie) => simulations(s, 2027);
const jeReste = (s: Saisie) => simulationDe(s, 2027);

const ecartes = (s: Saisie) => tout(s).flatMap(nonProposes);

describe('champ à remplir pour qu’un scénario soit proposé', () => {
  it.each([
    ['Retraite trop proche pour un achat différé', ecrire(SAISIE_ESSENTIELLE, 'menage.age', 58), 'menage.departALaRetraite'],
    ['Loyers au-delà du plafond du micro-foncier', ecrire(ecrire(SAISIE_COMPLETE, 'locatifs.0.loyer', 1310), 'locatifs.0.regime', 'micro-foncier'), 'locatifs.0.regime'],
    ['Achat différé possible seulement en location nue', ecrire(SAISIE_COMPLETE, 'locatifs.0.regime', 'lmnp-reel'), 'locatifs.0.regime'],
  ])('%s', (raison, saisie, attendu) => {
    const cible = ecartes(saisie).find((g) => g.raison === raison)?.cible;
    expect(cible?.champ).toBe(attendu);
    expect(champsDe(saisie).find((c) => c.id === attendu)?.onglet).toBe(cible?.onglet);
  });

  it('demande d’ajouter un bien quand aucun bien locatif n’est saisi', () => {
    expect(ecartes(SAISIE_ESSENTIELLE).find((g) => g.raison === 'Aucun bien locatif saisi')).toEqual({
      raison: 'Aucun bien locatif saisi',
      cible: { onglet: 'locatifs', champ: 'locatifs.ajout' },
    });
  });
});

const modifier = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) => Object.entries(valeurs).reduce((x, [id, v]) => ecrire(x, id, v), s);

const DEUX_LOCATIFS = ajouterLocatif(SAISIE_COMPLETE, { ...biensLocatifs(SAISIE_COMPLETE)[0], nom: 'Deux-pièces' });
const TROP_CHER = { prix: 500000, apport: 45000 };
const enTropCher = (rang: number) => ({ [`locatifs.${rang}.prix`]: TROP_CHER.prix, [`locatifs.${rang}.apport`]: TROP_CHER.apport });

const lignes = (s: Saisie) => tout(s).flatMap(hypothesesNonValides).map(({ raison, cible }) => [raison, cible.champ]);

describe('champ à corriger pour qu’un scénario soit calculable', () => {
  it.each<[RegExp, Readonly<Record<string, Valeur>>, Cible['champ']]>([
    [/^En 2027, votre logement dépasse votre budget de [\d\u202f]+€ par mois$/, { 'menage.budget': 300 }, 'menage.budget'],
    [/^En 2027, « Studio » vous fait dépasser votre budget de [\d\u202f]+€ par mois$/, { 'menage.budget': 1900, 'locatifs.0.loyer': 100 }, 'locatifs.0.prix'],
    [/^En 2035, votre résidence principale mise en location vous fait dépasser votre budget de [\d\u202f]+€ par mois$/, { 'menage.budget': 1900 }, 'logementAAcquerir.prix'],
    [/^En 2030, votre épargne disponible ne couvrira pas les frais d’achat\u202f: il manquera \d+k€$/, { 'logementAAcquerir.prix': 2000000 }, 'logementAAcquerir.prix'],
    [/^Votre apport dépasse votre épargne disponible de 5k€$/, { 'logementAAcquerir.apport': 50000 }, 'logementAAcquerir.apport'],
    [/^Votre apport ne couvre pas les frais d’achat\u202f: il manque \d+k€$/, { 'logementAAcquerir.apport': 5000 }, 'logementAAcquerir.apport'],
    [/^Votre apport et le mobilier dépassent votre épargne disponible de \d+k€$/, { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.apport': 45000 }, 'locatifs.0.apport'],
    [/^En 2030, taux d’endettement trop élevé\u202f: \d+(,\d)?% pour 35% au plus$/, { 'logementAAcquerir.prix': 640000, 'logementAAcquerir.apport': 45000 }, 'logementAAcquerir.prix'],
    [/^En 20\d\d, votre pension et votre épargne ne couvriront plus vos dépenses de logement\u202f: il manquera [\d\u202f]+€ par mois$/, { 'menage.pension': 0, 'menage.age': 55, 'menage.duree': 40 }, 'menage.pension'],
    [/^Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge$/, { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.loyer': 4500 }, 'locatifs.0.loyer'],
  ])('%s, %o', (raison, valeurs, champ) => {
    const saisie = modifier(SAISIE_DEUX_PRETS, valeurs);
    expect(lignes(saisie)).toContainEqual([expect.stringMatching(raison), champ]);
    expect(signalements(tout(saisie)).get(champ)).toContainEqual(expect.stringMatching(raison));
    expect(signalements(tout(SAISIE_DEUX_PRETS)).size).toBe(0);
  });

  it.each<[RegExp, Readonly<Record<string, Valeur>>, Cible['champ']]>([
    [/^En 2030, votre épargne totale ne couvrira pas les frais d’achat\u202f: il manquera \d+k€$/, { 'logementAAcquerir.prix': 2000000 }, 'logementAAcquerir.prix'],
    [/^Votre apport dépasse votre épargne totale de 5k€$/, { 'logementAAcquerir.apport': 65000 }, 'logementAAcquerir.apport'],
    [/^Votre apport et le mobilier dépassent votre épargne totale de \d+€$|^Votre apport et le mobilier dépassent votre épargne totale de \d+k€$/, { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.apport': 59500 }, 'locatifs.0.apport'],
  ])('compte l’épargne de précaution utilisable dans le montant à corriger\u202f: %s', (raison, valeurs, champ) => {
    const saisie = modifier(SAISIE_DEUX_PRETS, { 'menage.epargnePrecautionUtilisable': 'oui', ...valeurs });
    expect(lignes(saisie)).toContainEqual([expect.stringMatching(raison), champ]);
  });

  it('dit que garder le logement porte l’endettement au-delà de la limite et mène au prix du second', () => {
    expect(hypothesesNonValides(simulationDe(SAISIE_COMPLETE, 2027, 'Je pars pour de bon'))).toEqual([
      { raison: expect.stringMatching(/^En 2035, taux d’endettement trop élevé si vous gardez votre logement\u202f: \d+(,\d)?% pour 35% au plus$/), cible: { onglet: 'logement', champ: 'depart.prix' } },
    ]);
  });

  it('désigne le bon bien locatif', () => {
    const saisie = modifier(DEUX_LOCATIFS, { ...enTropCher(1), 'depart.prevu': 'non' });
    const endettement = expect.stringMatching(/^Taux d’endettement trop élevé/);
    for (const x of tout(saisie)) expect(hypothesesNonValides(x)).toEqual([{ raison: endettement, cible: { onglet: 'locatifs', champ: 'locatifs.1.prix' } }]);
    expect([...signalements(tout(saisie))]).toEqual([['locatifs.1.prix', [endettement]]]);
  });

  it('désigne le bien loué qui fait dépasser le budget, pas le budget', () => {
    const saisie = modifier(DEUX_LOCATIFS, { 'menage.budget': 2000, 'locatifs.1.prix': 200000, 'locatifs.1.loyer': 100 });
    expect(lignes(saisie)).toContainEqual([expect.stringMatching(/^En 2027, « Deux-pièces » vous fait dépasser votre budget de/), 'locatifs.1.prix']);
    expect(signalements(tout(saisie)).has('menage.budget')).toBe(false);
  });

  it('garde le budget quand le logement suffit à le dépasser', () => {
    const lignesDuBudget = lignes(modifier(SAISIE_COMPLETE, { 'menage.budget': 300 }));
    expect(lignesDuBudget).toContainEqual([expect.stringMatching(/^En 2027, votre logement dépasse votre budget de/), 'menage.budget']);
  });

  it.each<[string | null, string, Cible['champ']]>([
    [null, 'En 2030, votre logement dépasse votre budget de 167€ par mois', 'menage.budget'],
    ['Deux-pièces', 'En 2030, « Deux-pièces » vous fait dépasser votre budget de 167€ par mois', 'locatifs.1.prix'],
  ])('désigne le bien loué que donne le moteur pour un budget dépassé\u202f: %s', (bien, raison, champ) => {
    const base = jeReste(DEUX_LOCATIFS);
    const nom = 'Locataire + Studio';
    const simulation: Simulation = { ...base, resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'cout-logement-superieur-au-budget', annee: 2030, bien, montant: 166.5 } }] } };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison, cible: expect.objectContaining({ champ }) }]);
  });

  it('ne montre qu’une fois une raison commune à plusieurs scénarios', () => {
    const base = jeReste(SAISIE_COMPLETE);
    const bloque = (nom: string, annee: number) => ({ nom, faisable: false as const, raison: { code: 'cout-logement-superieur-au-budget' as const, annee, bien: null, montant: 166.5 } });
    const simulation: Simulation = { ...base, resultat: { scenarios: [bloque('Rester locataire', 2030), bloque('Louer puis acheter', 2030), bloque('Locataire + bien locatif', 2031)] } };
    expect(hypothesesNonValides(simulation).map((l) => l.raison)).toEqual(['En 2030, votre logement dépasse votre budget de 167€ par mois', 'En 2031, votre logement dépasse votre budget de 167€ par mois']);
  });

  const bloquer = (...raisons: readonly RaisonInfaisabilite[]): Simulation => ({ ...jeReste(DEUX_LOCATIFS), resultat: { scenarios: raisons.map((raison, i) => ({ nom: `Scénario ${i}`, faisable: false, raison })) } });
  const depassement = (montant: number, annee = 2027, bien: string | null = null): RaisonInfaisabilite => ({ code: 'cout-logement-superieur-au-budget', annee, bien, montant });
  const endettement = (tauxEndettement: number, annee = 2027): RaisonInfaisabilite => ({ code: 'taux-endettement-hcsf', annee, bien: 'Résidence principale', tauxEndettement, tauxMax: 0.35 });
  const textes = (simulation: Simulation) => hypothesesNonValides(simulation).map((l) => l.raison);

  it('ne garde que le plus grand montant d’une même raison la même année', () => {
    const simulation = bloquer(depassement(650.2), depassement(994.1), depassement(12));
    expect(textes(simulation)).toEqual(['En 2027, votre logement dépasse votre budget de 995€ par mois']);
    expect(signalements([simulation]).get('menage.budget')).toEqual(textes(simulation));
  });

  it('explique une vente et des placements qui ne remboursent pas le prêt et mène au prix du logement à acquérir', () => {
    const simulation = bloquer({ code: 'vente-inferieure-au-pret', annee: 2035, bien: 'Résidence principale', montant: 24_010 });
    const raison = 'En 2035, votre épargne disponible et la revente de votre logement ne rembourseront pas le prêt\u202f: il manquera 25k€';
    expect(hypothesesNonValides(simulation)).toEqual([{ raison, cible: { onglet: 'logement', champ: 'logementAAcquerir.prix' } }]);
  });

  it('dit l’année et le montant mensuel qu’un déficit à la retraite laisse sans financement, et mène à la pension', () => {
    const deficit = (montant: number): RaisonInfaisabilite => ({ code: 'deficit-retraite-non-finance', annee: 2049, bien: null, montant });
    const simulation = bloquer(deficit(12), deficit(164.45));
    const raison = 'En 2049, votre pension et votre épargne ne couvriront plus vos dépenses de logement\u202f: il manquera 165€ par mois';
    expect(hypothesesNonValides(simulation)).toEqual([{ raison, cible: { onglet: 'menage', champ: 'menage.pension' } }]);
    expect(signalements([simulation]).get('menage.pension')).toEqual([raison]);
  });

  it.each([
    ['depart', 'Logement après le départ'],
    ['logementPlusGrand', 'Logement plus grand'],
  ] as const)('mène au prix du logement d’un projet\u202f: %s', (projet, bien) => {
    const simulation = bloquer({ code: 'taux-endettement-hcsf', annee: 2035, bien, tauxEndettement: 0.51, tauxMax: 0.35 });
    expect(hypothesesNonValides(simulation).map((h) => h.cible.champ)).toEqual([`${projet}.prix`]);
  });

  it('réunit dans la Saisie les raisons de tous les groupes', () => {
    const saisie = modifier(SAISIE_COMPLETE, { 'menage.budget': 1900 });
    const parGroupe = tout(saisie).map((x) => hypothesesNonValides(x).map((h) => h.raison));
    const mise = expect.stringMatching(/^En 2035, votre résidence principale mise en location/);
    expect(parGroupe[0]).not.toContainEqual(mise);
    expect(parGroupe[1]).toContainEqual(mise);
    expect(signalements(tout(saisie)).get('logementAAcquerir.prix')).toContainEqual(mise);
  });

  it.each([-0.6, 0])('refuse dans la Saisie un déménagement que le moteur refuserait avec un PEA\u202f: baisse des prix de %d', (haussePrixImmobilier) => {
    const avant = (annees: number) => {
      const s = modifier(SAISIE_COMPLETE, { 'menage.enveloppe': 'pea', 'menage.departALaRetraite': 64, 'depart.age': 64 - annees });
      return verifier({ ...s, marche: { ...s.marche, evenementsMarche: [{ type: 'krach', annee: 2034, rendementPlacements: 0, haussePrixImmobilier }] } }, 2027).map((e) => e.id);
    };
    expect([1, 2, 3, 4].map(avant)).toEqual(Array.from({ length: 4 }, () => ['depart.age']));
    expect(avant(5)).toEqual([]);
  });

  it('ne garde que le plus grand manque d’une vente la même année', () => {
    const vente = (montant: number): RaisonInfaisabilite => ({ code: 'vente-inferieure-au-pret', annee: 2035, bien: 'Résidence principale', montant });
    expect(textes(bloquer(vente(1200.1), vente(24_010)))).toEqual(['En 2035, votre épargne disponible et la revente de votre logement ne rembourseront pas le prêt\u202f: il manquera 25k€']);
  });

  it('distingue la revente dans l’achat, où la phrase la cite, pas dans le budget', () => {
    const noms = ['Acheter puis revendre', 'Louer, acheter puis revendre', 'Rester locataire'];
    const base = jeReste(SAISIE_COMPLETE);
    const revente = { type: 'revendre' as const, annee: 2035, bien: 'Résidence principale' };
    const entree = { ...base.entree, scenarios: noms.map((nom, i) => ({ nom, enveloppe: 'pea' as const, evenements: i < 2 ? [revente] : [] })) };
    const enCause = (raison: (montant: number) => RaisonInfaisabilite): Simulation => ({ ...base, entree, resultat: { scenarios: noms.map((nom, i) => ({ nom, faisable: false, raison: raison(1000 * (i + 1)) })) } });
    expect(textes(enCause((montant) => depassement(montant, 2035)))).toEqual(['En 2035, votre logement dépasse votre budget de 3\u202f000€ par mois']);
    expect(textes(enCause((montant) => ({ code: 'apport-inferieur-aux-frais', annee: 2035, bien: 'Logement après le départ', montant })))).toEqual([
      'En 2035, votre épargne disponible et la revente de votre logement ne couvriront pas les frais d’achat\u202f: il manquera 2k€',
      'En 2035, votre épargne disponible ne couvrira pas les frais d’achat\u202f: il manquera 3k€',
    ]);
  });

  it('garde séparés deux montants d’années, de biens ou de raisons différents', () => {
    const manque: RaisonInfaisabilite = { code: 'apport-inferieur-aux-frais', annee: 2030, bien: 'Studio', montant: 9000 };
    expect(textes(bloquer(depassement(100), depassement(200, 2031), depassement(300, 2027, 'Studio'), depassement(400, 2027, 'Deux-pièces'), manque))).toEqual([
      'En 2027, votre logement dépasse votre budget de 100€ par mois',
      'En 2031, votre logement dépasse votre budget de 200€ par mois',
      'En 2027, « Studio » vous fait dépasser votre budget de 300€ par mois',
      'En 2027, « Deux-pièces » vous fait dépasser votre budget de 400€ par mois',
      'En 2030, votre épargne disponible ne couvrira pas les frais d’achat\u202f: il manquera 9k€',
    ]);
  });

  it('garde les deux taux d’endettement\u202f: corriger le plus élevé ne règle pas toujours l’autre', () => {
    const simulation = bloquer(endettement(0.51), endettement(0.48), endettement(0.62, 2030));
    const premiereAnnee = ['Taux d’endettement trop élevé\u202f: 51% pour 35% au plus', 'Taux d’endettement trop élevé\u202f: 48% pour 35% au plus'];
    expect(signalements([simulation]).get('logementAAcquerir.prix')).toEqual(premiereAnnee);
    expect(textes(simulation)).toEqual([...premiereAnnee, 'En 2030, taux d’endettement trop élevé\u202f: 62% pour 35% au plus']);
  });

  it('sépare deux biens en cause pour la même raison', () => {
    const saisie = modifier(DEUX_LOCATIFS, { ...enTropCher(0), ...enTropCher(1) });
    const endettement = lignes(saisie).filter(([raison]) => (raison as string).startsWith('Taux d’endettement trop élevé'));
    expect(endettement).toContainEqual([expect.any(String), 'locatifs.0.prix']);
    expect(endettement).toContainEqual([expect.any(String), 'locatifs.1.prix']);
  });

  it.each([
    ['Acheter et y vivre', 2027, 'Résidence principale', 'logementAAcquerir.dureePret'],
    ['Acheter et y vivre', 2035, 'Logement après le départ', 'logementAAcquerir.dureePret'],
    ['Locataire + bien locatif', 2027, 'Studio', 'locatifs.0.dureePret'],
  ])('mène à la durée du prêt trop longue\u202f: %s en %i', (nom, annee, bien, champ) => {
    const simulation: Simulation = { ...jeReste(SAISIE_COMPLETE), resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'duree-hcsf', annee, bien } }] } };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison: 'Durée du prêt trop longue', cible: expect.objectContaining({ champ }) }]);
  });

  it('désigne le bien que donne le moteur quand deux achats tombent la même année', () => {
    const base = jeReste(SAISIE_COMPLETE);
    const nom = 'Locataire + bien locatif';
    const [achat] = base.entree.scenarios.find((s) => s.nom === nom)!.evenements;
    const residence = base.entree.scenarios.find((s) => s.nom === 'Acheter et y vivre')!.evenements[0];
    const simulation: Simulation = {
      ...base,
      entree: { ...base.entree, scenarios: [{ nom, enveloppe: 'pea', evenements: [residence!, achat!] }] },
      resultat: { scenarios: [{ nom, faisable: false, raison: { code: 'taux-endettement-hcsf', annee: 2027, bien: 'Studio', tauxEndettement: 0.3564, tauxMax: 0.35 } }] },
    };
    expect(hypothesesNonValides(simulation)).toEqual([{ raison: 'Taux d’endettement trop élevé\u202f: 35,7% pour 35% au plus', cible: { onglet: 'locatifs', champ: 'locatifs.0.prix' } }]);
  });

  it('ne signale que la première année d’une même raison', () => {
    const simulation: Simulation = {
      ...jeReste(SAISIE_COMPLETE),
      resultat: { scenarios: [2040, 2031].map((annee) => ({ nom: `Scénario ${annee}`, faisable: false, raison: { code: 'cout-logement-superieur-au-budget', annee, bien: null, montant: 20.29 } })) },
    };
    expect(signalements([simulation]).get('menage.budget')).toEqual(['En 2031, votre logement dépasse votre budget de 21€ par mois']);
  });

  it('signale le plus grand montant parmi les scénarios bloqués la même année', () => {
    const simulation: Simulation = {
      ...jeReste(SAISIE_COMPLETE),
      resultat: { scenarios: [84.81, 822.61, 20.29].map((montant) => ({ nom: `Scénario ${montant}`, faisable: false, raison: { code: 'cout-logement-superieur-au-budget', annee: 2031, bien: null, montant } })) },
    };
    expect(signalements([simulation]).get('menage.budget')).toEqual(['En 2031, votre logement dépasse votre budget de 823€ par mois']);
  });

  it.each<[string, Extract<RaisonInfaisabilite, { code: 'apport-inferieur-aux-frais' | 'apport-superieur-a-l-epargne' }>, string]>([
    ['Acheter et y vivre', { code: 'apport-inferieur-aux-frais', annee: 2027, bien: 'Résidence principale', montant: 9767.24 }, 'Votre apport ne couvre pas les frais d’achat\u202f: il manque 10k€'],
    ['Louer puis acheter', { code: 'apport-inferieur-aux-frais', annee: 2030, bien: 'Résidence principale', montant: 1_234_567 }, 'En 2030, votre épargne disponible ne couvrira pas les frais d’achat\u202f: il manquera 1,24M€'],
    ['Acheter et y vivre', { code: 'apport-superieur-a-l-epargne', annee: 2027, bien: 'Résidence principale', montant: 5000 }, 'Votre apport et le mobilier dépassent votre épargne disponible de 5k€'],
    ['Acheter et y vivre', { code: 'apport-inferieur-aux-frais', annee: 2027, bien: 'Résidence principale', montant: 850.01 }, 'Votre apport ne couvre pas les frais d’achat\u202f: il manque 851€'],
  ])('arrondit le montant au-dessus pour qu’il suffise\u202f: %s, %o', (nom, raison, texte) => {
    const simulation: Simulation = { ...jeReste(SAISIE_COMPLETE), resultat: { scenarios: [{ nom, faisable: false, raison }] } };
    expect(hypothesesNonValides(simulation).map((l) => l.raison)).toEqual([texte]);
  });

  it('dit qu’aucun revenu ne permet d’emprunter', () => {
    const simulation: Simulation = {
      ...jeReste(SAISIE_COMPLETE),
      resultat: { scenarios: [{ nom: 'Acheter et y vivre', faisable: false, raison: { code: 'taux-endettement-hcsf', annee: 2027, bien: 'Résidence principale', tauxEndettement: 'aucun-revenu', tauxMax: 0.35 } }] },
    };
    expect(hypothesesNonValides(simulation).map((l) => l.raison)).toEqual(['Taux d’endettement trop élevé\u202f: aucun revenu']);
  });

  it('mène chaque raison à un champ affiché, quelle que soit la saisie', { timeout: 120000 }, async () => {
    const saisies = fc.constantFrom(SAISIE_ESSENTIELLE, SAISIE_COMPLETE, DEUX_LOCATIFS).chain((s) =>
      fc.subarray(champsDe(s).filter((c) => c.type !== 'texte'), { maxLength: 6 }).chain((choisis) =>
        fc
          .tuple(...choisis.map((c): fc.Arbitrary<string | number> => (c.type === 'choix' ? fc.constantFrom(...c.options.map((o) => o.value)) : fc.integer({ min: Math.ceil(c.bornes.min), max: Math.floor(c.bornes.max) }))))
          .map((valeurs) => choisis.reduce((x, c, i) => c.ecrire(x, valeurs[i] ?? null), s)),
      ),
    );
    const vues = new Set<string>();
    await fc.assert(
      fc.property(saisies, (s) => {
        const c = calculer(s, 2027);
        if ('erreurs' in c) return;
        const signales = signalements(c.simulations);
        const raisons = c.simulations.flatMap(hypothesesNonValides);
        for (const { raison, cible } of raisons) {
          vues.add(raison.replace(/^En \d+, /, '').replace(/[\d,]+k?€.*|\u202f:.*/, ''));
          expect(champsDe(s).find((x) => x.id === cible.champ)?.onglet).toBe(cible.onglet);
          expect(signales.has(cible.champ)).toBe(true);
        }
        const affichees = raisons.map(({ raison, cible }) => `${cible.champ} ${raison}`);
        for (const [champ, raisons] of signales) for (const raison of raisons) expect(affichees).toContain(`${champ} ${raison}`);
      }),
      { numRuns: 1500 },
    );
    expect(vues.size).toBeGreaterThanOrEqual(4);
  });
});

const montantLu = (texte: string): number => {
  const [, chiffre, multiple] = /(\d[\d\u202f]*(?:,\d+)?)(k|M)?€/.exec(texte) ?? [];
  if (chiffre === undefined) throw new Error(`aucun montant dans « ${texte} »`);
  return Number(chiffre.replaceAll('\u202f', '').replace(',', '.')) * (multiple === 'M' ? 1e6 : multiple === 'k' ? 1e3 : 1);
};

describe('montant indiqué par une hypothèse non valide', () => {
  it.each<[string, Readonly<Record<string, Valeur>>, string, 1 | -1]>([
    ['Votre apport ne couvre pas les frais d’achat', { 'logementAAcquerir.apport': 5000 }, 'logementAAcquerir.apport', 1],
    ['Votre apport dépasse votre épargne disponible', { 'logementAAcquerir.apport': 50000 }, 'logementAAcquerir.apport', -1],
    ['Votre apport et le mobilier dépassent votre épargne disponible', { 'locatifs.0.regime': 'lmnp-reel', 'locatifs.0.apport': 45000 }, 'locatifs.0.apport', -1],
    ['En 2027, votre logement dépasse votre budget', { 'menage.budget': 300 }, 'menage.budget', 1],
    ['En 2027, « Studio » vous fait dépasser votre budget', { 'menage.budget': 1900, 'locatifs.0.loyer': 100 }, 'menage.budget', 1],
    ['En 2035, votre résidence principale mise en location vous fait dépasser votre budget', { 'menage.budget': 1900 }, 'menage.budget', 1],
  ])('fait disparaître la raison une fois corrigé\u202f: %s', (debut, valeurs, champ, sens) => {
    const saisie = modifier(SAISIE_COMPLETE, valeurs);
    const montants = lignes(saisie).flatMap(([r]) => ((r as string).startsWith(debut) ? [montantLu(r as string)] : []));
    expect(montants).not.toEqual([]);
    const corrigee = ecrire(saisie, champ, (valeurs[champ] as number) + sens * Math.max(...montants));
    expect(lignes(corrigee).map(([r]) => r as string).filter((r) => r.startsWith(debut))).toEqual([]);
  });
});
