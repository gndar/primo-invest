import type { Abattement, Bareme } from './baremes';

export type RegimeFiscal = 'micro-foncier' | 'reel-foncier' | 'micro-bic' | 'lmnp-reel';

export const REGIMES_NUS: readonly RegimeFiscal[] = ['micro-foncier', 'reel-foncier'];

export const REGIMES_MEUBLES: readonly RegimeFiscal[] = ['micro-bic', 'lmnp-reel'];

export const REGIMES_FISCAUX: readonly RegimeFiscal[] = [...REGIMES_NUS, ...REGIMES_MEUBLES];

export type Meublee = { readonly mobilier: number; readonly dureeMobilier: number; readonly partTerrain: number; readonly tourisme: boolean; readonly cfe: number };

export type Rotation = { readonly annees: number; readonly frais: number };

export type MettreEnLocation = {
  readonly type: 'mettre-en-location';
  readonly annee: number;
  readonly bien: string;
  readonly loyerMensuel: number;
  readonly chargesRecuperables: number;
  readonly vacance: number;
  readonly gestion: number;
  readonly assuranceProprietaire: number;
  readonly rotation: Rotation;
  readonly regime?: RegimeFiscal;
  readonly meublee?: Meublee;
};

export type FaitsLocation = { readonly regime: RegimeFiscal; readonly loyersAnnuels: number; readonly chargesAnnuelles: number };

export type FiscaliteNue = { readonly regime: RegimeFiscal | null; readonly impotRevenusFonciers: number; readonly deficitReportable: number };

export type FiscaliteMeublee = {
  readonly regime: RegimeFiscal | null;
  readonly impotBic: number;
  readonly cfe: number;
  readonly deficitReportable: number;
  readonly amortissementsDeduits: number;
  readonly amortissementsPerdus: number;
};

export type FiscaliteLocative = { readonly impotRevente: number; readonly nue?: FiscaliteNue; readonly meublee?: FiscaliteMeublee };

export type AnneeFonciere = {
  readonly annee: number;
  readonly recettes: number;
  readonly fraisEmprunt: number;
  readonly autresCharges: number;
};

type Deficit = { readonly annee: number; reste: number };

export class Foncier {
  private stock: Deficit[] = [];
  private readonly imputations = new Map<number, number>();
  regimeApplique: RegimeFiscal | null = null;

  constructor(
    private readonly regime: RegimeFiscal,
    private readonly trancheMarginale: number,
    private readonly bareme: Bareme,
  ) {}

  impot({ annee, recettes, fraisEmprunt, autresCharges }: AnneeFonciere): number {
    const b = this.bareme;
    this.expirer(annee);
    let resultat = 0;
    let imputation = 0;
    this.regimeApplique = this.regime === 'micro-foncier' && recettes <= b.plafondMicroFoncier.valeur ? 'micro-foncier' : 'reel-foncier';
    if (this.regimeApplique === 'micro-foncier') {
      resultat = (1 - b.abattementMicroFoncier.valeur) * recettes;
    } else {
      const partInterets = Math.max(0, fraisEmprunt - recettes);
      const net = recettes - fraisEmprunt - autresCharges;
      if (net >= 0) resultat = net;
      else {
        const partAutres = -net - partInterets;
        imputation = Math.min(partAutres, b.plafondDeficitRevenuGlobal.valeur);
        this.stock.push({ annee, reste: -net - imputation });
      }
    }
    for (const d of this.stock) {
      if (resultat <= 0) break;
      if (d.annee === annee) continue;
      const utilise = Math.min(d.reste, resultat);
      d.reste -= utilise;
      resultat -= utilise;
    }
    this.stock = this.stock.filter((d) => d.reste > 0);
    this.imputations.set(annee, imputation);
    const taux = this.trancheMarginale * (1 - b.csgDeductible.valeur) + b.prelevementsSociauxFonciers.valeur;
    return resultat * taux - imputation * this.trancheMarginale;
  }

  get deficitReportable(): number {
    return this.stock.reduce((s, d) => s + d.reste, 0);
  }

  suspendre(annee: number): void {
    this.regimeApplique = null;
    this.expirer(annee);
  }

  private expirer(annee: number): void {
    this.stock = this.stock.filter((d) => d.annee + this.bareme.anneesReportDeficitFoncier.valeur >= annee);
  }

  cesser(derniereAnnee: number): number {
    const reprise = this.reprise(derniereAnnee);
    this.imputations.clear();
    return reprise;
  }

  reprise(anneeRevente: number): number {
    let total = 0;
    for (const [annee, montant] of this.imputations) if (annee + this.bareme.anneesLocationApresImputation.valeur > anneeRevente) total += montant;
    return total * this.trancheMarginale;
  }
}

export type Revente = {
  readonly prixAchat: number;
  readonly fraisNotaire: number;
  readonly prixCessionNet: number;
  readonly detention: number;
  readonly personnes: 1 | 2;
  readonly amortissementsDeduits?: number;
};

function abattement(tranches: readonly Abattement[], detention: number): number {
  const cumul = tranches.reduce((s, { de, a, taux }) => s + Math.max(0, Math.min(detention, a) - de + 1) * taux, 0);
  return Math.min(1, cumul);
}

function surtaxe(montant: number, bareme: Bareme): number {
  const { seuil, paliers } = bareme.surtaxePlusValue;
  if (montant <= seuil) return 0;
  const palier = paliers.find((p) => p.plafond === null || montant <= p.plafond);
  if (!palier) return 0;
  return palier.taux * montant - (palier.plafond === null ? 0 : (palier.plafond - montant) * palier.lissage);
}

export function impotPlusValue({ prixAchat, fraisNotaire, prixCessionNet, detention, personnes, amortissementsDeduits = 0 }: Revente, bareme: Bareme): number {
  const b = bareme;
  const travaux = detention > b.anneesForfaitTravaux.valeur ? b.forfaitTravaux.valeur * prixAchat : 0;
  const acquisition = prixAchat - amortissementsDeduits + Math.max(b.forfaitFraisAcquisition.valeur * prixAchat, fraisNotaire) + travaux;
  const brute = Math.max(0, prixCessionNet - acquisition);
  const imposable = brute * (1 - abattement(b.abattementsPlusValue.impot, detention));
  const prelevements = brute * (1 - abattement(b.abattementsPlusValue.prelevements, detention)) * b.prelevementsSociauxPlusValueImmobiliere.valeur;
  return b.impotPlusValueImmobiliere.valeur * imposable + prelevements + personnes * surtaxe(imposable / personnes, bareme);
}
