import { eurosAuDessus, eurosCompactsAuDessus, pourcentage, pourcentageAuDessus } from '../format';
import { anneeDeRetraite, type Entree, type Evenement, type Patrimoine, type PointTrajectoire, type RaisonInfaisabilite, type ResultatScenario } from '../moteur/simuler';
import type { Simulation } from '../saisie/simulation';
import { cibleACorriger, CIBLES_DES_MODELES, type Cible, type Signalements } from '../saisie/cibles';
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

export const compteLaRetraite = (simulation: Simulation, annee: number) => annee >= (anneeRetraite(simulation) ?? Infinity);

export function horizonParDefaut(simulation: Simulation): number {
  const retraite = anneeRetraite(simulation);
  return retraite === null ? fenetre(simulation).fin : retraite - 1;
}

export function enAnnee<T extends { readonly annee: number }>(valeurs: readonly T[], annee: number, quoi: string): T {
  const v = valeurs.find((x) => x.annee === annee);
  if (!v) throw new Error(`${quoi} : aucune valeur en ${annee}`);
  return v;
}

export const point = (s: Faisable, annee: number): PointTrajectoire => enAnnee(s.trajectoire, annee, s.nom);

export const patrimoine = (s: Faisable, annee: number, unite: Unite): Patrimoine => point(s, annee)[unite];

const RAISONS: Record<RaisonModele, string> = {
  'sans-bien-locatif': 'Aucun bien locatif saisi',
  'retraite-trop-proche': 'Retraite trop proche pour un achat différé',
  'plafond-micro-depasse': 'Loyers au-delà du plafond du micro-foncier',
  'locatif-meuble-differe': 'Achat différé possible seulement en location nue',
};

export type RaisonAffichee = { readonly raison: string; readonly cible: Cible };

export const cleRaison = ({ raison, cible }: RaisonAffichee) => `${raison}/${cible.champ}`;

const sansDoublon = (raisons: readonly RaisonAffichee[]): readonly RaisonAffichee[] => [...new Map(raisons.map(({ raison, cible }) => [cleRaison({ raison, cible }), { raison, cible }])).values()];

export const nonProposes = ({ nonProposes: n }: Simulation) => sansDoublon(n.map(({ raison }) => ({ raison: RAISONS[raison], cible: CIBLES_DES_MODELES[raison] })));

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
  const [epargne, montantDisponible] = menage.epargnePrecautionUtilisable ? ['votre épargne totale', menage.epargne] : ['votre épargne disponible', menage.epargne - menage.epargnePrecaution];
  const sansRessource = (raison: string): Explication => ({ raison, ressource: null });
  switch (motif.code) {
    case 'cout-logement-superieur-au-budget':
      return sansRessource(raisonDuDepassement(motif.bien, annee, motif.montant));
    case 'deficit-retraite-non-finance':
      return sansRessource(`En ${annee}, votre pension et votre épargne ne couvriront plus vos dépenses de logement\u202f: il manquera ${eurosAuDessus(motif.montant)} par mois`);
    case 'apport-superieur-a-l-epargne': {
      const depasse = `${epargne} de ${eurosCompactsAuDessus(motif.montant)}`;
      const apportSeul = evenements.some((e) => e.type === 'acheter' && e.annee === annee && (e.apport ?? 0) > montantDisponible);
      return apportSeul ? { ressource: 'apport', raison: `Votre apport dépasse ${depasse}` } : { ressource: 'apport-et-mobilier', raison: `Votre apport et le mobilier dépassent ${depasse}` };
    }
    case 'apport-inferieur-aux-frais': {
      const manque = eurosCompactsAuDessus(motif.montant);
      if (annee === anneeDepart) return { ressource: 'apport', raison: `Votre apport ne couvre pas les frais d’achat\u202f: il manque ${manque}` };
      const differe = `pas les frais d’achat\u202f: il manquera ${manque}`;
      return evenements.some((e) => e.type === 'revendre' && e.annee === annee)
        ? { ressource: 'epargne-et-revente', raison: `En ${annee}, ${epargne} et la revente de votre logement ne couvriront ${differe}` }
        : { ressource: 'epargne', raison: `En ${annee}, ${epargne} ne couvrira ${differe}` };
    }
    case 'vente-inferieure-au-pret':
      return sansRessource(`En ${annee}, votre épargne disponible et la revente de votre logement ne rembourseront pas le prêt\u202f: il manquera ${eurosCompactsAuDessus(motif.montant)}`);
    case 'duree-hcsf':
      return sansRessource('Durée du prêt trop longue');
    case 'taux-endettement-hcsf': {
      const atteint = motif.tauxEndettement === 'aucun-revenu' ? 'aucun revenu' : `${pourcentageAuDessus(motif.tauxEndettement)} pour ${pourcentage(motif.tauxMax)} au plus`;
      const garde = evenements.some((e) => e.type === 'mettre-en-location' && e.annee === annee && e.bien !== motif.bien);
      return sansRessource(`${annee === anneeDepart ? 'Taux' : `En ${annee}, taux`} d’endettement trop élevé${garde ? ' si vous gardez votre logement' : ''}\u202f: ${atteint}`);
    }
    case 'statut-lmp':
      return sansRessource('Loyers meublés trop élevés\u202f: le statut de loueur professionnel n’est pas pris en charge');
  }
}

type NonCalculable = RaisonAffichee & Explication & { readonly motif: RaisonInfaisabilite };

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

const raisonsRegroupees = (simulations: readonly Simulation[]) => auPlusGrandMontant(simulations.flatMap(nonCalculables));

export const hypothesesNonValides = (simulation: Simulation) => sansDoublon(raisonsRegroupees([simulation]));

export function signalements(simulations: readonly Simulation[]): Signalements {
  const regroupees = raisonsRegroupees(simulations);
  const memeSignalement = (a: NonCalculable, b: NonCalculable) => a.cible.champ === b.cible.champ && a.motif.code === b.motif.code;
  const premieres = regroupees.filter((n) => !regroupees.some((autre) => memeSignalement(n, autre) && autre.motif.annee < n.motif.annee));
  const parChamp = new Map<Cible['champ'], readonly string[]>();
  for (const { raison, cible } of sansDoublon(premieres)) parChamp.set(cible.champ, [...(parChamp.get(cible.champ) ?? []), raison]);
  return parChamp;
}
