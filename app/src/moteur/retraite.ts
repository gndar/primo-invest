import { DEMI_CENTIME } from './arrondi';
import type { Placements } from './enveloppes';

export type ModeRetraite = 'rente' | 'capital-preserve';

export type Retraite = {
  readonly age: number;
  readonly ageDepart: number;
  readonly duree: number;
  readonly pensionMensuelle: number;
  readonly mode: ModeRetraite;
};

export type ResteAVivre = {
  readonly pension: number;
  readonly revenuPatrimoine: number;
  readonly loyersNets: number;
  readonly prelevementDeficitRetraite: number;
  readonly coutLogement: number;
  readonly total: number;
};

export type DeficitRetraite = { readonly retrait: number; readonly impots: number; readonly livrets: number };

export type PointRetraite = {
  readonly annee: number;
  readonly retrait: number;
  readonly impots: number;
  readonly pension: number;
  readonly revenuPatrimoine: number;
  readonly loyersNets: number;
  readonly deficitRetraite: DeficitRetraite;
  readonly prelevementDeficitRetraite: number;
  readonly coutLogement: number;
  readonly resteAVivre: number;
  readonly capital: { readonly courants: number; readonly constants: number };
};

export type ResultatRetraite = { readonly annee: number; readonly resteAVivre: ResteAVivre; readonly trajectoire: readonly PointRetraite[] };

export type AnneeRetraite = { readonly rendementPlacements: number; readonly inflation: number; readonly tauxLivret: number };

export type Retraiter = {
  readonly retraite: Retraite;
  readonly anneeDepart: number;
  readonly trancheMarginale: number;
  readonly hypotheses: readonly AnneeRetraite[];
  readonly placements: Placements;
  readonly livrets: number;
  readonly vivreAnnee: (annee: number) => AnneeImmobiliere;
};

export type AnneeImmobiliere = {
  readonly coutLogement: number;
  readonly loyersNets: number;
  readonly impotLocatif: number;
  readonly cfe: number;
  readonly impotRevente: number;
  readonly immobilier: number;
};

export type PatrimoineRetraite = { readonly annee: number; readonly impots: number; readonly impotsAnnee: number; readonly liquide: number; readonly immobilier: number; readonly indice: number };

export type DeficitRetraiteNonFinance = { readonly annee: number; readonly montant: number };

export type Retraitee = { readonly retraite: ResultatRetraite; readonly patrimoine: readonly PatrimoineRetraite[] };

export function anneesActivite(retraite: Retraite): number {
  return retraite.ageDepart - retraite.age;
}

export function erreursRetraite(retraite: Retraite | undefined, annees: number, anneesPea: number | null): string[] {
  if (!retraite) return [];
  const { age, ageDepart, duree, pensionMensuelle, mode } = retraite;
  const erreurs: string[] = [];
  for (const [champ, valeur] of Object.entries({ age, ageDepart, duree })) if (!Number.isInteger(valeur)) erreurs.push(`retraite : ${champ} ${valeur} : doit être un entier`);
  if (!(ageDepart > age)) erreurs.push(`retraite : âge de départ ${ageDepart} : doit dépasser l’âge ${age}`);
  if (!(duree >= 1)) erreurs.push(`retraite : durée ${duree} : au moins un an`);
  if (!(pensionMensuelle >= 0)) erreurs.push(`retraite : pension ${pensionMensuelle} : doit être positive ou nulle`);
  if (mode !== 'rente' && mode !== 'capital-preserve') erreurs.push(`retraite : mode « ${String(mode)} » inconnu`);
  const attendues = ageDepart - age + duree;
  if (annees !== attendues) erreurs.push(`retraite : ${annees} années d’hypothèses, ${attendues} attendues (activité puis retraite)`);
  if (anneesPea !== null && ageDepart - age < anneesPea) erreurs.push(`retraite moins de ${anneesPea} ans après l’ouverture du PEA`);
  return erreurs;
}

const moyenne = (valeurs: readonly number[]) => valeurs.reduce((s, v) => s + v, 0) / valeurs.length;

export function vivreLaRetraite({ retraite, anneeDepart, trancheMarginale, hypotheses, placements, livrets, vivreAnnee }: Retraiter): Retraitee | DeficitRetraiteNonFinance {
  const debut = anneesActivite(retraite);
  const indices = [1];
  for (const h of hypotheses) indices.push(indices[indices.length - 1]! * (1 + h.inflation));
  const indice = (i: number) => indices[i]!;
  const annuel = (i: number) => hypotheses[i]!;
  const fin = debut + retraite.duree;
  const rente = (i: number) => {
    let somme = 0;
    let croissance = 1;
    for (let j = i; j < fin; j++) {
      somme += indice(j) / indice(i) / croissance;
      croissance *= 1 + annuel(j).rendementPlacements;
    }
    return placements.valeur / somme;
  };
  const capitalPreserve = (i: number) => Math.max(0, placements.valeur * (1 - (1 + annuel(i).inflation) / (1 + annuel(i).rendementPlacements)));
  const couvrir = (besoin: number, retrait: number, impots: number, i: number): DeficitRetraite & { readonly manque: number } => {
    if (besoin - (retrait - impots) < DEMI_CENTIME) return { retrait: 0, impots: 0, livrets: 0, manque: 0 };
    const total = placements.retraitPourUnNetDe(besoin, i, trancheMarginale);
    const impotsTotal = placements.impotDuRetrait(total, i, trancheMarginale);
    const reste = Math.max(0, besoin - (total - impotsTotal));
    const livretsPreleves = Math.min(reste, epargnePrecaution);
    return { retrait: total - retrait, impots: impotsTotal - impots, livrets: livretsPreleves, manque: reste - livretsPreleves };
  };
  let epargnePrecaution = livrets;
  const trajectoire: PointRetraite[] = [];
  const patrimoine: PatrimoineRetraite[] = [];
  for (let k = 0; k < retraite.duree; k++) {
    const i = debut + k;
    const h = annuel(i);
    const prix = indice(i);
    const g = 1 + h.rendementPlacements;
    const biens = vivreAnnee(anneeDepart + i);
    const pension = retraite.pensionMensuelle;
    const retrait = retraite.mode === 'rente' ? rente(i) : capitalPreserve(i);
    const impots = placements.impotDuRetrait(retrait, i, trancheMarginale);
    const { manque, ...deficitRetraite } = couvrir(biens.coutLogement - biens.loyersNets - 12 * pension * prix, retrait, impots, i);
    if (manque >= DEMI_CENTIME) return { annee: anneeDepart + i, montant: manque / 12 / prix };
    placements.retirer(retrait + deficitRetraite.retrait);
    placements.croitre(g);
    epargnePrecaution = (epargnePrecaution - deficitRetraite.livrets) * (1 + h.tauxLivret);
    const revenuPatrimoine = (retrait - impots) / 12 / prix;
    const prelevementDeficitRetraite = (deficitRetraite.retrait - deficitRetraite.impots + deficitRetraite.livrets) / 12 / prix;
    const coutLogement = biens.coutLogement / 12 / prix;
    const loyersNets = biens.loyersNets / 12 / prix;
    const impotsLiquidation = placements.impotALaLiquidation(i + 1, trancheMarginale);
    const liquide = placements.valeur - impotsLiquidation - biens.impotLocatif + epargnePrecaution;
    patrimoine.push({
      annee: anneeDepart + i,
      impots: impotsLiquidation + biens.impotLocatif + biens.impotRevente,
      impotsAnnee: impots + deficitRetraite.impots + biens.impotLocatif + biens.cfe,
      liquide,
      immobilier: biens.immobilier,
      indice: indice(i + 1),
    });
    trajectoire.push({
      annee: anneeDepart + i,
      retrait,
      impots,
      pension,
      revenuPatrimoine,
      loyersNets,
      deficitRetraite,
      prelevementDeficitRetraite,
      coutLogement,
      resteAVivre: prelevementDeficitRetraite > 0 ? 0 : Math.max(0, pension + revenuPatrimoine + loyersNets - coutLogement),
      capital: { courants: liquide, constants: liquide / indice(i + 1) },
    });
  }
  const resultat: ResultatRetraite = {
    annee: anneeDepart + debut,
    resteAVivre: {
      pension: moyenne(trajectoire.map((p) => p.pension)),
      revenuPatrimoine: moyenne(trajectoire.map((p) => p.revenuPatrimoine)),
      loyersNets: moyenne(trajectoire.map((p) => p.loyersNets)),
      prelevementDeficitRetraite: moyenne(trajectoire.map((p) => p.prelevementDeficitRetraite)),
      coutLogement: moyenne(trajectoire.map((p) => p.coutLogement)),
      total: moyenne(trajectoire.map((p) => p.resteAVivre)),
    },
    trajectoire,
  };
  return { retraite: resultat, patrimoine };
}
