import { anneeDeRetraite, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import type { RaisonModele } from '../saisie/modeles';

export type Unite = 'constants' | 'courants';
export type Faisable = Extract<ResultatScenario, { faisable: true }>;
export type Infaisable = Extract<ResultatScenario, { faisable: false }>;

export const faisables = ({ resultat }: Simulation) => resultat.scenarios.filter((s): s is Faisable => s.faisable);
export const infaisables = ({ resultat }: Simulation) => resultat.scenarios.filter((s): s is Infaisable => !s.faisable);

export const anneeRetraite = ({ entree }: Simulation) => (entree.retraite ? anneeDeRetraite(entree) : null);

export function fenetre(simulation: Simulation) {
  const { anneeDepart, hypotheses } = simulation.entree;
  return { debut: anneeDepart, fin: anneeDepart + hypotheses.length - 1 };
}

export const horizonParDefaut = (simulation: Simulation) => anneeRetraite(simulation) ?? fenetre(simulation).fin;

export function enAnnee<T extends { readonly annee: number }>(valeurs: readonly T[], annee: number, quoi: string): T {
  const v = valeurs.find((x) => x.annee === annee);
  if (!v) throw new Error(`${quoi} : aucune valeur en ${annee}`);
  return v;
}

export const point = (s: Faisable, annee: number): PointTrajectoire => enAnnee(s.trajectoire, annee, s.nom);

export const patrimoine = (s: Faisable, annee: number, unite: Unite): Patrimoine => point(s, annee)[unite];

const RAISONS: Record<RaisonInfaisabilite['code'] | RaisonModele, string> = {
  'cout-logement-superieur-au-budget': 'coût du logement supérieur au budget mensuel',
  'apport-superieur-a-l-epargne': 'apport supérieur à l’épargne',
  'apport-inferieur-aux-frais': 'apport inférieur aux frais d’achat',
  'duree-hcsf': 'durée du prêt au-delà de la règle du HCSF',
  'taux-endettement-hcsf': 'taux d’endettement au-delà de la règle du HCSF',
  'statut-lmp': 'recettes meublées au-delà du seuil de loueur professionnel, non pris en charge',
  'sans-residence': 'aucune résidence principale saisie',
  'sans-bien-locatif': 'aucun bien locatif saisi',
  'sans-demenagement': 'aucun déménagement saisi',
  'sans-bien-equivalent': 'aucun bien à acheter pour le logement après le déménagement',
  'achat-apres-demenagement': 'achat de la résidence principale après le déménagement',
  'retour-apres-revente': 'aucun retour au logement de départ possible après la revente',
  'achat-l-annee-du-rachat': 'achat locatif possible seulement l’année du rachat de la résidence principale',
  'retraite-trop-proche': 'retraite trop proche pour un achat différé',
  'plafond-micro-depasse': 'loyers au-delà du plafond du micro-foncier dès la première année de location',
  'locatif-meuble-differe': 'achat différé possible seulement en location nue',
  'meme-suite': 'même suite d’événements qu’un autre scénario',
};

export const raison = ({ raison: r }: Infaisable) => `${RAISONS[r.code]} en ${r.annee}`;

export const nonProposes = ({ nonProposes: n }: Simulation) => n.map((m) => ({ nom: m.nom, raison: RAISONS[m.raison] }));
