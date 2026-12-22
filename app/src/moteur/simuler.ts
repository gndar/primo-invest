import { apportDiffere, financer, fraisDeNotaire, garantieFixe, majorationApplicable, SANS_ENCOURS, type Acheter, type AcheterImmediatement, type AcheterPlusTard, type Bien, type Credit, type Encours, type EchecAchat, type FaitsAchat } from './achat';
import { centimes } from './arrondi';
import type { Bareme } from './baremes';
import { Placements, type Enveloppe } from './enveloppes';
import { Livrets, type FaitsEpargnePrecaution } from './livrets';
import {
  Foncier,
  impotPlusValue,
  REGIMES_FISCAUX,
  REGIMES_MEUBLES,
  REGIMES_NUS,
  type FaitsLocation,
  type FiscaliteLocative,
  type FiscaliteMeublee,
  type FiscaliteNue,
  type MettreEnLocation,
  type RegimeFiscal,
} from './location';
import { ActiviteMeublee, CotisationFonciere, pensionRetenue, salairesRetenus } from './meuble';
import { erreursParcours, estLocatif, occupations, type Evenement, type Logement, type Occupation, type Revendre } from './parcours';
import { anneesActivite, erreursRetraite, vivreLaRetraite, type AnneeImmobiliere, type Retraite, type ResultatRetraite } from './retraite';

export { financer, fraisDeGarantie, fraisMaxDeGarantie, garantieFixe, SANS_ENCOURS } from './achat';
export type { Acheter, AcheterImmediatement, AcheterPlusTard, AssuranceEmprunteur, Bien, FaitsAchat, RegleGarantie } from './achat';
export type { FaitsLocation, FiscaliteLocative, FiscaliteMeublee, FiscaliteNue, Meublee, MettreEnLocation, RegimeFiscal, Rotation } from './location';
export { REGIMES_FISCAUX, REGIMES_MEUBLES, REGIMES_NUS } from './location';
export type { Bareme } from './baremes';
export { BAREMES } from './baremes';
export { DUREE_CRISE_JAPONAISE, FRAIS_REVENTE, GESTION, GROS_TRAVAUX_M2, MOBILIER, TAUX_KRACH, VACANCE, periodeEvenementMarche, serieHypotheses, tauxImposes, valeursDuProfil, type HypothesesMarcheAnnee, type NomProfil, type EvenementMarche, type Periode, type TauxKrach } from './hypotheses';
export type { Demenager, Evenement, Logement, Revendre } from './parcours';
export type { Enveloppe } from './enveloppes';
export type { FaitsEpargnePrecaution } from './livrets';
export type { ModeRetraite, PointRetraite, ResteAVivre, ResultatRetraite, Retraite } from './retraite';

export type Menage = {
  readonly personnes: 1 | 2;
  readonly trancheMarginale: number;
  readonly budgetMensuel: number;
  readonly epargne: number;
  readonly epargnePrecaution: number;
  readonly epargnePrecautionUtilisable?: boolean;
  readonly revenusMensuels?: readonly number[];
};

export type HypothesesAnnee = {
  readonly rendementPlacements: number;
  readonly inflation: number;
  readonly hausseLoyers: number;
  readonly tauxLivret: number;
  readonly haussePrixImmobilier?: number;
};

export type Scenario = { readonly nom: string; readonly enveloppe: Enveloppe; readonly evenements: readonly Evenement[] };

export type Entree = {
  readonly anneeDepart: number;
  readonly menage: Menage;
  readonly logement: Logement;
  readonly biens?: readonly Bien[];
  readonly retraite?: Retraite;
  readonly hypotheses: readonly HypothesesAnnee[];
  readonly baremes: readonly Bareme[];
  readonly scenarios: readonly Scenario[];
};

export type Patrimoine = { readonly liquide: number; readonly immobilier: number; readonly netLiquidable: number };

export type Monnaies = { readonly courants: number; readonly constants: number };

export type PointTrajectoire = {
  readonly annee: number;
  readonly grosTravaux: number;
  readonly versements: number;
  readonly reconstitution?: number;
  readonly impots: number;
  readonly impotsPayes: Monnaies;
  readonly courants: Patrimoine;
  readonly constants: Patrimoine;
  readonly location?: FiscaliteLocative;
};

export type FaitsRevente = {
  readonly annee: number;
  readonly prix: number;
  readonly frais: number;
  readonly capitalRembourse: number;
  readonly indemnites: number;
  readonly produitNet: number;
};

export type OrigineApport = { readonly placementsVendus: number; readonly produitRevente: number; readonly replace: number };

export type FaitsBien = {
  readonly bien: string;
  readonly achat: FaitsAchat;
  readonly origineApport: OrigineApport | null;
  readonly epargnePrecaution?: FaitsEpargnePrecaution;
  readonly grosTravaux: number;
  readonly location: FaitsLocation | null;
  readonly revente: FaitsRevente | null;
};

export type FaitsPlacements = { readonly versementMensuelMoyen: number; readonly rendementAnnuelMoyen: number };

export type Faits = {
  readonly anneePlafondPea: number | null;
  readonly placements: FaitsPlacements;
  readonly chronologie: readonly Evenement[];
  readonly biens: readonly FaitsBien[];
};

export type RaisonInfaisabilite = { readonly annee: number } & (
  | { readonly code: 'cout-logement-superieur-au-budget'; readonly bien: string | null; readonly montant: number }
  | { readonly code: 'deficit-retraite-non-finance'; readonly bien: null; readonly montant: number }
  | { readonly code: 'apport-superieur-a-l-epargne' | 'apport-inferieur-aux-frais'; readonly bien: string; readonly montant: number }
  | { readonly code: 'vente-inferieure-au-pret'; readonly bien: string; readonly montant: number }
  | { readonly code: 'taux-endettement-hcsf'; readonly bien: string; readonly tauxEndettement: number | 'aucun-revenu'; readonly tauxMax: number }
  | { readonly code: 'statut-lmp' | 'duree-hcsf'; readonly bien: string }
);

type EchecDuBien = EchecAchat & { readonly bien: string };

function raisonDeLAchat(echec: EchecDuBien, annee: number, inflation: number): RaisonInfaisabilite {
  const { bien } = echec;
  switch (echec.raison) {
    case 'apport-superieur-a-l-epargne':
    case 'apport-inferieur-aux-frais':
      return { code: echec.raison, annee, bien, montant: echec.montant / inflation };
    case 'taux-endettement-hcsf':
      return { code: echec.raison, annee, bien, tauxEndettement: echec.tauxEndettement, tauxMax: echec.tauxMax };
    case 'duree-hcsf':
      return { code: echec.raison, annee, bien };
  }
}

export type ResultatScenario =
  | {
      readonly nom: string;
      readonly faisable: true;
      readonly trajectoire: readonly PointTrajectoire[];
      readonly faits: Faits;
      readonly retraite: ResultatRetraite | null;
    }
  | { readonly nom: string; readonly faisable: false; readonly raison: RaisonInfaisabilite };

export type Resultat = { readonly scenarios: readonly ResultatScenario[] };

const BIENS_MAX = 3;

export const anneeDeRetraite = ({ anneeDepart, hypotheses, retraite }: Pick<Entree, 'anneeDepart' | 'hypotheses' | 'retraite'>) =>
  anneeDepart + (retraite ? anneesActivite(retraite) : hypotheses.length);

export const anneesAvantRetraite = (enveloppe: Enveloppe, bareme: Bareme): number => (enveloppe === 'pea' ? bareme.anneesExonerationPea.valeur : 1);

export function derniereAnneeDAchat(entree: Pick<Entree, 'anneeDepart' | 'hypotheses' | 'retraite' | 'baremes'>, enveloppe: Enveloppe): number {
  return anneeDeRetraite(entree) - anneesAvantRetraite(enveloppe, dernierBareme(entree.baremes));
}

export function simuler(entree: Entree): Resultat {
  const bareme = dernierBareme(entree.baremes);
  valider(entree, bareme);
  return { scenarios: entree.scenarios.map((scenario) => simulerScenario(entree, bareme, scenario)) };
}

export function dernierBareme(baremes: readonly Bareme[]): Bareme {
  const dernier = baremes.reduce<Bareme | undefined>((d, b) => (d && d.anneeApplication >= b.anneeApplication ? d : b), undefined);
  if (!dernier) throw new Error('Aucun barème fourni.');
  return dernier;
}

export type AchatAChiffrer = Pick<AcheterImmediatement, 'annee' | 'fraisFormalites' | 'fraisGarantie'> & { readonly prix: number; readonly locatif: boolean };

export function coutAchat({ prix, locatif, annee, fraisFormalites, fraisGarantie }: AchatAChiffrer, bareme: Bareme): number {
  return prix + fraisDeNotaire(prix, fraisFormalites, bareme, majorationApplicable({ annee }, bareme, locatif)) + fraisGarantie;
}

function valider(entree: Entree, bareme: Bareme): void {
  const { anneeDepart, menage, logement, hypotheses, scenarios } = entree;
  const erreurs: string[] = [];
  if (!Number.isInteger(anneeDepart)) erreurs.push(`année de départ ${anneeDepart} : doit être un entier`);
  if (menage.personnes !== 1 && menage.personnes !== 2) erreurs.push('le ménage compte une ou deux personnes');
  if (hypotheses.length === 0) erreurs.push('aucune année d’hypothèses');
  const montants = { budgetMensuel: menage.budgetMensuel, epargne: menage.epargne, epargnePrecaution: menage.epargnePrecaution, ...logement };
  for (const [nom, valeur] of Object.entries(montants)) if (!(valeur >= 0)) erreurs.push(`${nom} ${valeur} : doit être positif ou nul`);
  if (!(menage.trancheMarginale >= 0 && menage.trancheMarginale < 1)) erreurs.push(`tranche marginale ${menage.trancheMarginale} : hors de [0, 1[`);
  if (!['boolean', 'undefined'].includes(typeof menage.epargnePrecautionUtilisable)) erreurs.push(`épargne de précaution utilisable « ${String(menage.epargnePrecautionUtilisable)} »\u202f: oui ou non`);
  if (menage.epargne < menage.epargnePrecaution) erreurs.push('épargne de précaution supérieure à l’épargne');
  const plafondLivrets = (bareme.plafondLivretA.valeur + bareme.plafondLdds.valeur) * menage.personnes;
  if (menage.epargnePrecaution > plafondLivrets) erreurs.push(`épargne de précaution au-delà de ${plafondLivrets}€, plafond du Livret A et du LDDS`);
  const derniere = anneeDepart + hypotheses.length - 1;
  for (const s of scenarios) {
    for (const e of s.evenements) {
      if (e.type === 'demenager' && (e.annee <= anneeDepart || e.annee > derniere)) erreurs.push(`${s.nom} : événement en ${e.annee}, hors de ${anneeDepart + 1}-${derniere}`);
    }
    const anneesPea = bareme.anneesExonerationPea.valeur;
    const parcours = { nom: s.nom, evenements: s.evenements, anneeDepart, retraiteDebut: anneeDeRetraite(entree), avecRetraite: entree.retraite !== undefined, pea: s.enveloppe === 'pea', anneesPea };
    erreurs.push(...erreursAchats(entree, bareme, s), ...erreursParcours(parcours));
  }
  erreurs.push(...erreursRetraite(entree.retraite, hypotheses.length, scenarios.some((s) => s.enveloppe === 'pea') ? bareme.anneesExonerationPea.valeur : null));
  erreurs.push(...erreursLogementEquivalent(entree));
  if (erreurs.length > 0) throw new Error(`Saisie refusée : ${erreurs.join(' ; ')}.`);
}

const decrireLogement = (l: Logement) => `${l.loyerMensuel}€ + ${l.chargesMensuelles}€ de charges`;

function erreursLogementEquivalent({ anneeDepart, logement, biens, hypotheses, scenarios }: Entree): string[] {
  const equivalent = (o: Occupation): Logement | undefined => ('logement' in o ? o.logement : biens?.find((b) => b.nom === o.bien)?.logementEquivalent);
  const decrire = (o: Occupation) => {
    if ('logement' in o) return `loue ${decrireLogement(o.logement)}`;
    const e = equivalent(o);
    return `occupe « ${o.bien} », ${e ? `équivalent à ${decrireLogement(e)}` : 'sans logement équivalent'}`;
  };
  const memes = (a: Occupation, b: Occupation) => {
    if ('bien' in a && 'bien' in b && a.bien === b.bien) return true;
    const [ea, eb] = [equivalent(a), equivalent(b)];
    return ea !== undefined && eb !== undefined && ea.loyerMensuel === eb.loyerMensuel && ea.chargesMensuelles === eb.chargesMensuelles;
  };
  const parScenario = scenarios.map((s) => ({ nom: s.nom, occupations: occupations(s.evenements, logement, anneeDepart, hypotheses.length) }));
  const [reference, ...autres] = parScenario;
  if (!reference) return [];
  for (let i = 0; i < hypotheses.length; i++) {
    const r = reference.occupations[i]!;
    const ecart = autres.find((s) => !memes(r, s.occupations[i]!));
    if (ecart) return [`logement non équivalent en ${anneeDepart + i} : « ${reference.nom} » ${decrire(r)}, « ${ecart.nom} » ${decrire(ecart.occupations[i]!)}`];
  }
  return [];
}

function erreursAchats(entree: Entree, bareme: Bareme, scenario: Scenario): string[] {
  const { menage, hypotheses } = entree;
  const achats = scenario.evenements.filter((e) => e.type === 'acheter');
  const locations = scenario.evenements.filter((e) => e.type === 'mettre-en-location');
  const nom = scenario.nom;
  if (achats.length === 0) return locations.length > 0 ? [`${nom} : mise en location sans achat`] : [];
  const erreurs: string[] = [];
  if (achats.filter((a) => estLocatif(a, scenario.evenements)).length > BIENS_MAX) erreurs.push(`${nom} : ${BIENS_MAX} biens au plus`);
  if (new Set(achats.map((a) => a.bien)).size < achats.length) erreurs.push(`${nom} : un bien acheté deux fois`);
  if (new Set(locations.map((l) => l.bien)).size < locations.length) erreurs.push(`${nom} : un bien mis en location deux fois`);
  for (const [categorie, regimes] of [['nus', REGIMES_NUS], ['meublés', REGIMES_MEUBLES]] as const) {
    const forces = new Set(locations.flatMap((l) => (l.regime !== undefined && regimes.includes(l.regime) ? [l.regime] : [])));
    if (forces.size > 1) erreurs.push(`${nom} : deux régimes fiscaux différents pour les biens loués ${categorie} du ménage`);
  }
  if (menage.revenusMensuels?.length !== menage.personnes) erreurs.push(`${nom} : un revenu mensuel par personne du ménage`);
  for (const r of menage.revenusMensuels ?? []) if (!(r >= 0)) erreurs.push(`${nom} : revenu mensuel ${r} : doit être positif ou nul`);
  if (hypotheses.some((h) => h.haussePrixImmobilier === undefined)) erreurs.push(`${nom} : hausse des prix immobiliers manquante`);
  for (const achat of achats) {
    const location = locations.find((l) => l.bien === achat.bien) ?? (achats.length === 1 ? locations[0] : undefined);
    erreurs.push(...erreursAchat(entree, bareme, nom, achat, location));
  }
  return erreurs;
}

function erreursAchat({ anneeDepart, menage, biens }: Entree, bareme: Bareme, nom: string, achat: Acheter, location: MettreEnLocation | undefined): string[] {
  const erreurs: string[] = [];
  if (achat.annee === anneeDepart && achat.apport === undefined) erreurs.push(`${nom} : apport manquant pour un achat en ${anneeDepart}`);
  if (achat.annee > anneeDepart && achat.apport !== undefined) erreurs.push(`${nom} : apport saisi pour un achat différé, l’épargne disponible en tient lieu`);
  erreurs.push(...erreursGarantie(nom, achat, anneeDepart));
  if (location) erreurs.push(...erreursLocation(nom, location, achat, biens));
  if (achat.assurances.length !== menage.personnes) erreurs.push(`${nom} : une assurance emprunteur par personne du ménage`);
  for (const a of achat.assurances) {
    if (!(a.quotite >= 0 && a.quotite <= 1)) erreurs.push(`${nom} : quotité ${a.quotite} hors de [0, 1]`);
    if (!(a.taux >= 0)) erreurs.push(`${nom} : taux d’assurance ${a.taux} : doit être positif ou nul`);
  }
  if (!Number.isInteger(achat.dureeMois) || achat.dureeMois <= 0) erreurs.push(`${nom} : durée de ${achat.dureeMois} mois : doit être un entier positif`);
  if (!(achat.tauxAnnuel >= 0)) erreurs.push(`${nom} : taux ${achat.tauxAnnuel} : doit être positif ou nul`);
  for (const [champ, valeur] of Object.entries({ apport: achat.apport ?? 0, fraisFormalites: achat.fraisFormalites })) {
    if (!(valeur >= 0)) erreurs.push(`${nom} : ${champ} ${valeur} : doit être positif ou nul`);
  }
  const bien = biens?.find((b) => b.nom === achat.bien);
  if (!bien) return [...erreurs, `${nom} : bien « ${achat.bien} » inconnu`];
  if (!(bien.prix > 0)) erreurs.push(`${bien.nom} : prix ${bien.prix} : doit être positif`);
  for (const [champ, valeur] of Object.entries({ taxeFonciere: bien.taxeFonciere, copropriete: bien.copropriete, entretien: bien.entretien, assuranceHabitation: bien.assuranceHabitation, grosTravaux: bien.grosTravaux })) {
    if (!(valeur >= 0)) erreurs.push(`${bien.nom} : ${champ} ${valeur} : doit être positif ou nul`);
  }
  if (!(bien.fraisRevente >= 0 && bien.fraisRevente < 1)) erreurs.push(`${bien.nom} : frais de revente ${bien.fraisRevente} hors de [0, 1[`);
  if (location && !(location.chargesRecuperables <= bien.copropriete)) erreurs.push(`${nom} : charges récupérables supérieures à la copropriété`);
  if (achat.apport !== undefined) {
    const cout = coutAchat({ ...achat, prix: bien.prix, locatif: location?.annee === achat.annee }, bareme);
    if (achat.apport > cout) erreurs.push(`${nom} : apport supérieur au coût de l’achat (${cout.toFixed(2)}€)`);
  }
  return erreurs;
}

function erreursGarantie(nom: string, { annee, fraisGarantie, regleGarantie }: Acheter, anneeDepart: number): string[] {
  if (annee === anneeDepart) {
    if (regleGarantie !== undefined) return [`${nom} : règle de garantie pour un achat en ${annee}, un montant est attendu`];
    return fraisGarantie !== undefined && fraisGarantie >= 0 ? [] : [`${nom} : frais de garantie ${String(fraisGarantie)} : doit être positif ou nul`];
  }
  if (fraisGarantie !== undefined) return [`${nom} : montant de garantie pour un achat différé, une règle est attendue`];
  if (regleGarantie === undefined) return [`${nom} : règle de garantie manquante pour un achat différé`];
  const { partFixe, taux } = regleGarantie;
  return [
    ...(partFixe >= 0 ? [] : [`${nom} : part fixe de la garantie ${partFixe} : doit être positive ou nulle`]),
    ...(taux >= 0 && taux < 1 ? [] : [`${nom} : taux de garantie ${taux} hors de [0, 1[`]),
  ];
}

function erreursLocation(nom: string, location: MettreEnLocation, achat: Acheter, biens: readonly Bien[] | undefined): string[] {
  const erreurs: string[] = [];
  if (location.bien !== achat.bien || !biens?.some((b) => b.nom === location.bien)) erreurs.push(`${nom} : mise en location de « ${location.bien} », bien non acheté`);
  if (location.annee < achat.annee) erreurs.push(`${nom} : mise en location en ${location.annee}, avant l’achat`);
  if (location.annee > achat.annee && location.meublee) erreurs.push(`${nom} : location meublée d’une ancienne résidence principale, non prise en charge`);
  const montants = { loyerMensuel: location.loyerMensuel, chargesRecuperables: location.chargesRecuperables, assuranceProprietaire: location.assuranceProprietaire, fraisRelocation: location.rotation.frais };
  for (const [champ, valeur] of Object.entries(montants)) if (!(valeur >= 0)) erreurs.push(`${nom} : ${champ} ${valeur} : doit être positif ou nul`);
  for (const [champ, valeur] of Object.entries({ vacance: location.vacance, gestion: location.gestion })) {
    if (!(valeur >= 0 && valeur < 1)) erreurs.push(`${nom} : ${champ} ${valeur} hors de [0, 1[`);
  }
  if (!Number.isInteger(location.rotation.annees) || location.rotation.annees < 1) erreurs.push(`${nom} : bail de ${location.rotation.annees} ans : doit être un entier positif`);
  if (location.regime !== undefined && !REGIMES_FISCAUX.includes(location.regime)) erreurs.push(`${nom} : régime fiscal « ${String(location.regime)} » inconnu`);
  else if (location.regime !== undefined && REGIMES_MEUBLES.includes(location.regime) && !location.meublee) {
    erreurs.push(`${nom} : régime fiscal « ${location.regime} » sans les données de la location meublée`);
  }
  const m = location.meublee;
  if (m) {
    if (!(m.mobilier >= 0)) erreurs.push(`${nom} : mobilier ${m.mobilier} : doit être positif ou nul`);
    if (!Number.isInteger(m.dureeMobilier) || m.dureeMobilier < 1) erreurs.push(`${nom} : amortissement du mobilier sur ${m.dureeMobilier} ans : doit être un entier positif`);
    if (!(m.partTerrain >= 0 && m.partTerrain < 1)) erreurs.push(`${nom} : part du terrain ${m.partTerrain} hors de [0, 1[`);
    if (m.cfe === undefined) erreurs.push(`${nom} : cotisation foncière des entreprises manquante`);
    else if (!(m.cfe >= 0)) erreurs.push(`${nom} : cotisation foncière des entreprises ${m.cfe} : doit être positive ou nulle`);
    if (typeof m.tourisme !== 'boolean') erreurs.push(`${nom} : meublé de tourisme : oui ou non`);
  }
  return erreurs;
}

type Propriete = {
  readonly bien: Bien;
  readonly credit: Credit;
  readonly faits: FaitsAchat;
  readonly location: MettreEnLocation | undefined;
  readonly achat: number;
  readonly residence: boolean;
  readonly origineApport: OrigineApport | null;
};

type Regimes = { readonly foncier: RegimeFiscal; readonly bic: RegimeFiscal; readonly meubles: ReadonlySet<string> };

const mobilierDe = (p: Propriete, regimes: Regimes | undefined) => (p.location && regimes?.meubles.has(p.bien.nom) ? (p.location.meublee?.mobilier ?? 0) : 0);

function loyersEnCours(evenements: readonly Evenement[], proprietes: readonly Propriete[], annee: number, indice: number): number {
  return proprietes.reduce((s, p) => {
    const location = evenements.find((e): e is MettreEnLocation => e.type === 'mettre-en-location' && e.bien === p.bien.nom);
    const retour = evenements.find((e) => e.type === 'demenager' && 'bien' in e && e.bien === p.bien.nom);
    const louee = location !== undefined && location.annee <= annee && annee < (retour?.annee ?? Infinity);
    return s + (louee ? location.loyerMensuel * indice : 0);
  }, 0);
}

type AchatsImmediats = { readonly proprietes: readonly Propriete[]; readonly capitalDepart: number };

function acquerir({ anneeDepart, menage, biens }: Entree, bareme: Bareme, scenario: Scenario, regimes: Regimes | undefined, livrets: Livrets): AchatsImmediats | EchecDuBien {
  const achats = scenario.evenements.filter((e): e is AcheterImmediatement => e.type === 'acheter' && e.annee === anneeDepart);
  const locations = scenario.evenements.filter((e): e is MettreEnLocation => e.type === 'mettre-en-location' && e.annee === anneeDepart);
  const revenus = (menage.revenusMensuels ?? []).reduce((s, r) => s + r, 0);
  const proprietes: Propriete[] = [];
  let disponible = menage.epargne - menage.epargnePrecaution;
  const payer = (nom: string, montant: number) => {
    livrets.prelever(nom, montant - disponible, 0);
    disponible = Math.max(0, disponible - montant);
  };
  let encours = SANS_ENCOURS;
  for (const achat of achats) {
    const bien = biens?.find((b) => b.nom === achat.bien);
    if (!bien) throw new Error(`Bien « ${achat.bien} » inconnu.`);
    const location = locations.find((l) => l.bien === achat.bien);
    const loyerMensuel = location?.loyerMensuel ?? 0;
    const fraisNotaire = fraisDeNotaire(bien.prix, achat.fraisFormalites, bareme, majorationApplicable(achat, bareme, location !== undefined));
    const demande = { pret: achat, prix: bien.prix, fraisNotaire, garantie: garantieFixe(achat.fraisGarantie), apport: achat.apport, epargneUtilisable: disponible + livrets.mobilisable, revenusMensuels: revenus, loyerMensuel, encours };
    const financement = financer(demande, bareme);
    if ('raison' in financement) return { ...financement, bien: bien.nom };
    payer(bien.nom, achat.apport);
    encours = {
      credits: encours.credits + (financement.faits.mensualite + financement.faits.assuranceMensuelle),
      loyers: encours.loyers + loyerMensuel,
    };
    proprietes.push({ bien, ...financement, location, achat: 0, residence: !location, origineApport: null });
  }
  for (const p of proprietes) {
    const mobilier = mobilierDe(p, regimes);
    const manque = mobilier - (disponible + livrets.mobilisable);
    if (manque > 0) return { raison: 'apport-superieur-a-l-epargne', montant: manque, bien: p.bien.nom };
    payer(p.bien.nom, mobilier);
  }
  return { proprietes, capitalDepart: disponible };
}

function combinaisons(scenario: Scenario): readonly (Regimes | undefined)[] {
  const locations = scenario.evenements.filter((e): e is MettreEnLocation => e.type === 'mettre-en-location');
  if (locations.length === 0) return [undefined];
  const meublee = (r: RegimeFiscal) => REGIMES_MEUBLES.includes(r);
  const options = locations.map((l) => (l.regime !== undefined ? [meublee(l.regime)] : l.meublee ? [false, true] : [false]));
  const forces = (regimes: readonly RegimeFiscal[]) => {
    const choisis = locations.flatMap((l) => (l.regime !== undefined && regimes.includes(l.regime) ? [l.regime] : []));
    return choisis.length > 0 ? choisis.slice(0, 1) : regimes;
  };
  const fonciers = forces(REGIMES_NUS);
  const bics = forces(REGIMES_MEUBLES);
  const affectations = options.reduce<boolean[][]>((acc, o) => acc.flatMap((a) => o.map((m) => [...a, m])), [[]]);
  return affectations.flatMap((a) => {
    const meubles = new Set(locations.filter((_, k) => a[k]).map((l) => l.bien));
    const nus = a.some((m) => !m) ? fonciers : fonciers.slice(0, 1);
    const bic = a.some((m) => m) ? bics : bics.slice(0, 1);
    return nus.flatMap((foncier) => bic.map((b) => ({ foncier, bic: b, meubles })));
  });
}

function valeur(r: ResultatScenario): number {
  if (!r.faisable) return -Infinity;
  const final = r.trajectoire.at(-1)?.constants.netLiquidable ?? 0;
  const retraite = (r.retraite?.trajectoire ?? []).reduce((s, p) => s + 12 * p.resteAVivre, 0);
  return centimes(final + retraite);
}

const SIMPLICITE: readonly RegimeFiscal[] = ['micro-foncier', 'reel-foncier', 'micro-bic', 'lmnp-reel'];

function complexite(scenario: Scenario, regimes: Regimes | undefined): readonly number[] {
  if (!regimes) return [];
  const parBien = scenario.evenements
    .filter((e): e is MettreEnLocation => e.type === 'mettre-en-location')
    .map((l) => (regimes.meubles.has(l.bien) ? regimes.bic : regimes.foncier));
  const reels = parBien.filter((r) => r === 'reel-foncier' || r === 'lmnp-reel').length;
  return [reels, regimes.meubles.size, ...parBien.map((r) => SIMPLICITE.indexOf(r))];
}

const plusSimple = (a: readonly number[], b: readonly number[]) => {
  const k = a.findIndex((v, i) => v !== b[i]);
  return k >= 0 && a[k]! < b[k]!;
};

function simulerScenario(entree: Entree, bareme: Bareme, scenario: Scenario): ResultatScenario {
  const essais = combinaisons(scenario).map((regimes) => {
    const resultat = simulerRegimes(entree, bareme, scenario, regimes);
    return { resultat, valeur: valeur(resultat), complexite: complexite(scenario, regimes) };
  });
  const resultat = essais.reduce((m, e) => (e.valeur > m.valeur || (e.valeur === m.valeur && plusSimple(e.complexite, m.complexite)) ? e : m)).resultat;
  if (resultat.faisable || resultat.raison.code !== 'cout-logement-superieur-au-budget') return resultat;
  return { ...resultat, raison: { ...resultat.raison, bien: bienLoueEnCause(entree, bareme, scenario, resultat.raison.annee) } };
}

function bienLoueEnCause(entree: Entree, bareme: Bareme, scenario: Scenario, annee: number): string | null {
  const loues = scenario.evenements.filter((e): e is MettreEnLocation => e.type === 'mettre-en-location' && e.annee <= annee);
  const [loue] = loues;
  if (!loue || loues.length > 1) return null;
  const sansLeBien = { ...scenario, evenements: scenario.evenements.filter((e) => !('bien' in e) || e.bien !== loue.bien) };
  valider({ ...entree, scenarios: [sansLeBien] }, bareme);
  const resultat = simulerScenario(entree, bareme, sansLeBien);
  return resultat.faisable || resultat.raison.annee > annee ? loue.bien : null;
}

type Annee = { readonly i: number; readonly annee: number; readonly inflation: number; readonly loyers: number };

type Montants = { readonly encaisse: number; readonly recuperees: number; readonly gestion: number; readonly charges: number; readonly relocation: number; readonly travaux: number };

function montants({ propriete: { location: l, bien }, debut }: Loue, { i, inflation, loyers }: Annee): Montants {
  const occupation = 1 - l.vacance;
  const encaisse = l.loyerMensuel * loyers * occupation;
  const recuperees = (l.chargesRecuperables * inflation * occupation) / 12;
  const gestion = l.gestion * encaisse;
  const charges = (bien.taxeFonciere + bien.copropriete + bien.entretien + l.assuranceProprietaire) * inflation;
  const relocation = (i - debut + 1) % l.rotation.annees === 0 ? l.rotation.frais * inflation : 0;
  return { encaisse, recuperees, gestion, charges, relocation, travaux: bien.grosTravaux * inflation };
}

const fluxDuBien = ({ encaisse, recuperees, gestion, charges, relocation, travaux }: Montants) => encaisse + recuperees - gestion - charges / 12 - relocation / 12 - travaux / 12;

const recettesDe = ({ encaisse, recuperees }: Montants) => 12 * (encaisse + recuperees);

const chargesNonRecuperees = ({ recuperees, gestion, charges, relocation }: Montants) => charges - 12 * recuperees + 12 * gestion + relocation;

type Loue = {
  readonly propriete: Propriete & { readonly location: MettreEnLocation };
  readonly debut: number;
  fin: number;
  premiereAnnee: Omit<FaitsLocation, 'regime'> | null;
};

type AnneeLouee = { readonly m: Montants; readonly frais: number };

type PlusValue = { readonly periode: Annee; readonly propriete: Propriete; readonly prixCessionNet: number; readonly personnes: 1 | 2 };

const actif = (loue: Loue, i: number) => loue.debut <= i && i < loue.fin;

abstract class Categorie {
  private impotPrecedent = 0;
  impotAnnee = 0;

  constructor(
    protected readonly loues: Loue[],
    protected readonly regime: RegimeFiscal,
    protected readonly bareme: Bareme,
  ) {}

  fluxMensuel(periode: Annee): number {
    const flux = this.loues.reduce((s, loue) => s + (actif(loue, periode.i) ? fluxDuBien(montants(loue, periode)) : 0), 0);
    return flux - this.impotPrecedent / 12;
  }

  cloturer(periode: Annee, fraisEmprunt: (p: Propriete) => number): void {
    const annees = this.actives(periode).map((loue) => {
      const m = montants(loue, periode);
      const p = loue.propriete;
      loue.premiereAnnee ??= { loyersAnnuels: 12 * m.encaisse, chargesAnnuelles: chargesNonRecuperees(m) };
      return { m, frais: fraisEmprunt(p) + (periode.i === loue.debut && loue.debut === p.achat ? p.faits.fraisGarantie : 0) };
    });
    this.impotAnnee = annees.length > 0 ? this.imposer(periode, annees) : this.inoccuper(periode);
    this.impotPrecedent = this.impotAnnee;
  }

  terminer(bien: string, i: number): void {
    for (const loue of this.loues) if (loue.propriete.bien.nom === bien && actif(loue, i)) loue.fin = i;
  }

  faits(): readonly (readonly [string, FaitsLocation])[] {
    return this.loues.map((l) => [l.propriete.bien.nom, { regime: this.regime, loyersAnnuels: l.premiereAnnee?.loyersAnnuels ?? 0, chargesAnnuelles: l.premiereAnnee?.chargesAnnuelles ?? 0 }]);
  }

  protected actives(periode: Annee): readonly Loue[] {
    return this.loues.filter((loue) => actif(loue, periode.i));
  }

  protected rang({ periode, propriete }: PlusValue): number {
    return this.loues.findIndex((l) => l.propriete.bien === propriete.bien && actif(l, periode.i));
  }

  protected plusValue({ periode, prixCessionNet, personnes }: PlusValue, j: number, amortissementsDeduits: number): number {
    const { faits, achat } = this.loues[j]!.propriete;
    const detention = periode.i - achat + 1;
    return impotPlusValue({ prixAchat: faits.prix, fraisNotaire: faits.fraisNotaire, prixCessionNet, detention, personnes, amortissementsDeduits }, this.bareme);
  }

  protected abstract imposer(periode: Annee, annees: readonly AnneeLouee[]): number;

  protected abstract inoccuper(periode: Annee): number;

  abstract impotRevente(vente: PlusValue): number;
}

class LocationNue extends Categorie {
  private readonly foncier: Foncier;

  constructor(loues: Loue[], regime: RegimeFiscal, trancheMarginale: number, bareme: Bareme) {
    super(loues, regime, bareme);
    this.foncier = new Foncier(regime, trancheMarginale, bareme);
  }

  ajouter(propriete: Loue['propriete'], debut: number): void {
    this.loues.push({ propriete, debut, fin: Infinity, premiereAnnee: null });
  }

  protected imposer(periode: Annee, annees: readonly AnneeLouee[]): number {
    const forfait = this.bareme.forfaitGestionParLocal.valeur;
    const recettes = annees.reduce((s, { m }) => s + 12 * m.encaisse, 0);
    const fraisEmprunt = annees.reduce((s, { frais }) => s + frais, 0);
    const autresCharges = annees.reduce((s, { m }) => s + (chargesNonRecuperees(m) + m.travaux + forfait), 0);
    return this.foncier.impot({ annee: periode.annee, recettes, fraisEmprunt, autresCharges });
  }

  protected inoccuper(periode: Annee): number {
    this.foncier.suspendre(periode.annee);
    return this.loues.some((l) => l.fin === periode.i) ? this.foncier.cesser(periode.annee - 1) : 0;
  }

  impotRevente(vente: PlusValue): number {
    const j = this.rang(vente);
    if (j < 0) return 0;
    const premier = this.loues.findIndex((l) => actif(l, vente.periode.i)) === j;
    return this.plusValue(vente, j, 0) + (premier ? this.foncier.reprise(vente.periode.annee) : 0);
  }

  fiscalite(): FiscaliteNue {
    return { regime: this.foncier.regimeApplique, impotRevenusFonciers: this.impotAnnee, deficitReportable: this.foncier.deficitReportable };
  }
}

class LocationsMeublees extends Categorie {
  private readonly activite: ActiviteMeublee;
  private readonly cotisation: CotisationFonciere;
  private cfeAnnee = 0;

  constructor(loues: Loue[], regime: RegimeFiscal, trancheMarginale: number, bareme: Bareme) {
    super(loues, regime, bareme);
    const amortissables = loues.map(({ propriete: { bien, faits, location } }) => {
      const meublee = location.meublee!;
      return { meublee, valeurLocaux: (bien.prix + faits.fraisNotaire) * (1 - meublee.partTerrain) };
    });
    this.activite = new ActiviteMeublee(regime === 'micro-bic', amortissables, trancheMarginale, bareme);
    this.cotisation = new CotisationFonciere(amortissables.map(({ meublee }) => meublee), bareme);
  }

  override fluxMensuel(periode: Annee): number {
    return super.fluxMensuel(periode) - this.cfe(periode) / 12;
  }

  override cloturer(periode: Annee, fraisEmprunt: (p: Propriete) => number): void {
    this.cfeAnnee = this.cfe(periode);
    super.cloturer(periode, fraisEmprunt);
    this.cotisation.encaisser(this.recettesParBien(periode));
  }

  private cfe(periode: Annee): number {
    return this.cotisation.due(periode.i, this.loues.flatMap((l, j) => (actif(l, periode.i) ? [j] : []))) * periode.inflation;
  }

  private recettesParBien(periode: Annee): readonly number[] {
    return this.loues.map((loue) => (actif(loue, periode.i) ? recettesDe(montants(loue, periode)) : 0));
  }

  franchissant(periode: Annee, franchit: (recettes: number) => boolean): string | null {
    let recettes = 0;
    for (const [j, r] of this.recettesParBien(periode).entries()) {
      recettes += r;
      if (franchit(recettes)) return this.loues[j]!.propriete.bien.nom;
    }
    return null;
  }

  protected imposer(periode: Annee, annees: readonly AnneeLouee[]): number {
    return this.activite.impot(
      periode.annee,
      annees.map(({ m, frais }) => ({ recettes: recettesDe(m), charges: frais + m.charges + 12 * m.gestion + m.relocation, grosTravaux: m.travaux })),
      this.cfeAnnee,
    );
  }

  protected inoccuper(): number {
    this.activite.suspendre();
    return 0;
  }

  impotRevente(vente: PlusValue): number {
    const j = this.rang(vente);
    return j < 0 ? 0 : this.plusValue(vente, j, this.activite.amortissementsDeduits(j));
  }

  fiscalite(): FiscaliteMeublee {
    return { regime: this.activite.regimeApplique, impotBic: this.impotAnnee, cfe: this.cfeAnnee, deficitReportable: this.activite.deficitReportable, amortissementsDeduits: this.activite.totalDeduit, amortissementsPerdus: this.activite.totalPerdu };
  }
}

class Locations {
  private nue: LocationNue | null;
  private readonly meublee: LocationsMeublees | null;

  constructor(
    proprietes: readonly Propriete[],
    nuPrevu: boolean,
    private readonly regimes: Regimes,
    private readonly trancheMarginale: number,
    private readonly bareme: Bareme,
  ) {
    const loues = proprietes
      .filter((p): p is Loue['propriete'] => p.location !== undefined)
      .map((propriete) => ({ propriete, debut: 0, fin: Infinity, premiereAnnee: null }));
    const meubles = loues.filter((l) => regimes.meubles.has(l.propriete.bien.nom));
    const nus = loues.filter((l) => !regimes.meubles.has(l.propriete.bien.nom));
    this.nue = nuPrevu ? new LocationNue(nus, regimes.foncier, trancheMarginale, bareme) : null;
    this.meublee = meubles.length > 0 ? new LocationsMeublees(meubles, regimes.bic, trancheMarginale, bareme) : null;
  }

  private get categories(): readonly Categorie[] {
    return [this.nue, this.meublee].filter((c): c is LocationNue | LocationsMeublees => c !== null);
  }

  ajouter(propriete: Loue['propriete'], debut: number): void {
    this.nue?.ajouter(propriete, debut);
  }

  fluxMensuel(periode: Annee): number {
    return this.categories.reduce((s, c) => s + c.fluxMensuel(periode), 0);
  }

  cloturer(periode: Annee, fraisEmprunt: (p: Propriete) => number): void {
    for (const c of this.categories) c.cloturer(periode, fraisEmprunt);
  }

  get impotAnnee(): number {
    return this.categories.reduce((s, c) => s + c.impotAnnee, 0);
  }

  impotRevente(vente: PlusValue): number {
    return this.categories.reduce((s, c) => s + c.impotRevente(vente), 0);
  }

  terminer(bien: string, i: number): void {
    for (const c of this.categories) c.terminer(bien, i);
  }

  meubleFranchissant(periode: Annee, franchit: (recettes: number) => boolean): string | null {
    return this.meublee?.franchissant(periode, franchit) ?? null;
  }

  fiscalite(impotRevente: number): FiscaliteLocative {
    return { impotRevente, ...(this.nue ? { nue: this.nue.fiscalite() } : {}), ...(this.meublee ? { meublee: this.meublee.fiscalite() } : {}) };
  }

  faits(): ReadonlyMap<string, FaitsLocation> {
    return new Map(this.categories.flatMap((c) => c.faits()));
  }
}

const chargesOccupant = (p: Propriete | undefined) => (p ? p.bien.taxeFonciere + p.bien.copropriete + p.bien.entretien + p.bien.assuranceHabitation + p.bien.grosTravaux : 0);

const enConstants = (p: Patrimoine, indice: number): Patrimoine => ({ liquide: p.liquide / indice, immobilier: p.immobilier / indice, netLiquidable: p.netLiquidable / indice });

const patrimoine = (liquide: number, immobilier: number): Patrimoine => ({ liquide, immobilier, netLiquidable: liquide + immobilier });

type AchatDiffere = {
  readonly entree: Entree;
  readonly bareme: Bareme;
  readonly placements: Placements;
  readonly livrets: Livrets;
  readonly periode: Annee;
  readonly haussePrix: number;
  readonly produitRevente: number;
  readonly encours: Encours;
  readonly location: MettreEnLocation | undefined;
  readonly dejaProprietaire: boolean;
};

type Liquidation = Pick<AchatDiffere, 'placements' | 'periode'> & { readonly trancheMarginale: number };

function liquiderAvec(produitRevente: number, { placements, periode, trancheMarginale }: Liquidation): { readonly disponible: number; readonly impotLiquidation: number } {
  const avant = placements.valeur;
  const liquide = placements.liquider(periode.i, trancheMarginale);
  return { disponible: liquide + produitRevente, impotLiquidation: avant - liquide };
}

function acheterPlusTard(achat: AcheterPlusTard, d: AchatDiffere): (Propriete & { readonly impotLiquidation: number }) | EchecDuBien {
  const { entree, bareme, placements, livrets, periode, haussePrix, produitRevente, encours, location, dejaProprietaire } = d;
  const { menage, biens } = entree;
  const bien = biens?.find((b) => b.nom === achat.bien);
  if (!bien) throw new Error(`Bien « ${achat.bien} » inconnu.`);
  const prix = bien.prix * haussePrix;
  const { disponible, impotLiquidation } = liquiderAvec(produitRevente, { placements, periode, trancheMarginale: menage.trancheMarginale });
  const fraisFormalites = achat.fraisFormalites * periode.inflation;
  const fraisNotaire = fraisDeNotaire(prix, fraisFormalites, bareme, majorationApplicable(achat, bareme, location !== undefined, dejaProprietaire));
  const { partFixe, taux } = achat.regleGarantie;
  const { mobilisable } = livrets;
  const { apport, garantie } = apportDiffere({ prix, fraisNotaire, regle: { partFixe: partFixe * periode.inflation, taux }, disponible, mobilisable });
  const revenusMensuels = (menage.revenusMensuels ?? []).reduce((s, r) => s + r, 0) * periode.inflation;
  const loyerMensuel = (location?.loyerMensuel ?? 0) * periode.loyers;
  const financement = financer({ pret: achat, prix, fraisNotaire, garantie, apport, epargneUtilisable: disponible + mobilisable, revenusMensuels, loyerMensuel, encours }, bareme);
  if ('raison' in financement) return { ...financement, bien: bien.nom };
  livrets.prelever(bien.nom, apport - disponible, periode.i);
  const replace = Math.max(0, disponible - apport);
  placements.verser(livrets.reconstituerAuPremierJanvierEtRendreLExcedent(replace, periode.i), periode.annee);
  const origineApport = { placementsVendus: disponible - produitRevente, produitRevente, replace };
  return { bien, ...financement, location: undefined, achat: periode.i, residence: !location, origineApport, impotLiquidation };
}

function simulerRegimes(entree: Entree, bareme: Bareme, scenario: Scenario, regimes: Regimes | undefined): ResultatScenario {
  const { anneeDepart, menage, hypotheses } = entree;
  const nom = scenario.nom;
  const infaisable = (raison: RaisonInfaisabilite): ResultatScenario => ({ nom, faisable: false, raison });
  const livrets = new Livrets(menage.epargnePrecaution, menage.epargnePrecautionUtilisable ?? false);
  const acquisition = acquerir(entree, bareme, scenario, regimes, livrets);
  if ('raison' in acquisition) return infaisable(raisonDeLAchat(acquisition, anneeDepart, 1));
  const { capitalDepart } = acquisition;
  const proprietes = [...acquisition.proprietes];
  const nuPrevu = scenario.evenements.some((e) => e.type === 'mettre-en-location' && !regimes?.meubles.has(e.bien));
  const loues = regimes ? new Locations(proprietes, nuPrevu, regimes, menage.trancheMarginale, bareme) : null;
  let occupe = proprietes.find((p) => !p.location);
  const acquis = [...proprietes];
  const placements = new Placements(scenario.enveloppe, menage.personnes, bareme);
  placements.verser(capitalDepart, anneeDepart);
  const revenusActivite = salairesRetenus((menage.revenusMensuels ?? []).map((r) => 12 * r), bareme);
  const pension = pensionRetenue(12 * (entree.retraite?.pensionMensuelle ?? 0), bareme);
  let logement = entree.logement;
  let haussePrix = 1;
  let inflationPassee = 1;
  let loyersPasses = 1;
  let lmp: RaisonInfaisabilite | null = null;
  const indices = hypotheses.reduce((l, h) => [...l, l.at(-1)! * (1 + h.inflation)], [1]);
  let impotsPayes = { courants: 0, constants: 0 };
  const payer = (impot: number, indice: number) => {
    impotsPayes = { courants: impotsPayes.courants + impot, constants: impotsPayes.constants + impot / indice };
    return impotsPayes;
  };
  const reventes = new Map<string, FaitsRevente>();
  const revendre = (annee: number): { readonly bien: string; readonly produit: number } | null => {
    const vente = scenario.evenements.find((e): e is Revendre => e.type === 'revendre' && e.annee === annee);
    const vendu = vente && proprietes.find((p) => p.bien.nom === vente.bien);
    if (!vendu) return null;
    proprietes.splice(proprietes.indexOf(vendu), 1);
    if (occupe === vendu) occupe = undefined;
    const prix = vendu.bien.prix * haussePrix;
    const frais = prix * vendu.bien.fraisRevente;
    const { capitalRembourse, indemnites } = vendu.credit.remboursementALaVente(bareme);
    const produitNet = prix - frais - capitalRembourse - indemnites;
    reventes.set(vendu.bien.nom, { annee, prix, frais, capitalRembourse, indemnites, produitNet });
    return { bien: vendu.bien.nom, produit: produitNet };
  };
  const aPlacer = (produit: number, periode: Annee) => {
    if (centimes(produit) >= 0) return { disponible: produit, impotLiquidation: 0 };
    return liquiderAvec(produit, { placements, periode, trancheMarginale: menage.trancheMarginale });
  };
  const emmenager = (annee: number, i: number) => {
    for (const e of scenario.evenements) {
      if (e.annee !== annee || e.type !== 'demenager') continue;
      if ('logement' in e) {
        logement = e.logement;
        occupe = undefined;
      } else {
        loues?.terminer(e.bien, i);
        occupe = proprietes.find((p) => p.bien.nom === e.bien);
      }
    }
  };
  const cloreAnnee = (periode: Annee, h: HypothesesAnnee, activite: boolean) => {
    const fraisEmprunt = new Map(proprietes.map((p) => [p.bien.nom, p.credit.releverFraisEmprunt()]));
    loues?.cloturer(periode, (p) => fraisEmprunt.get(p.bien.nom) ?? 0);
    const autresRevenus = (activite ? revenusActivite : pension) * periode.inflation;
    const meubleEnCause = lmp === null ? loues?.meubleFranchissant(periode, (recettes) => recettes > bareme.seuilRecettesLmp.valeur && recettes > autresRevenus) : null;
    if (meubleEnCause) lmp = { code: 'statut-lmp', annee: periode.annee, bien: meubleEnCause };
    inflationPassee *= 1 + h.inflation;
    loyersPasses *= 1 + h.hausseLoyers;
    haussePrix *= 1 + (h.haussePrixImmobilier ?? 0);
    let impotRevente = 0;
    let immobilier = 0;
    for (const p of proprietes) {
      const prixCessionNet = p.bien.prix * haussePrix * (1 - p.bien.fraisRevente);
      const impot = loues ? loues.impotRevente({ periode, propriete: p, prixCessionNet, personnes: menage.personnes }) : 0;
      impotRevente += impot;
      immobilier += prixCessionNet - p.credit.soldeALaVente(bareme) - impot;
    }
    const location = loues?.fiscalite(impotRevente);
    const grosTravaux = proprietes.reduce((s, p) => s + p.bien.grosTravaux, 0) * periode.inflation;
    return { impotRevente, immobilier, impotLocatif: loues?.impotAnnee ?? 0, cfe: location?.meublee?.cfe ?? 0, location, grosTravaux };
  };
  const trajectoire: PointTrajectoire[] = [];
  const activite = anneeDeRetraite(entree) - anneeDepart;
  let versementsMensuels = 0;
  for (const [i, h] of hypotheses.slice(0, activite).entries()) {
    const annee = anneeDepart + i;
    const periode: Annee = { i, annee, inflation: inflationPassee, loyers: loyersPasses };
    let impotLiquidation = 0;
    const revente = revendre(annee);
    const achat = i > 0 ? scenario.evenements.find((e): e is AcheterPlusTard => e.type === 'acheter' && e.annee === annee) : undefined;
    if (achat) {
      const location = scenario.evenements.find((e): e is MettreEnLocation => e.type === 'mettre-en-location' && e.annee === annee && e.bien === achat.bien);
      const encours = { credits: proprietes.reduce((s, p) => s + p.credit.chargeMensuelle(), 0), loyers: loyersEnCours(scenario.evenements, proprietes, annee, loyersPasses) };
      const dejaProprietaire = acquis.some((p) => p.residence);
      const achete = acheterPlusTard(achat, { entree, bareme, placements, livrets, periode, haussePrix, produitRevente: revente?.produit ?? 0, encours, location, dejaProprietaire });
      if ('raison' in achete) return infaisable(raisonDeLAchat(achete, annee, periode.inflation));
      impotLiquidation = achete.impotLiquidation;
      proprietes.push(achete);
      acquis.push(achete);
      if (!location) occupe = achete;
    } else if (revente) {
      const reste = aPlacer(revente.produit, periode);
      if (centimes(reste.disponible) < 0) return infaisable({ code: 'vente-inferieure-au-pret', annee, bien: revente.bien, montant: -reste.disponible / periode.inflation });
      impotLiquidation = reste.impotLiquidation;
      placements.verser(livrets.reconstituerAuPremierJanvierEtRendreLExcedent(reste.disponible, i), annee);
    }
    emmenager(annee, i);
    const location = i > 0 ? scenario.evenements.find((e): e is MettreEnLocation => e.type === 'mettre-en-location' && e.annee === annee) : undefined;
    const louee = location && proprietes.find((p) => p.bien.nom === location.bien);
    if (location && louee) loues?.ajouter({ ...louee, location }, i);
    const budget = menage.budgetMensuel * inflationPassee;
    const facteur = (1 + h.rendementPlacements) ** (1 / 12);
    const horsCredit =
      (occupe
        ? budget - (chargesOccupant(occupe) * inflationPassee) / 12
        : budget - logement.loyerMensuel * loyersPasses - logement.chargesMensuelles * inflationPassee) + (loues?.fluxMensuel(periode) ?? 0);
    let verse = 0;
    let reconstitution = 0;
    for (let mois = 1; mois <= 12; mois++) {
      const credit = proprietes.reduce((s, p) => s + p.credit.payerMois(), 0);
      const versement = horsCredit - credit;
      if (versement < 0) return infaisable({ code: 'cout-logement-superieur-au-budget', annee, bien: null, montant: -versement / inflationPassee });
      const place = livrets.reconstituerEtRendreLExcedent(versement, i, mois);
      placements.verser(place, annee);
      placements.croitre(facteur);
      verse += place;
      reconstitution += versement - place;
    }
    versementsMensuels += verse;
    livrets.cloreAnnee(h.tauxLivret);
    const { impotRevente, immobilier, impotLocatif, cfe, location: fiscalite, grosTravaux } = cloreAnnee(periode, h, true);
    if (lmp !== null) return infaisable(lmp);
    const impotPlacements = placements.impotALaLiquidation(i + 1, menage.trancheMarginale);
    const courants = patrimoine(placements.valeur - impotPlacements - impotLocatif + livrets.solde, immobilier);
    trajectoire.push({
      annee,
      grosTravaux,
      versements: verse + (i === 0 ? capitalDepart : 0),
      ...(livrets.utilisable ? { reconstitution } : {}),
      impots: impotPlacements + impotLocatif + impotRevente,
      impotsPayes: payer(impotLiquidation + impotLocatif + cfe, inflationPassee),
      courants,
      constants: enConstants(courants, inflationPassee),
      ...(fiscalite ? { location: fiscalite } : {}),
    });
  }
  const fiscalitesRetraite: { readonly location: FiscaliteLocative | undefined; readonly grosTravaux: number }[] = [];
  const vivreAnnee = (annee: number): AnneeImmobiliere => {
    const i = annee - anneeDepart;
    const h = hypotheses[i]!;
    const periode: Annee = { i, annee, inflation: inflationPassee, loyers: loyersPasses };
    emmenager(annee, i);
    let coutLogement = occupe ? chargesOccupant(occupe) * inflationPassee : 12 * (logement.loyerMensuel * loyersPasses + logement.chargesMensuelles * inflationPassee);
    const loyers = loues ? 12 * loues.fluxMensuel(periode) : 0;
    let credits = 0;
    for (let mois = 0; mois < 12; mois++) {
      for (const p of proprietes) {
        const credit = p.credit.payerMois();
        if (p === occupe) coutLogement += credit;
        else credits += credit;
      }
    }
    const { impotRevente, immobilier, impotLocatif, cfe, location, grosTravaux } = cloreAnnee(periode, h, false);
    fiscalitesRetraite.push({ location, grosTravaux });
    return { coutLogement, loyersNets: loyers - credits, impotLocatif, cfe, impotRevente, immobilier };
  };
  const retraitee = entree.retraite
    ? vivreLaRetraite({ retraite: entree.retraite, anneeDepart, trancheMarginale: menage.trancheMarginale, hypotheses, placements, livrets: livrets.solde, vivreAnnee })
    : null;
  if (lmp !== null) return infaisable(lmp);
  if (retraitee && 'montant' in retraitee) return infaisable({ code: 'deficit-retraite-non-finance', bien: null, ...retraitee });
  for (const [k, { annee, impots, impotsAnnee, liquide, immobilier, indice }] of (retraitee?.patrimoine ?? []).entries()) {
    const courants = patrimoine(liquide, immobilier);
    const { location, grosTravaux } = fiscalitesRetraite[k]!;
    trajectoire.push({
      annee,
      grosTravaux,
      versements: 0,
      ...(livrets.utilisable ? { reconstitution: 0 } : {}),
      impots,
      impotsPayes: payer(impotsAnnee, indice),
      courants,
      constants: enConstants(courants, indice),
      ...(location ? { location } : {}),
    });
  }
  const faitsLocations = loues?.faits() ?? new Map<string, FaitsLocation>();
  return {
    nom,
    faisable: true,
    trajectoire,
    faits: {
      anneePlafondPea: placements.anneePlafondPea,
      placements: {
        versementMensuelMoyen: versementsMensuels / (12 * activite),
        rendementAnnuelMoyen: hypotheses.slice(0, activite).reduce((f, h) => f * (1 + h.rendementPlacements), 1) ** (1 / activite) - 1,
      },
      chronologie: scenario.evenements,
      biens: acquis.map((p) => ({
        bien: p.bien.nom,
        achat: p.faits,
        origineApport: p.origineApport,
        ...(livrets.utilisable ? { epargnePrecaution: livrets.faits(p.bien.nom) } : {}),
        grosTravaux: p.bien.grosTravaux * indices[p.achat]!,
        location: faitsLocations.get(p.bien.nom) ?? null,
        revente: reventes.get(p.bien.nom) ?? null,
      })),
    },
    retraite: retraitee?.retraite ?? null,
  };
}
