import { derniereAnneeDAchat, REGIMES_MEUBLES, simuler, type Acheter, type Entree, type Enveloppe, type Evenement, type Logement, type Meublee, type MettreEnLocation, type Scenario } from '../moteur/simuler';

export type Financement = Pick<Acheter, 'fraisGarantie' | 'fraisFormalites' | 'dureeMois' | 'assurances' | 'tauxAnnuel'>;

export type Location = Omit<MettreEnLocation, 'type' | 'annee' | 'bien' | 'meublee'>;

export type ResidenceSaisie = {
  readonly bien: string;
  readonly apport: number;
  readonly financement: Financement;
  readonly tauxFutur: number;
  readonly anneesAvantAchat: number;
};

export type LocatifSaisi = { readonly bien: string; readonly apport: number; readonly financement: Financement; readonly location: Location; readonly meublee?: Meublee };

export type SaisieModeles = {
  readonly anneeDepart: number;
  readonly enveloppe: Enveloppe;
  readonly residence?: ResidenceSaisie;
  readonly locatifs: readonly LocatifSaisi[];
  readonly demenagement?: { readonly annee: number; readonly logement: Logement; readonly location: Location; readonly bien?: string };
  readonly retour?: { readonly annee: number; readonly logement: Logement };
};

export type RaisonModele = 'sans-residence' | 'sans-bien-locatif' | 'sans-demenagement' | 'sans-bien-equivalent' | 'achat-apres-demenagement' | 'retour-apres-revente' | 'achat-l-annee-du-rachat' | 'meme-suite' | 'retraite-trop-proche' | 'locatif-meuble-differe' | 'plafond-micro-depasse';

export type NonPropose = { readonly nom: string; readonly raison: RaisonModele };

export type ScenariosProposes = { readonly scenarios: readonly Scenario[]; readonly nonProposes: readonly NonPropose[] };

type Suite = readonly Evenement[] | RaisonModele;

type Contexte = { readonly saisie: SaisieModeles; readonly derniereAnneeDAchat: number; readonly faisable: (evenements: readonly Evenement[]) => boolean };

type Modele = { readonly nom: string; readonly suites: (c: Contexte, nom: string) => readonly { readonly nom: string; readonly suite: Suite }[] };

const acheter = (annee: number, bien: string, financement: Financement, apport?: number): Acheter => ({
  type: 'acheter',
  annee,
  bien,
  ...financement,
  ...(apport === undefined ? {} : { apport }),
});

const louer = (annee: number, bien: string, location: Location, meublee?: Meublee): MettreEnLocation => ({
  type: 'mettre-en-location',
  annee,
  bien,
  ...location,
  ...(meublee ? { meublee } : {}),
});

const differe = (r: ResidenceSaisie, annee: number, bien = r.bien) => acheter(annee, bien, { ...r.financement, tauxAnnuel: r.tauxFutur });

function deLocataire({ demenagement, retour }: SaisieModeles): readonly Evenement[] {
  return [
    ...(demenagement ? [{ type: 'demenager' as const, annee: demenagement.annee, logement: demenagement.logement }] : []),
    ...(retour ? [{ type: 'demenager' as const, annee: retour.annee, logement: retour.logement }] : []),
  ];
}

function louerPuisRevenir({ residence, demenagement, retour }: SaisieModeles, achat: number): Suite {
  if (!residence) return 'sans-residence';
  if (!demenagement) return [];
  if (achat >= demenagement.annee) return 'achat-apres-demenagement';
  return [
    { type: 'demenager', annee: demenagement.annee, logement: demenagement.logement },
    louer(demenagement.annee, residence.bien, demenagement.location),
    ...(retour ? [{ type: 'demenager' as const, annee: retour.annee, bien: residence.bien }] : []),
  ];
}

const avec = (avant: readonly Evenement[], apres: Suite): Suite => (typeof apres === 'string' ? apres : [...avant, ...apres]);

function revendrePuisRacheter({ residence, demenagement, retour }: SaisieModeles): Suite {
  if (!residence) return 'sans-residence';
  if (!demenagement) return [];
  if (!demenagement.bien) return 'sans-bien-equivalent';
  if (retour) return 'retour-apres-revente';
  return [{ type: 'revendre', annee: demenagement.annee, bien: residence.bien }, differe(residence, demenagement.annee, demenagement.bien)];
}

function auDemenagement(saisie: SaisieModeles, achat: number): Suite {
  if (!saisie.demenagement || saisie.retour) return louerPuisRevenir(saisie, achat);
  if (achat >= saisie.demenagement.annee) return 'achat-apres-demenagement';
  return revendrePuisRacheter(saisie);
}

const premierLocatif = (s: SaisieModeles) => s.locatifs[0];

const seul = (nom: string, suite: Suite) => [{ nom, suite }];

function premiereFaisable(debut: number, fin: number, suite: (annee: number) => Suite, faisable: Contexte['faisable'], horsDelai: RaisonModele): Suite {
  if (fin < debut) return horsDelai;
  const annees = Array.from({ length: fin - debut + 1 }, (_, k) => debut + k);
  const annee = annees.find((a) => {
    const s = suite(a);
    return typeof s !== 'string' && faisable(s);
  });
  return suite(annee ?? debut);
}

export const MODELES = [
  { nom: 'Rester locataire', suites: ({ saisie }, nom) => seul(nom, deLocataire(saisie)) },
  {
    nom: 'Acheter la résidence principale',
    suites: ({ saisie }, nom) => {
      const r = saisie.residence;
      if (!r) return seul(nom, 'sans-residence');
      const achat = acheter(saisie.anneeDepart, r.bien, r.financement, r.apport);
      return seul(nom, avec([achat], revendrePuisRacheter(saisie)));
    },
  },
  {
    nom: 'Acheter puis redevenir locataire',
    suites: ({ saisie }, nom) => {
      const r = saisie.residence;
      if (!r) return seul(nom, 'sans-residence');
      if (!saisie.demenagement) return seul(nom, 'sans-demenagement');
      return seul(nom, [acheter(saisie.anneeDepart, r.bien, r.financement, r.apport), { type: 'revendre', annee: saisie.demenagement.annee, bien: r.bien }, ...deLocataire(saisie)]);
    },
  },
  {
    nom: 'Acheter puis louer la résidence principale',
    suites: ({ saisie }, nom) => {
      const r = saisie.residence;
      if (!r) return seul(nom, 'sans-residence');
      if (!saisie.demenagement) return seul(nom, 'sans-demenagement');
      return seul(nom, avec([acheter(saisie.anneeDepart, r.bien, r.financement, r.apport)], louerPuisRevenir(saisie, saisie.anneeDepart)));
    },
  },
  {
    nom: 'Locataire + bien locatif',
    suites: ({ saisie }, nom) => {
      if (saisie.locatifs.length === 0) return seul(nom, 'sans-bien-locatif');
      return saisie.locatifs.map((l) => ({
        nom: saisie.locatifs.length === 1 ? nom : `Locataire + ${l.bien}`,
        suite: [acheter(saisie.anneeDepart, l.bien, l.financement, l.apport), louer(saisie.anneeDepart, l.bien, l.location, l.meublee), ...deLocataire(saisie)],
      }));
    },
  },
  {
    nom: 'Louer puis acheter',
    suites: ({ saisie, derniereAnneeDAchat }, nom) => {
      const r = saisie.residence;
      if (!r) return seul(nom, 'sans-residence');
      const annee = saisie.anneeDepart + r.anneesAvantAchat;
      if (!saisie.demenagement && annee > derniereAnneeDAchat) return seul(nom, 'retraite-trop-proche');
      return seul(nom, avec([differe(r, annee)], auDemenagement(saisie, annee)));
    },
  },
  {
    nom: 'Investir avant d’habiter',
    suites: ({ saisie, derniereAnneeDAchat, faisable }, nom) => {
      const r = saisie.residence;
      const l = premierLocatif(saisie);
      if (!r) return seul(nom, 'sans-residence');
      if (!l) return seul(nom, 'sans-bien-locatif');
      const d = saisie.anneeDepart;
      const fin = saisie.demenagement ? saisie.demenagement.annee - 1 : derniereAnneeDAchat;
      const suite = (annee: number) => avec([acheter(d, l.bien, l.financement, l.apport), louer(d, l.bien, l.location, l.meublee), differe(r, annee)], auDemenagement(saisie, annee));
      return seul(nom, premiereFaisable(d + r.anneesAvantAchat, fin, suite, faisable, saisie.demenagement ? 'achat-apres-demenagement' : 'retraite-trop-proche'));
    },
  },
  {
    nom: 'Résidence principale puis locatif',
    suites: ({ saisie, derniereAnneeDAchat, faisable }, nom) => {
      const r = saisie.residence;
      const l = premierLocatif(saisie);
      if (!r) return seul(nom, 'sans-residence');
      if (!l) return seul(nom, 'sans-bien-locatif');
      if (l.location.regime && REGIMES_MEUBLES.includes(l.location.regime)) return seul(nom, 'locatif-meuble-differe');
      const d = saisie.anneeDepart;
      const suite = (annee: number): Suite =>
        !saisie.retour && saisie.demenagement?.annee === annee
          ? 'achat-l-annee-du-rachat'
          : avec([acheter(d, r.bien, r.financement, r.apport), acheter(annee, l.bien, { ...l.financement, tauxAnnuel: r.tauxFutur }), louer(annee, l.bien, l.location)], auDemenagement(saisie, d));
      return seul(nom, premiereFaisable(d + 1, derniereAnneeDAchat, suite, faisable, 'retraite-trop-proche'));
    },
  },
] as const satisfies readonly Modele[];

export type NomModele = (typeof MODELES)[number]['nom'];

export function proposer(saisie: SaisieModeles, entree: Omit<Entree, 'scenarios'>): ScenariosProposes {
  const scenario = (nom: string, evenements: readonly Evenement[]): Scenario => ({ nom, enveloppe: saisie.enveloppe, evenements });
  const faisable = (evenements: readonly Evenement[]) => simuler({ ...entree, scenarios: [scenario('essai', evenements)] }).scenarios[0]?.faisable === true;
  const scenarios: Scenario[] = [];
  const nonProposes: NonPropose[] = [];
  for (const modele of MODELES) {
    for (const { nom, suite } of modele.suites({ saisie, derniereAnneeDAchat: derniereAnneeDAchat(entree, saisie.enveloppe), faisable }, modele.nom)) {
      if (typeof suite === 'string') nonProposes.push({ nom, raison: suite });
      else if (scenarios.some((s) => JSON.stringify(s.evenements) === JSON.stringify(suite))) nonProposes.push({ nom, raison: 'meme-suite' });
      else scenarios.push(scenario(nom, suite));
    }
  }
  return { scenarios, nonProposes };
}
