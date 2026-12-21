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
  readonly coutLogement: number;
  readonly total: number;
};

export type PointRetraite = {
  readonly annee: number;
  readonly retrait: number;
  readonly impots: number;
  readonly pension: number;
  readonly revenuPatrimoine: number;
  readonly loyersNets: number;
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

export function vivreLaRetraite({ retraite, anneeDepart, trancheMarginale, hypotheses, placements, livrets, vivreAnnee }: Retraiter): Retraitee {
  const debut = anneesActivite(retraite);
  const indices = [1];
  for (const h of hypotheses) indices.push(indices[indices.length - 1]! * (1 + h.inflation));
  const indice = (i: number) => indices[i]!;
  const annuel = (i: number) => hypotheses[i]!;
  let rente = 0;
  if (retraite.mode === 'rente') {
    let somme = 0;
    let croissance = 1;
    for (let k = 0; k < retraite.duree; k++) {
      somme += indice(debut + k) / croissance;
      croissance *= 1 + annuel(debut + k).rendementPlacements;
    }
    rente = placements.valeur / somme;
  }
  let epargnePrecaution = livrets;
  const trajectoire: PointRetraite[] = [];
  const patrimoine: PatrimoineRetraite[] = [];
  for (let k = 0; k < retraite.duree; k++) {
    const i = debut + k;
    const h = annuel(i);
    const prix = indice(i);
    const g = 1 + h.rendementPlacements;
    const retrait =
      retraite.mode === 'rente'
        ? k === retraite.duree - 1
          ? placements.valeur
          : rente * prix
        : Math.max(0, placements.valeur * (1 - (1 + h.inflation) / g));
    const impots = placements.retirer(retrait, i, trancheMarginale);
    placements.croitre(g);
    epargnePrecaution *= 1 + h.tauxLivret;
    const revenuPatrimoine = (retrait - impots) / 12 / prix;
    const biens = vivreAnnee(anneeDepart + i);
    const coutLogement = biens.coutLogement / 12 / prix;
    const pension = retraite.pensionMensuelle;
    const loyersNets = biens.loyersNets / 12 / prix;
    const impotsLiquidation = placements.impotALaLiquidation(i + 1, trancheMarginale);
    const liquide = placements.valeur - impotsLiquidation - biens.impotLocatif + epargnePrecaution;
    patrimoine.push({
      annee: anneeDepart + i,
      impots: impotsLiquidation + biens.impotLocatif + biens.impotRevente,
      impotsAnnee: impots + biens.impotLocatif + biens.cfe,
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
      coutLogement,
      resteAVivre: pension + revenuPatrimoine + loyersNets - coutLogement,
      capital: { courants: liquide, constants: liquide / indice(i + 1) },
    });
  }
  const resultat: ResultatRetraite = {
    annee: anneeDepart + debut,
    resteAVivre: {
      pension: moyenne(trajectoire.map((p) => p.pension)),
      revenuPatrimoine: moyenne(trajectoire.map((p) => p.revenuPatrimoine)),
      loyersNets: moyenne(trajectoire.map((p) => p.loyersNets)),
      coutLogement: moyenne(trajectoire.map((p) => p.coutLogement)),
      total: moyenne(trajectoire.map((p) => p.resteAVivre)),
    },
    trajectoire,
  };
  return { retraite: resultat, patrimoine };
}
