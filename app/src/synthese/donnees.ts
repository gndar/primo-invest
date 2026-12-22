import { eurosAuDessus, eurosCompactsAuDessus, pourcentage, pourcentageAuDessus } from '../format';
import { anneeDeRetraite, type Entree, type Evenement, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { cibleACorriger, cibleDuModele, type Cible, type Signalements } from '../saisie/cibles';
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

export type Raison<C extends Cible | null = Cible | null> = { readonly raison: string; readonly cible: C };

const enTete = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

export const cleRaison = ({ raison, cible }: Raison) => `${raison}/${cible?.champ}`;

const sansDoublon = <C extends Cible | null>(raisons: readonly Raison<C>[]): readonly Raison<C>[] => [...new Map(raisons.map(({ raison, cible }) => [cleRaison({ raison, cible }), { raison, cible }])).values()];

export const nonProposes = ({ entree, nonProposes: n }: Simulation) => sansDoublon(n.map(({ raison }) => ({ raison: enTete(RAISONS[raison]), cible: cibleDuModele(entree, raison) })));

function raisonDuDepassement(bienLoue: string | null, annee: number, montant: number): string {
  const depassement = `votre budget de ${eurosAuDessus(montant)} par mois`;
  if (bienLoue === null) return `En ${annee}, votre logement dépasse ${depassement}`;
  const bien = bienLoue === NOM_RESIDENCE ? 'votre résidence principale mise en location' : `« ${bienLoue} »`;
  return `En ${annee}, ${bien} vous fait dépasser ${depassement}`;
}

type Ressource = 'apport' | 'apport-et-mobilier' | 'epargne' | 'epargne-et-revente';

type Explication = { readonly raison: string; readonly ressource: Ressource | null };

function expliquer({ anneeDepart, menage }: Entree, evenements: readonly Evenement[], motif: RaisonInfaisabilite): Explication {
  const { annee } = motif;
  const sansRessource = (raison: string): Explication => ({ raison, ressource: null });
  switch (motif.code) {
    case 'cout-logement-superieur-au-budget':
      return sansRessource(raisonDuDepassement(motif.bien, annee, motif.montant));
    case 'apport-superieur-a-l-epargne': {
      const depasse = `votre épargne disponible de ${eurosCompactsAuDessus(motif.montant)}`;
      const apportSeul = evenements.some((e) => e.type === 'acheter' && e.annee === annee && (e.apport ?? 0) > menage.epargne - menage.epargnePrecaution);
      return apportSeul ? { ressource: 'apport', raison: `Votre apport dépasse ${depasse}` } : { ressource: 'apport-et-mobilier', raison: `Votre apport et le mobilier dépassent ${depasse}` };
    }
    case 'apport-inferieur-aux-frais': {
      const manque = eurosCompactsAuDessus(motif.montant);
      if (annee === anneeDepart) return { ressource: 'apport', raison: `Votre apport ne couvre pas les frais d’achat\u202f: il manque ${manque}` };
      const differe = `pas les frais d’achat\u202f: il manquera ${manque}`;
      return evenements.some((e) => e.type === 'revendre' && e.annee === annee)
        ? { ressource: 'epargne-et-revente', raison: `En ${annee}, votre épargne disponible et la revente de votre logement ne couvriront ${differe}` }
        : { ressource: 'epargne', raison: `En ${annee}, votre épargne disponible ne couvrira ${differe}` };
    }
    case 'vente-inferieure-au-pret':
      return sansRessource(`En ${annee}, votre épargne disponible et la revente de votre logement ne rembourseront pas le prêt\u202f: il manquera ${eurosCompactsAuDessus(motif.montant)}`);
    case 'duree-hcsf':
      return sansRessource('Durée du prêt trop longue');
    case 'taux-endettement-hcsf': {
      const atteint = motif.tauxEndettement === 'aucun-revenu' ? 'aucun revenu' : `${pourcentageAuDessus(motif.tauxEndettement)} pour ${pourcentage(motif.tauxMax)} au plus`;
      return sansRessource(`Taux d’endettement trop élevé\u202f: ${atteint}`);
    }
    case 'statut-lmp':
      return sansRessource('Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge');
  }
}

type NonCalculable = Raison<Cible> & Explication & { readonly motif: RaisonInfaisabilite };

function nonCalculables({ entree, resultat }: Simulation): readonly NonCalculable[] {
  return resultat.scenarios.flatMap((s) => {
    if (s.faisable) return [];
    const evenements = entree.scenarios.find((x) => x.nom === s.nom)?.evenements ?? [];
    return [{ motif: s.raison, ...expliquer(entree, evenements, s.raison), cible: cibleACorriger(entree, s.raison) }];
  });
}

const cleAuMontantPres = ({ motif: { code, annee, bien }, ressource, cible }: NonCalculable) => [code, annee, bien, cible.champ, ressource].join('/');

function auPlusGrandMontant(raisons: readonly NonCalculable[]): readonly NonCalculable[] {
  const retenus = new Map<string, NonCalculable>();
  for (const n of raisons) {
    const cle = 'montant' in n.motif ? cleAuMontantPres(n) : `${cleRaison(n)}/${n.motif.annee}`;
    const retenu = retenus.get(cle);
    if (!retenu || ('montant' in n.motif && 'montant' in retenu.motif && n.motif.montant > retenu.motif.montant)) retenus.set(cle, n);
  }
  return [...retenus.values()];
}

const raisonsRegroupees = (simulation: Simulation) => auPlusGrandMontant(nonCalculables(simulation));

export const hypothesesNonValides = (simulation: Simulation) => sansDoublon(raisonsRegroupees(simulation));

export function signalements(simulation: Simulation): Signalements {
  const regroupees = raisonsRegroupees(simulation);
  const memeSignalement = (a: NonCalculable, b: NonCalculable) => a.cible.champ === b.cible.champ && a.motif.code === b.motif.code;
  const premieres = regroupees.filter((n) => !regroupees.some((autre) => memeSignalement(n, autre) && autre.motif.annee < n.motif.annee));
  const parChamp = new Map<Cible['champ'], readonly string[]>();
  for (const { raison, cible } of sansDoublon(premieres)) parChamp.set(cible.champ, [...(parChamp.get(cible.champ) ?? []), raison]);
  return parChamp;
}
