import { centimes } from './arrondi';
import type { Bareme } from './baremes';
import type { Meublee, RegimeFiscal } from './location';

export type BienAmortissable = { readonly meublee: Meublee; readonly valeurLocaux: number };

export type AnneeMeublee = { readonly recettes: number; readonly charges: number; readonly grosTravaux: number };

type Tranche = { readonly montant: number; dotee: number };

type Deficit = { readonly annee: number; reste: number };

const somme = (valeurs: readonly number[]) => valeurs.reduce((s, v) => s + v, 0);

export class ActiviteMeublee {
  private stock: Deficit[] = [];
  private readonly recettesPassees: number[] = [];
  private readonly dotationsLocaux: number[];
  private readonly dotationsMobilier: number[];
  private readonly deduits: number[];
  private readonly tranches: Tranche[][];
  private perdus = 0;
  regimeApplique: RegimeFiscal | null = null;

  constructor(
    private readonly micro: boolean,
    private readonly biens: readonly BienAmortissable[],
    private readonly trancheMarginale: number,
    private readonly bareme: Bareme,
  ) {
    this.dotationsLocaux = biens.map(() => 0);
    this.dotationsMobilier = biens.map(() => 0);
    this.deduits = biens.map(() => 0);
    this.tranches = biens.map(() => []);
  }

  impot(annee: number, annees: readonly AnneeMeublee[], cfe: number): number {
    const b = this.bareme;
    const recettes = somme(annees.map((a) => a.recettes));
    const charges = somme(annees.map((a) => a.charges)) + cfe;
    this.stock = this.stock.filter((d) => d.annee + b.anneesReportDeficitBic.valeur >= annee);
    const n = b.anneesDepassementMicroBic.valeur;
    const depasse = this.recettesPassees.length >= n && this.recettesPassees.slice(-n).every((r) => r > b.plafondMicroBic.valeur);
    this.recettesPassees.push(recettes);
    this.regimeApplique = this.micro && !depasse ? 'micro-bic' : 'lmnp-reel';
    let resultat =
      this.regimeApplique === 'micro-bic'
        ? recettes - Math.max(Math.min(b.abattementMinimumMicroBic.valeur, recettes), b.abattementMicroBic.valeur * recettes)
        : this.reel(annee, recettes, charges);
    annees.forEach((a, i) => this.tranches[i]!.push({ montant: a.grosTravaux, dotee: 0 }));
    for (const d of this.stock) {
      if (resultat <= 0) break;
      if (d.annee === annee) continue;
      const utilise = Math.min(d.reste, resultat);
      d.reste -= utilise;
      resultat -= utilise;
    }
    this.stock = this.stock.filter((d) => d.reste > 0);
    return resultat * (this.trancheMarginale * (1 - b.csgDeductible.valeur) + b.prelevementsSociauxBic.valeur);
  }

  suspendre(): void {
    this.regimeApplique = null;
  }

  private reel(annee: number, recettes: number, charges: number): number {
    const b = this.bareme;
    const dotations = this.biens.map(({ meublee, valeurLocaux }, i) => {
      const taux = meublee.tourisme ? b.tauxAmortissementTourisme.valeur : b.tauxAmortissementLocaux.valeur;
      const travaux = somme(
        this.tranches[i]!.map((t) => {
          const dotation = Math.min(taux * t.montant, t.montant - t.dotee);
          t.dotee += dotation;
          return dotation;
        }),
      );
      const bati = Math.min(taux * valeurLocaux, valeurLocaux - this.dotationsLocaux[i]!);
      const mobilier = Math.min(meublee.mobilier / meublee.dureeMobilier, meublee.mobilier - this.dotationsMobilier[i]!);
      this.dotationsLocaux[i]! += bati;
      this.dotationsMobilier[i]! += mobilier;
      return { locaux: bati + travaux, mobilier, tourisme: meublee.tourisme };
    });
    const courant = recettes - charges;
    const total = somme(dotations.map((d) => d.locaux + d.mobilier));
    if (courant < 0) {
      this.stock.push({ annee, reste: -courant });
      this.perdus += total;
      return 0;
    }
    const tourismeBrut = somme(dotations.filter((d) => d.tourisme).map((d) => d.locaux));
    const autresBrut = somme(dotations.filter((d) => !d.tourisme).map((d) => d.locaux));
    const tourisme = Math.min(tourismeBrut, b.plafondAmortissementTourisme.valeur);
    const locauxAdmis = Math.min(autresBrut + tourisme, b.plafondAmortissementFoyer.valeur);
    const k = autresBrut + tourisme > 0 ? locauxAdmis / (autresBrut + tourisme) : 0;
    const disponibles = locauxAdmis + somme(dotations.map((d) => d.mobilier));
    const deduits = Math.min(disponibles, courant);
    const ratio = disponibles > 0 ? deduits / disponibles : 0;
    dotations.forEach((d, i) => {
      const part = d.tourisme ? (tourismeBrut > 0 ? tourisme / tourismeBrut : 0) : 1;
      this.deduits[i]! += d.locaux * k * part * ratio;
    });
    this.perdus += total - deduits;
    return courant - deduits;
  }

  amortissementsDeduits(i: number): number {
    return this.deduits[i] ?? 0;
  }

  get totalDeduit(): number {
    return somme(this.deduits);
  }

  get totalPerdu(): number {
    return this.perdus;
  }

  get deficitReportable(): number {
    return somme(this.stock.map((d) => d.reste));
  }
}

export class CotisationFonciere {
  private readonly recettes: (readonly number[])[] = [];

  constructor(
    private readonly meubles: readonly Meublee[],
    private readonly bareme: Bareme,
  ) {}

  encaisser(recettes: readonly number[]): void {
    this.recettes.push(recettes);
  }

  due(i: number, loues: readonly number[]): number {
    const reference = this.recettes[Math.max(0, i - this.bareme.anneesReferenceCfe.valeur)];
    if (i === 0 || !reference || loues.length === 0 || centimes(somme(reference)) <= centimes(this.bareme.seuilRecettesCfe.valeur)) return 0;
    const principal = loues.reduce((m, j) => (reference[j]! > reference[m]! ? j : m));
    return somme(loues.filter((j) => j === principal || this.meubles[j]!.tourisme).map((j) => this.meubles[j]!.cfe));
  }
}

export function salairesRetenus(annuels: readonly number[], bareme: Bareme): number {
  const { abattementRevenusActivite: taux, abattementMinimumRevenusActivite: plancher, abattementMaximumRevenusActivite: plafond } = bareme;
  return annuels.reduce((s, salaire) => s + salaire - Math.min(salaire, plafond.valeur, Math.max(plancher.valeur, taux.valeur * salaire)), 0);
}

export function pensionRetenue(annuelle: number, bareme: Bareme): number {
  return annuelle - Math.min(bareme.abattementPensions.valeur * annuelle, bareme.abattementMaximumPensions.valeur);
}
