import { eurosAuDessus, eurosCompactsAuDessus, pourcentage, pourcentageAuDessus } from '../format';
import { anneeDeRetraite, type Entree, type Evenement, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { cibleACorriger, CIBLES, type Cible, type Signalements } from '../saisie/cibles';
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

export type ScenariosEcartes<C extends Cible | null = Cible | null> = { readonly raison: string; readonly cible: C; readonly noms: readonly string[] };

const enTete = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

type Ecarte<C extends Cible | null> = { readonly nom: string; readonly raison: string; readonly cible: C };

function regrouper<C extends Cible | null>(ecartes: readonly Ecarte<C>[]): readonly ScenariosEcartes<C>[] {
  const parRaison = new Map<string, ScenariosEcartes<C>>();
  for (const { nom, raison, cible } of ecartes) {
    const cle = `${raison}/${cible?.champ}`;
    parRaison.set(cle, { raison, cible, noms: [...(parRaison.get(cle)?.noms ?? []), nom] });
  }
  return [...parRaison.values()];
}

export const nonProposes = ({ nonProposes: n }: Simulation) => regrouper(n.map(({ nom, raison }) => ({ nom, raison: enTete(RAISONS[raison]), cible: CIBLES[raison] })));

function raisonDuDepassement(bienLoue: string | null, annee: number, montant: number): string {
  const depassement = `votre budget de ${eurosAuDessus(montant)} par mois`;
  if (bienLoue === null) return `En ${annee}, votre logement dépasse ${depassement}`;
  const bien = bienLoue === NOM_RESIDENCE ? 'votre résidence principale mise en location' : `« ${bienLoue} »`;
  return `En ${annee}, ${bien} vous fait dépasser ${depassement}`;
}

type AutreRaison = Exclude<RaisonInfaisabilite, { readonly code: 'cout-logement-superieur-au-budget' }>;

function raisonNonValide({ anneeDepart, menage }: Entree, evenements: readonly Evenement[], raison: AutreRaison): string {
  const { annee } = raison;
  switch (raison.code) {
    case 'apport-superieur-a-l-epargne': {
      const apportSeul = evenements.some((e) => e.type === 'acheter' && e.annee === annee && (e.apport ?? 0) > menage.epargne - menage.epargnePrecaution);
      return `${apportSeul ? 'Votre apport dépasse' : 'Votre apport et le mobilier dépassent'} votre épargne disponible de ${eurosCompactsAuDessus(raison.montant)}`;
    }
    case 'apport-inferieur-aux-frais': {
      const manque = eurosCompactsAuDessus(raison.montant);
      if (annee === anneeDepart) return `Votre apport ne couvre pas les frais d’achat\u202f: il manque ${manque}`;
      const revente = evenements.some((e) => e.type === 'revendre' && e.annee === annee);
      return `En ${annee}, votre épargne disponible ${revente ? 'et la revente de votre logement ne couvriront' : 'ne couvrira'} pas les frais d’achat\u202f: il manquera ${manque}`;
    }
    case 'duree-hcsf':
      return 'Durée du prêt trop longue';
    case 'taux-endettement-hcsf': {
      const atteint = raison.tauxEndettement === 'aucun-revenu' ? 'aucun revenu' : `${pourcentageAuDessus(raison.tauxEndettement)} pour ${pourcentage(raison.tauxMax)} au plus`;
      return `Taux d’endettement trop élevé\u202f: ${atteint}`;
    }
    case 'statut-lmp':
      return 'Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge';
  }
}

function expliquer(entree: Entree, nom: string, raison: RaisonInfaisabilite): { readonly raison: string; readonly cible: Cible } {
  const cible = cibleACorriger(entree, raison);
  if (raison.code === 'cout-logement-superieur-au-budget') return { raison: raisonDuDepassement(raison.bien, raison.annee, raison.montant), cible };
  const evenements = entree.scenarios.find((s) => s.nom === nom)?.evenements ?? [];
  return { raison: raisonNonValide(entree, evenements, raison), cible };
}

const nonCalculables = ({ entree, resultat }: Simulation) => resultat.scenarios.flatMap((s) => (s.faisable ? [] : [{ nom: s.nom, ...s.raison, ...expliquer(entree, s.nom, s.raison) }]));

export const hypothesesNonValides = (simulation: Simulation) => regrouper(nonCalculables(simulation).map(({ nom, raison, cible }) => ({ nom, raison, cible })));

type NonCalculable = ReturnType<typeof nonCalculables>[number];

const ampleurDansSonCode = (raison: RaisonInfaisabilite) => {
  if ('montant' in raison) return raison.montant;
  if ('tauxEndettement' in raison) return raison.tauxEndettement === 'aucun-revenu' ? Infinity : raison.tauxEndettement;
  return 0;
};

const plusGraveDuMemeCode = (nouvelle: NonCalculable, retenue: NonCalculable) => nouvelle.annee === retenue.annee && ampleurDansSonCode(nouvelle) > ampleurDansSonCode(retenue);

export function signalements(simulation: Simulation): Signalements {
  const parChamp = new Map<Cible['champ'], Map<string, NonCalculable>>();
  for (const nonCalculable of nonCalculables(simulation).sort((a, b) => a.annee - b.annee)) {
    const raisons = parChamp.get(nonCalculable.cible.champ) ?? new Map<string, NonCalculable>();
    const retenue = raisons.get(nonCalculable.code);
    if (!retenue || plusGraveDuMemeCode(nonCalculable, retenue)) raisons.set(nonCalculable.code, nonCalculable);
    parChamp.set(nonCalculable.cible.champ, raisons);
  }
  return new Map([...parChamp].map(([champ, raisons]) => [champ, [...raisons.values()].map((r) => r.raison)]));
}
