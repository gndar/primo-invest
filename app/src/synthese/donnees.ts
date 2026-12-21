import { anneeDeRetraite, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { cibleACorriger, CIBLES, type Cible } from '../saisie/cibles';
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
  'duree-hcsf': 'durée du prêt trop longue',
  'taux-endettement-hcsf': 'taux d’endettement trop élevé',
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

export type Groupe<C extends Cible | null = Cible | null> = { readonly raison: string; readonly cible: C; readonly noms: readonly string[] };

const enTete = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

type Ecarte<C extends Cible | null> = { readonly nom: string; readonly raison: string; readonly cible: C };

function regrouper<C extends Cible | null>(ecartes: readonly Ecarte<C>[]): readonly Groupe<C>[] {
  const groupes = new Map<string, Groupe<C>>();
  for (const { nom, raison, cible } of ecartes) {
    const cle = `${raison}/${cible?.champ}`;
    groupes.set(cle, { raison, cible, noms: [...(groupes.get(cle)?.noms ?? []), nom] });
  }
  return [...groupes.values()];
}

export const nonProposes = ({ nonProposes: n }: Simulation) => regrouper(n.map(({ nom, raison }) => ({ nom, raison: enTete(RAISONS[raison]), cible: CIBLES[raison] })));

const SANS_ANNEE: ReadonlySet<RaisonInfaisabilite['code']> = new Set(['duree-hcsf', 'taux-endettement-hcsf']);

const raisonAffichee = ({ code, annee }: RaisonInfaisabilite) => enTete(SANS_ANNEE.has(code) ? RAISONS[code] : `${RAISONS[code]} en ${annee}`);

const nonCalculables = ({ entree, resultat }: Simulation) =>
  resultat.scenarios.flatMap((s) => (s.faisable ? [] : [{ nom: s.nom, code: s.raison.code, annee: s.raison.annee, raison: raisonAffichee(s.raison), cible: cibleACorriger(entree, s.nom, s.raison) }]));

export const hypothesesNonValides = (simulation: Simulation) => regrouper(nonCalculables(simulation).map(({ nom, raison, cible }) => ({ nom, raison, cible })));

export type Signalements = ReadonlyMap<string, readonly string[]>;

export function signalements(simulation: Simulation): Signalements {
  const parChamp = new Map<string, Map<string, string>>();
  for (const { code, raison, cible } of nonCalculables(simulation).sort((a, b) => a.annee - b.annee)) {
    const raisons = parChamp.get(cible.champ) ?? new Map<string, string>();
    if (!raisons.has(code)) raisons.set(code, raison);
    parChamp.set(cible.champ, raisons);
  }
  return new Map([...parChamp].map(([champ, raisons]) => [champ, [...raisons.values()]]));
}
