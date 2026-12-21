import type { HypothesesAnnee } from './simuler';

export type NomProfil = 'pessimiste' | 'prudent' | 'favorable';

export type HypothesesMarcheAnnee = HypothesesAnnee & { readonly haussePrixImmobilier: number };

export type ValeurSourcee = { readonly valeur: number; readonly source: string; readonly date: string };

export type Profil = { readonly [K in keyof HypothesesMarcheAnnee]: ValeurSourcee };

const NOTE = 'docs/research/hypotheses-marche.md';
const DATE = '2026-12-21';
const sourcee = (valeur: number, source: string): ValeurSourcee => ({ valeur, source: `${source} ; ${NOTE}`, date: DATE });

const ACTIONS = 'UBS Global Investment Returns Yearbook 2025 et 2026 (Dimson, Marsh, Staunton)';
const PRIX = 'Insee, indices Notaires-Insee des prix des logements anciens, IR n° 284 du 24/11/2026';
const LOYERS = 'Insee Focus n° 152 du 18/04/2019 ; Insee, indice des loyers d’habitation';
const INFLATION = 'Banque de France, projections macroéconomiques du 18/12/2026 ; cible de la BCE';
const LIVRET = 'service-public.gouv.fr F2365, taux du 01/08/2026';

export const PROFILS: Readonly<Record<NomProfil, Profil>> = {
  pessimiste: {
    rendementPlacements: sourcee(0.04, ACTIONS),
    haussePrixImmobilier: sourcee(0.005, PRIX),
    hausseLoyers: sourcee(0.015, LOYERS),
    inflation: sourcee(0.025, INFLATION),
    tauxLivret: sourcee(0.017, LIVRET),
  },
  prudent: {
    rendementPlacements: sourcee(0.06, ACTIONS),
    haussePrixImmobilier: sourcee(0.02, PRIX),
    hausseLoyers: sourcee(0.02, LOYERS),
    inflation: sourcee(0.02, INFLATION),
    tauxLivret: sourcee(0.017, LIVRET),
  },
  favorable: {
    rendementPlacements: sourcee(0.07, ACTIONS),
    haussePrixImmobilier: sourcee(0.03, PRIX),
    hausseLoyers: sourcee(0.025, LOYERS),
    inflation: sourcee(0.015, INFLATION),
    tauxLivret: sourcee(0.017, LIVRET),
  },
};

export const FRAIS_REVENTE = sourcee(0.06, 'Autorité de la concurrence, avis n° 23-A-07 du 02/06/2023');
export const VACANCE = sourcee(0.05, 'Clameur, dossier de presse du 28/04/2026');
export const GESTION = sourcee(0.1, 'Rapport « Louer en confiance », M. Nogal, juin 2019');
export const GROS_TRAVAUX_M2 = sourcee(25, 'SDES, compte du logement 2025');
export const MOBILIER = sourcee(5000, 'Valeur prudente sans source primaire, durée BOI-BIC-AMT-10-40-30');

type CleKrach = 'rendementPlacements' | 'haussePrixImmobilier';

export type TauxKrach<T = number> = Readonly<Record<CleKrach, T>>;

export type EvenementMarche<T = number> =
  | ({ readonly type: 'krach'; readonly annee: number } & TauxKrach<T>)
  | { readonly type: 'stagnation'; readonly debut: number; readonly duree: number }
  | { readonly type: 'crise-japonaise'; readonly debut: number };

export type EntreeSerie = ({ readonly profil: NomProfil } | { readonly valeurs: HypothesesMarcheAnnee }) & {
  readonly anneeDepart: number;
  readonly annees: number;
  readonly evenementsMarche: readonly EvenementMarche[];
};

type TauxPartiels<T = number> = { readonly [K in keyof HypothesesMarcheAnnee]?: T | number };

export type Periode = { readonly debut: number; readonly fin: number };

export type TauxImposes<T = number> = Periode & { readonly taux: TauxPartiels<T> };

const KRACH = {
  rendementPlacements: sourcee(-0.45, 'Arrondi de −42,68%, CAC 40 en 2008, dépêche AFP du 31/12/2008'),
  haussePrixImmobilier: sourcee(-0.1, 'Arrondi de −9,3%, Insee, indices Notaires-Insee des prix des logements anciens, T2 2009'),
} as const;

export const STAGNATION = {
  rendementPlacements: sourcee(0, 'Nikkei 225, sommet du 29/12/1989 dépassé le 22/02/2024'),
  haussePrixImmobilier: sourcee(0, 'Nikkei 225, sommet du 29/12/1989 dépassé le 22/02/2024'),
} as const;

const NIKKEI = 'Bureau des statistiques du Japon, Statistiques historiques, tableau 14-26, Nikkei 225 en fin d’année';
const TERRAINS_JAPON = 'BRI, prix résidentiels nominaux du Japon, série Q.JP.N.628';
const PRIX_JAPON = 'Bureau des statistiques du Japon, indice des prix à la consommation, base 2020, publié le 18/12/2026';
const LIVRET_JAPON = 'Arrêté du 27/01/2021 (NOR ECOT2101218A) appliqué à l’inflation et au taux au jour le jour japonais (OCDE, IRSTCI)';

export const CRISE_JAPONAISE: readonly { readonly duree: number; readonly valeurs: Profil }[] = [
  {
    duree: 3,
    valeurs: {
      rendementPlacements: sourcee(-0.242, NIKKEI),
      haussePrixImmobilier: sourcee(-0.035, TERRAINS_JAPON),
      hausseLoyers: sourcee(0.026, PRIX_JAPON),
      inflation: sourcee(0.027, PRIX_JAPON),
      tauxLivret: sourcee(0.046, LIVRET_JAPON),
    },
  },
  {
    duree: 7,
    valeurs: {
      rendementPlacements: sourcee(0, NIKKEI),
      haussePrixImmobilier: sourcee(-0.024, TERRAINS_JAPON),
      hausseLoyers: sourcee(0.012, PRIX_JAPON),
      inflation: sourcee(0.006, PRIX_JAPON),
      tauxLivret: sourcee(0.01, LIVRET_JAPON),
    },
  },
];

export const DUREE_CRISE_JAPONAISE = CRISE_JAPONAISE.reduce((total, phase) => total + phase.duree, 0);

const valeursDe = (p: Profil): HypothesesMarcheAnnee => ({
  rendementPlacements: p.rendementPlacements.valeur,
  haussePrixImmobilier: p.haussePrixImmobilier.valeur,
  hausseLoyers: p.hausseLoyers.valeur,
  inflation: p.inflation.valeur,
  tauxLivret: p.tauxLivret.valeur,
});

export function periodeEvenementMarche(e: EvenementMarche<unknown>): Periode {
  switch (e.type) {
    case 'krach':
      return { debut: e.annee, fin: e.annee };
    case 'stagnation':
      return { debut: e.debut, fin: e.debut + e.duree - 1 };
    case 'crise-japonaise':
      return { debut: e.debut, fin: e.debut + DUREE_CRISE_JAPONAISE - 1 };
  }
}

const tauxBourseEtImmobilier = ({ rendementPlacements, haussePrixImmobilier }: typeof KRACH | typeof STAGNATION): Pick<HypothesesMarcheAnnee, 'rendementPlacements' | 'haussePrixImmobilier'> => ({ rendementPlacements: rendementPlacements.valeur, haussePrixImmobilier: haussePrixImmobilier.valeur });

export const TAUX_KRACH: TauxKrach = tauxBourseEtImmobilier(KRACH);

function phases<T>(e: EvenementMarche<T>): readonly { readonly duree: number; readonly taux: TauxPartiels<T> }[] {
  switch (e.type) {
    case 'krach':
      return [{ duree: 1, taux: { rendementPlacements: e.rendementPlacements, haussePrixImmobilier: e.haussePrixImmobilier } }];
    case 'stagnation':
      return [{ duree: e.duree, taux: tauxBourseEtImmobilier(STAGNATION) }];
    case 'crise-japonaise':
      return CRISE_JAPONAISE.map(({ duree, valeurs }) => ({ duree, taux: valeursDe(valeurs) }));
  }
}

const tauxAnnuels = (e: EvenementMarche): readonly TauxPartiels[] => phases(e).flatMap(({ duree, taux }) => Array.from({ length: duree }, () => taux));

export function tauxImposes<T>(e: EvenementMarche<T>): readonly TauxImposes<T>[] {
  let debut = periodeEvenementMarche(e).debut;
  return phases(e).map(({ duree, taux }) => {
    const periode = { debut, fin: debut + duree - 1, taux };
    debut += duree;
    return periode;
  });
}

const tauxRefuses = (taux: TauxPartiels) =>
  Object.entries(taux)
    .filter(([, v]) => !(Number.isFinite(v) && v > -1))
    .map(([cle, v]) => `${cle} ${v} : doit être un taux fini supérieur à −100%`);

function tauxImposesParAnnee(anneeDepart: number, annees: number, evenementsMarche: readonly EvenementMarche[]): Map<number, TauxPartiels> {
  const erreurs: string[] = [];
  if (!(Number.isInteger(annees) && annees > 0)) erreurs.push(`aucune année à simuler (${annees})`);
  const derniere = anneeDepart + annees - 1;
  const parAnnee = new Map<number, TauxPartiels>();
  for (const e of evenementsMarche) {
    if (e.type === 'stagnation' && !(Number.isInteger(e.duree) && e.duree > 0)) erreurs.push(`stagnation de durée ${e.duree} : doit être un entier positif`);
    erreurs.push(...phases(e).flatMap(({ taux }) => tauxRefuses(taux)));
    const { debut } = periodeEvenementMarche(e);
    for (const [rang, taux] of tauxAnnuels(e).entries()) {
      const a = debut + rang;
      if (!Number.isInteger(a)) erreurs.push(`${a} : doit être une année entière`);
      else if (a < anneeDepart || a > derniere) erreurs.push(`${a} : hors de ${anneeDepart}-${derniere}`);
      else if (parAnnee.has(a)) erreurs.push(`${a} : deux événements de marché la même année`);
      else parAnnee.set(a, taux);
    }
  }
  if (erreurs.length > 0) throw new Error(`Hypothèses refusées : ${erreurs.join(' ; ')}.`);
  return parAnnee;
}

export const valeursDuProfil = (profil: NomProfil): HypothesesMarcheAnnee => valeursDe(PROFILS[profil]);

function validerValeurs(valeurs: HypothesesMarcheAnnee): HypothesesMarcheAnnee {
  const erreurs = tauxRefuses(valeurs);
  if (erreurs.length > 0) throw new Error(`Hypothèses refusées : ${erreurs.join(' ; ')}.`);
  return valeurs;
}

export function serieHypotheses(entree: EntreeSerie): HypothesesMarcheAnnee[] {
  const { anneeDepart, annees, evenementsMarche } = entree;
  const valeurs = 'profil' in entree ? valeursDuProfil(entree.profil) : validerValeurs(entree.valeurs);
  const imposes = tauxImposesParAnnee(anneeDepart, annees, evenementsMarche);
  return Array.from({ length: annees }, (_, i) => ({ ...valeurs, ...imposes.get(anneeDepart + i) }));
}
