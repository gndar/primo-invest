import { anneeDeRetraite, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { CIBLES, type Cible } from '../saisie/cibles';
import type { RaisonModele } from '../saisie/modeles';

export type Unite = 'constants' | 'courants';
export type Faisable = Extract<ResultatScenario, { faisable: true }>;

export const faisables = ({ resultat }: Simulation) => resultat.scenarios.filter((s): s is Faisable => s.faisable);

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
  'sans-bien-equivalent': 'aucun bien à acheter après le déménagement',
  'achat-apres-demenagement': 'achat de la résidence principale après le déménagement',
  'retour-apres-revente': 'aucun retour au logement de départ possible après la revente',
  'achat-l-annee-du-rachat': 'achat locatif possible seulement l’année du rachat de la résidence principale',
  'retraite-trop-proche': 'retraite trop proche pour un achat différé',
  'plafond-micro-depasse': 'loyers au-delà du plafond du micro-foncier',
  'locatif-meuble-differe': 'achat différé possible seulement en location nue',
  'meme-suite': 'mêmes événements qu’un autre scénario',
};

export type Groupe = { readonly raison: string; readonly cible: Cible | null; readonly noms: readonly string[] };

const enTete = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

function regrouper(ecartes: readonly { readonly nom: string; readonly raison: string; readonly cible: Cible | null }[]): readonly Groupe[] {
  const groupes = new Map<string, Groupe>();
  for (const { nom, raison, cible } of ecartes) groupes.set(raison, { raison: enTete(raison), cible, noms: [...(groupes.get(raison)?.noms ?? []), nom] });
  return [...groupes.values()];
}

export const nonProposes = ({ nonProposes: n }: Simulation) => regrouper(n.map(({ nom, raison }) => ({ nom, raison: RAISONS[raison], cible: CIBLES[raison] })));

export const impossibles = ({ resultat }: Simulation) => regrouper(resultat.scenarios.flatMap((s) => (s.faisable ? [] : [{ nom: s.nom, raison: `${RAISONS[s.raison.code]} en ${s.raison.annee}`, cible: null }])));
