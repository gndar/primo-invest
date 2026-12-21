import { anneeDeRetraite, type Entree, type Evenement, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { cibleACorriger, ciblePrix, CIBLES, depassementDuBudget, type Cible, type Depassement } from '../saisie/cibles';
import type { RaisonModele } from '../saisie/modeles';
import { NOM_RESIDENCE } from '../saisie/verifier';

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

const RAISONS: Record<RaisonModele, string> = {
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

function raisonDuDepassement(depassement: Depassement, annee: number): string {
  if (depassement === 'logement') return `En ${annee}, votre logement coûte plus que votre budget mensuel`;
  if (depassement === 'non-etabli') return `En ${annee}, votre logement et votre bien loué coûtent plus que votre budget mensuel`;
  const bien = depassement.bienLoue === NOM_RESIDENCE ? 'votre résidence principale mise en location' : `« ${depassement.bienLoue} »`;
  return `En ${annee}, ${bien} vous fait dépasser votre budget mensuel`;
}

type AutreRaison = { readonly code: Exclude<RaisonInfaisabilite['code'], 'cout-logement-superieur-au-budget'>; readonly annee: number };

function raisonNonValide({ anneeDepart, menage }: Entree, evenements: readonly Evenement[], { code, annee }: AutreRaison): string {
  switch (code) {
    case 'apport-superieur-a-l-epargne': {
      const apportSeul = evenements.some((e) => e.type === 'acheter' && e.annee === annee && (e.apport ?? 0) > menage.epargne - menage.epargnePrecaution);
      return `${apportSeul ? 'Votre apport dépasse' : 'Votre apport et le mobilier dépassent'} votre épargne disponible`;
    }
    case 'apport-inferieur-aux-frais': {
      if (annee === anneeDepart) return 'Votre apport ne couvre pas les frais d’achat';
      const revente = evenements.some((e) => e.type === 'revendre' && e.annee === annee);
      return `En ${annee}, votre épargne disponible ${revente ? 'et la revente de votre logement ne couvriront' : 'ne couvrira'} pas les frais d’achat`;
    }
    case 'duree-hcsf':
      return 'Durée du prêt trop longue';
    case 'taux-endettement-hcsf':
      return 'Taux d’endettement trop élevé';
    case 'statut-lmp':
      return 'Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge';
  }
}

function expliquer(entree: Entree, nom: string, { code, annee }: RaisonInfaisabilite): { readonly raison: string; readonly cible: Cible } {
  if (code === 'cout-logement-superieur-au-budget') {
    const depassement = depassementDuBudget(entree, nom, annee);
    return { raison: raisonDuDepassement(depassement, annee), cible: typeof depassement === 'object' ? ciblePrix(entree, depassement.bienLoue) : cibleACorriger(entree, nom, { code, annee }) };
  }
  const evenements = entree.scenarios.find((s) => s.nom === nom)?.evenements ?? [];
  return { raison: raisonNonValide(entree, evenements, { code, annee }), cible: cibleACorriger(entree, nom, { code, annee }) };
}

const nonCalculables = ({ entree, resultat }: Simulation) => resultat.scenarios.flatMap((s) => (s.faisable ? [] : [{ nom: s.nom, ...s.raison, ...expliquer(entree, s.nom, s.raison) }]));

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
