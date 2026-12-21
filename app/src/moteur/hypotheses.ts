import type { HypothesesAnnee } from './simuler';

export type NomProfil = 'prudent' | 'central' | 'favorable';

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
  prudent: {
    rendementPlacements: sourcee(0.04, ACTIONS),
    haussePrixImmobilier: sourcee(0.005, PRIX),
    hausseLoyers: sourcee(0.015, LOYERS),
    inflation: sourcee(0.025, INFLATION),
    tauxLivret: sourcee(0.017, LIVRET),
  },
  central: {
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

export type StressTest = { readonly type: 'krach'; readonly annee: number } | { readonly type: 'stagnation'; readonly debut: number; readonly duree: number };

export type EntreeSerie = ({ readonly profil: NomProfil } | { readonly valeurs: HypothesesMarcheAnnee }) & {
  readonly anneeDepart: number;
  readonly annees: number;
  readonly stressTests: readonly StressTest[];
};

type Choc = Pick<HypothesesMarcheAnnee, 'rendementPlacements' | 'haussePrixImmobilier'>;

export const KRACH = {
  rendementPlacements: sourcee(-0.4268, 'CAC 40 en 2008, dépêche AFP du 31/12/2008'),
  haussePrixImmobilier: sourcee(-0.093, 'Insee, indices Notaires-Insee des prix des logements anciens, T2 2009'),
} as const;

export const STAGNATION = {
  rendementPlacements: sourcee(0, 'Nikkei 225, sommet du 29/12/1989 dépassé le 22/02/2024'),
  haussePrixImmobilier: sourcee(0, 'Nikkei 225, sommet du 29/12/1989 dépassé le 22/02/2024'),
} as const;

function anneesTouchees(s: StressTest): number[] {
  return s.type === 'krach' ? [s.annee] : Array.from({ length: s.duree }, (_, i) => s.debut + i);
}

function choc(s: StressTest): Choc {
  const valeurs = s.type === 'krach' ? KRACH : STAGNATION;
  return { rendementPlacements: valeurs.rendementPlacements.valeur, haussePrixImmobilier: valeurs.haussePrixImmobilier.valeur };
}

function chocsParAnnee(anneeDepart: number, annees: number, stressTests: readonly StressTest[]): Map<number, Choc> {
  const erreurs: string[] = [];
  if (!(Number.isInteger(annees) && annees > 0)) erreurs.push(`aucune année à simuler (${annees})`);
  const derniere = anneeDepart + annees - 1;
  const chocs = new Map<number, Choc>();
  for (const s of stressTests) {
    if (s.type === 'stagnation' && !(Number.isInteger(s.duree) && s.duree > 0)) erreurs.push(`stagnation de durée ${s.duree} : doit être un entier positif`);
    for (const a of anneesTouchees(s)) {
      if (!Number.isInteger(a)) erreurs.push(`${a} : doit être une année entière`);
      else if (a < anneeDepart || a > derniere) erreurs.push(`${a} : hors de ${anneeDepart}-${derniere}`);
      else if (chocs.has(a)) erreurs.push(`${a} : deux stress tests la même année`);
      else chocs.set(a, choc(s));
    }
  }
  if (erreurs.length > 0) throw new Error(`Hypothèses refusées : ${erreurs.join(' ; ')}.`);
  return chocs;
}

export function valeursDuProfil(profil: NomProfil): HypothesesMarcheAnnee {
  const p = PROFILS[profil];
  return {
    rendementPlacements: p.rendementPlacements.valeur,
    haussePrixImmobilier: p.haussePrixImmobilier.valeur,
    hausseLoyers: p.hausseLoyers.valeur,
    inflation: p.inflation.valeur,
    tauxLivret: p.tauxLivret.valeur,
  };
}

function validerValeurs(valeurs: HypothesesMarcheAnnee): HypothesesMarcheAnnee {
  const erreurs = Object.entries(valeurs)
    .filter(([, v]) => !(Number.isFinite(v) && v > -1))
    .map(([cle, v]) => `${cle} ${v} : doit être un taux fini supérieur à −100%`);
  if (erreurs.length > 0) throw new Error(`Hypothèses refusées : ${erreurs.join(' ; ')}.`);
  return valeurs;
}

export function serieHypotheses(entree: EntreeSerie): HypothesesMarcheAnnee[] {
  const { anneeDepart, annees, stressTests } = entree;
  const valeurs = 'profil' in entree ? valeursDuProfil(entree.profil) : validerValeurs(entree.valeurs);
  const chocs = chocsParAnnee(anneeDepart, annees, stressTests);
  return Array.from({ length: annees }, (_, i) => ({ ...valeurs, ...chocs.get(anneeDepart + i) }));
}
