import { anneeDeRetraite, derniereAnneeDAchat, REGIMES_MEUBLES, simuler, type AcheterImmediatement, type AcheterPlusTard, type Entree, type Enveloppe, type Evenement, type Logement, type Meublee, type MettreEnLocation, type RegleGarantie, type Scenario } from '../moteur/simuler';
import type { Projet } from './saisie';

export type Financement = Pick<AcheterImmediatement, 'fraisFormalites' | 'dureeMois' | 'assurances' | 'tauxAnnuel'>;

export type Location = Omit<MettreEnLocation, 'type' | 'annee' | 'bien' | 'meublee'>;

export type ResidenceSaisie = {
  readonly bien: string;
  readonly apport: number;
  readonly fraisGarantie: number;
  readonly financement: Financement;
  readonly tauxFutur: number;
  readonly anneesAvantAchat: number;
};

export type LocatifSaisi = { readonly bien: string; readonly apport: number; readonly fraisGarantie: number; readonly financement: Financement; readonly location: Location; readonly meublee?: Meublee };

export type Demenagement = { readonly annee: number; readonly bien: string; readonly logement: Logement; readonly location: Location };

export type SaisieModeles = {
  readonly anneeDepart: number;
  readonly enveloppe: Enveloppe;
  readonly regleGarantie: RegleGarantie;
  readonly residence: ResidenceSaisie;
  readonly locatifs: readonly LocatifSaisi[];
  readonly demenagements: Readonly<Partial<Record<Projet, Demenagement>>>;
};

export type RaisonModele = 'sans-bien-locatif' | 'retraite-trop-proche' | 'locatif-meuble-differe' | 'plafond-micro-depasse';

export type NonPropose = { readonly nom: string; readonly raison: RaisonModele };

export type ScenariosProposes = { readonly scenarios: readonly Scenario[]; readonly nonProposes: readonly NonPropose[] };

type Suite = readonly Evenement[] | RaisonModele;

type Proposition = { readonly nom: string; readonly suite: Suite };

type Contexte = {
  readonly saisie: SaisieModeles;
  readonly demenagementsDuLocataire: readonly Evenement[];
  readonly derniereAnneeDAchat: number;
  readonly faisable: (evenements: readonly Evenement[]) => boolean;
};

type ContexteDuProjet = Contexte & { readonly demenagement: Demenagement; readonly anneeRetraite: number };

type Modele<C extends Contexte> = { readonly nom: string; readonly suites: (c: C, nom: string) => readonly Proposition[] };

export type Groupe = { readonly nom: string } & (
  | { readonly projet: null; readonly modeles: readonly Modele<Contexte>[] }
  | { readonly projet: Projet; readonly retourALaRetraite: boolean; readonly modeles: readonly Modele<ContexteDuProjet>[] }
);

type AchatSaisi = Pick<ResidenceSaisie, 'bien' | 'apport' | 'fraisGarantie' | 'financement'>;

const acheterImmediatement = ({ anneeDepart }: SaisieModeles, { bien, apport, fraisGarantie, financement }: AchatSaisi): AcheterImmediatement => ({
  type: 'acheter',
  annee: anneeDepart,
  bien,
  ...financement,
  apport,
  fraisGarantie,
});

const acheterPlusTard = ({ residence, regleGarantie }: SaisieModeles, annee: number, { bien, financement }: Pick<AchatSaisi, 'bien' | 'financement'> = residence): AcheterPlusTard => ({
  type: 'acheter',
  annee,
  bien,
  ...financement,
  tauxAnnuel: residence.tauxFutur,
  regleGarantie,
});

const louer = (annee: number, bien: string, location: Location, meublee?: Meublee): MettreEnLocation => ({
  type: 'mettre-en-location',
  annee,
  bien,
  ...location,
  ...(meublee ? { meublee } : {}),
});

const demenager = (annee: number, logement: Logement): Evenement => ({ type: 'demenager', annee, logement });

const acheterDesLeDebut = (saisie: SaisieModeles) => acheterImmediatement(saisie, saisie.residence);

const investirDesLeDebut = (saisie: SaisieModeles, l: LocatifSaisi) => [acheterImmediatement(saisie, l), louer(saisie.anneeDepart, l.bien, l.location, l.meublee)];

const nommer = ({ locatifs }: SaisieModeles, nom: string, avecLeBien: string) => (locatifs.length === 1 ? nom : avecLeBien);

const seul = (nom: string, suite: Suite) => [{ nom, suite }];

function premiereFaisable(debut: number, fin: number, suite: (annee: number) => readonly Evenement[], faisable: Contexte['faisable']): Suite {
  if (fin < debut) return 'retraite-trop-proche';
  const annees = Array.from({ length: fin - debut + 1 }, (_, k) => debut + k);
  return suite(annees.find((a) => faisable(suite(a))) ?? debut);
}

export const RESTER_LOCATAIRE = {
  nom: 'Rester locataire',
  suites: ({ demenagementsDuLocataire }, nom) => seul(nom, demenagementsDuLocataire),
} as const satisfies Modele<Contexte>;

export const ACHETER_ET_Y_VIVRE = {
  nom: 'Acheter et y vivre',
  suites: ({ saisie }, nom) => seul(nom, [acheterDesLeDebut(saisie)]),
} as const satisfies Modele<Contexte>;

export const ACHETER_LOUER_PUIS_REVENIR = {
  nom: 'Acheter, louer mon logement, puis y revenir',
  suites: ({ saisie, demenagement: { annee, logement, location }, anneeRetraite }, nom) =>
    seul(nom, [acheterDesLeDebut(saisie), demenager(annee, logement), louer(annee, saisie.residence.bien, location), { type: 'demenager', annee: anneeRetraite, bien: saisie.residence.bien }]),
} as const satisfies Modele<ContexteDuProjet>;

const quitterEtRacheter = <N extends string>(nom: N, quitter: (residence: string, demenagement: Demenagement) => Evenement) =>
  ({
    nom,
    suites: ({ saisie, demenagement }, nom) =>
      seul(nom, [acheterDesLeDebut(saisie), quitter(saisie.residence.bien, demenagement), acheterPlusTard(saisie, demenagement.annee, { ...saisie.residence, bien: demenagement.bien })]),
  }) as const satisfies Modele<ContexteDuProjet>;

const revendreEtRacheter = <N extends string>(nom: N) => quitterEtRacheter(nom, (bien, { annee }) => ({ type: 'revendre', annee, bien }));

const garderEtRacheter = <N extends string>(nom: N) => quitterEtRacheter(nom, (bien, { annee, location }) => louer(annee, bien, location));

export const REVENDRE_ET_RACHETER_LA_BAS = revendreEtRacheter('Acheter, revendre, racheter là-bas');

export const GARDER_ET_RACHETER_LA_BAS = garderEtRacheter('Acheter, garder et louer mon logement, acheter là-bas');

export const REVENDRE_ET_RACHETER_PLUS_GRAND = revendreEtRacheter('Acheter, revendre, racheter plus grand');

export const GARDER_ET_RACHETER_PLUS_GRAND = garderEtRacheter('Acheter, garder et louer mon logement, acheter plus grand');

export const LOCATAIRE_ET_BIEN_LOCATIF = {
  nom: 'Locataire + bien locatif',
  suites: ({ saisie, demenagementsDuLocataire }, nom) => {
    if (saisie.locatifs.length === 0) return seul(nom, 'sans-bien-locatif');
    return saisie.locatifs.map((l) => ({
      nom: nommer(saisie, nom, `Locataire + ${l.bien}`),
      suite: [...investirDesLeDebut(saisie, l), ...demenagementsDuLocataire],
    }));
  },
} as const satisfies Modele<Contexte>;

export const LOUER_PUIS_ACHETER = {
  nom: 'Louer puis acheter',
  suites: ({ saisie, derniereAnneeDAchat }, nom) => {
    const annee = saisie.anneeDepart + saisie.residence.anneesAvantAchat;
    return seul(nom, annee > derniereAnneeDAchat ? 'retraite-trop-proche' : [acheterPlusTard(saisie, annee)]);
  },
} as const satisfies Modele<Contexte>;

export const INVESTIR_AVANT_D_HABITER = {
  nom: 'Investir avant d’habiter',
  suites: ({ saisie, derniereAnneeDAchat, faisable }, nom) => {
    const [l] = saisie.locatifs;
    if (!l) return seul(nom, 'sans-bien-locatif');
    const suite = (annee: number) => [...investirDesLeDebut(saisie, l), acheterPlusTard(saisie, annee)];
    return seul(nommer(saisie, nom, `Investir dans ${l.bien} avant d’habiter`), premiereFaisable(saisie.anneeDepart + saisie.residence.anneesAvantAchat, derniereAnneeDAchat, suite, faisable));
  },
} as const satisfies Modele<Contexte>;

export const RESIDENCE_PUIS_LOCATIF = {
  nom: 'Résidence principale puis locatif',
  suites: ({ saisie, derniereAnneeDAchat, faisable }, nom) => {
    const [l] = saisie.locatifs;
    if (!l) return seul(nom, 'sans-bien-locatif');
    if (l.location.regime && REGIMES_MEUBLES.includes(l.location.regime)) return seul(nom, 'locatif-meuble-differe');
    const suite = (annee: number) => [acheterDesLeDebut(saisie), acheterPlusTard(saisie, annee, l), louer(annee, l.bien, l.location)];
    return seul(nommer(saisie, nom, `Résidence principale puis ${l.bien}`), premiereFaisable(saisie.anneeDepart + 1, derniereAnneeDAchat, suite, faisable));
  },
} as const satisfies Modele<Contexte>;

function propositions(groupe: Groupe, commun: Omit<Contexte, 'demenagementsDuLocataire'>, entree: Omit<Entree, 'scenarios'>): readonly Proposition[] {
  if (groupe.projet === null) return groupe.modeles.flatMap((m) => m.suites({ ...commun, demenagementsDuLocataire: [] }, m.nom));
  const demenagement = commun.saisie.demenagements[groupe.projet];
  if (!demenagement) throw new Error(`${groupe.nom}\u202f: projet non prévu`);
  const anneeRetraite = anneeDeRetraite(entree);
  const demenagementsDuLocataire = [demenager(demenagement.annee, demenagement.logement), ...(groupe.retourALaRetraite ? [demenager(anneeRetraite, entree.logement)] : [])];
  return groupe.modeles.flatMap((m) => m.suites({ ...commun, demenagementsDuLocataire, demenagement, anneeRetraite }, m.nom));
}

export function proposer(groupe: Groupe, saisie: SaisieModeles, entree: Omit<Entree, 'scenarios'>): ScenariosProposes {
  const scenario = (nom: string, evenements: readonly Evenement[]): Scenario => ({ nom, enveloppe: saisie.enveloppe, evenements });
  const faisable = (evenements: readonly Evenement[]) => simuler({ ...entree, scenarios: [scenario('essai', evenements)] }).scenarios[0]?.faisable === true;
  const scenarios: Scenario[] = [];
  const nonProposes: NonPropose[] = [];
  for (const { nom, suite } of propositions(groupe, { saisie, derniereAnneeDAchat: derniereAnneeDAchat(entree, saisie.enveloppe), faisable }, entree)) {
    if (typeof suite === 'string') nonProposes.push({ nom, raison: suite });
    else scenarios.push(scenario(nom, suite));
  }
  return { scenarios, nonProposes };
}
