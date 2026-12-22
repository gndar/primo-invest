import { DEMI_CENTIME } from './arrondi';

const QUINZAINES = 24;

type Prelevement = { readonly bien: string; readonly montant: number; readonly debut: number; reste: number; mois: number | null };

export type FaitsEpargnePrecaution = { readonly montantPreleve: number; readonly moisReconstitution: number | null };

export class Livrets {
  private readonly prelevements: Prelevement[] = [];
  private quinzainesPerdues = 0;

  constructor(
    private montant: number,
    readonly utilisable: boolean,
  ) {}

  get solde(): number {
    return this.montant;
  }

  get mobilisable(): number {
    return this.utilisable ? this.montant : 0;
  }

  prelever(bien: string, montant: number, i: number): void {
    if (montant <= 0) return;
    this.montant -= montant;
    this.prelevements.push({ bien, montant, debut: 12 * i, reste: montant, mois: null });
  }

  reconstituerAuPremierJanvierEtRendreLExcedent(somme: number, i: number): number {
    return this.deposer(somme, 1, 12 * i);
  }

  reconstituerEtRendreLExcedent(versement: number, i: number, mois: number): number {
    return this.deposer(versement, mois, 12 * i + mois);
  }

  cloreAnnee(taux: number): void {
    this.montant += taux * (this.montant - this.quinzainesPerdues / QUINZAINES);
    this.quinzainesPerdues = 0;
  }

  faits(bien: string): FaitsEpargnePrecaution {
    const duBien = this.prelevements.filter((p) => p.bien === bien);
    const mois = duBien.map((p) => p.mois);
    return {
      montantPreleve: duBien.reduce((s, p) => s + p.montant, 0),
      moisReconstitution: mois.includes(null) ? null : Math.max(0, ...mois.map(Number)),
    };
  }

  private deposer(somme: number, moisDeLAnnee: number, moisEcoules: number): number {
    let excedent = somme;
    for (const p of this.prelevements) {
      if (p.mois !== null) continue;
      const depot = Math.min(excedent, p.reste);
      p.reste -= depot;
      excedent -= depot;
      this.montant += depot;
      this.quinzainesPerdues += depot * (2 * moisDeLAnnee - 1);
      if (p.reste >= DEMI_CENTIME) break;
      p.mois = moisEcoules - p.debut;
    }
    return excedent;
  }
}
