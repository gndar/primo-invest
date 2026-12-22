import type { Bareme } from './baremes';

export type Enveloppe = 'pea' | 'assurance-vie' | 'compte-titres';

const BISSECTIONS = 60;

type Poche = { valeur: number; versements: number };

const gain = (p: Poche) => p.valeur - p.versements;

export class Placements {
  private readonly principale: Poche = { valeur: 0, versements: 0 };
  private readonly compteTitres: Poche = { valeur: 0, versements: 0 };
  anneePlafondPea: number | null = null;
  private ouverture = 0;

  constructor(
    private readonly enveloppe: Enveloppe,
    private readonly personnes: 1 | 2,
    private readonly bareme: Bareme,
  ) {}

  verser(montant: number, annee: number): void {
    if (this.enveloppe !== 'pea') {
      this.ajouter(this.principale, montant);
      return;
    }
    const place = Math.max(0, this.bareme.plafondVersementsPea.valeur * this.personnes - this.principale.versements);
    const dansPea = Math.min(montant, place);
    this.ajouter(this.principale, dansPea);
    if (montant > dansPea) {
      this.ajouter(this.compteTitres, montant - dansPea);
      this.anneePlafondPea ??= annee;
    }
  }

  croitre(facteur: number): void {
    this.principale.valeur *= facteur;
    this.compteTitres.valeur *= facteur;
  }

  get valeur(): number {
    return this.principale.valeur + this.compteTitres.valeur;
  }

  impotALaLiquidation(anciennete: number, trancheMarginale: number): number {
    return this.impot(anciennete, trancheMarginale, 1);
  }

  liquider(anciennete: number, trancheMarginale: number): number {
    const net = this.valeur - this.impot(anciennete, trancheMarginale, 1);
    for (const poche of [this.principale, this.compteTitres]) {
      poche.valeur = 0;
      poche.versements = 0;
    }
    this.ouverture = anciennete;
    return net;
  }

  impotDuRetrait(montant: number, anciennete: number, trancheMarginale: number): number {
    return this.impot(anciennete, trancheMarginale, this.partDe(montant));
  }

  retraitPourUnNetDe(net: number, anciennete: number, trancheMarginale: number): number {
    const netDe = (retrait: number) => retrait - this.impotDuRetrait(retrait, anciennete, trancheMarginale);
    if (netDe(this.valeur) <= net) return this.valeur;
    let [trop, pasAssez] = [this.valeur, 0];
    for (let k = 0; k < BISSECTIONS; k++) {
      const milieu = (trop + pasAssez) / 2;
      if (netDe(milieu) >= net) trop = milieu;
      else pasAssez = milieu;
    }
    return trop;
  }

  retirer(montant: number): void {
    const part = this.partDe(montant);
    for (const poche of [this.principale, this.compteTitres]) {
      poche.valeur *= 1 - part;
      poche.versements *= 1 - part;
    }
  }

  private partDe(montant: number): number {
    return this.valeur <= 0 || montant <= 0 ? 0 : Math.min(1, montant / this.valeur);
  }

  private impot(ancienneteDepuisDepart: number, trancheMarginale: number, part: number): number {
    const b = this.bareme;
    const anciennete = ancienneteDepuisDepart - this.ouverture;
    let plusValues = 0;
    let prelevements = 0;
    let impotForfaitaire = 0;
    let baseBareme = 0;
    if (this.enveloppe === 'compte-titres') plusValues += part * gain(this.principale);
    if (this.enveloppe === 'pea') {
      plusValues += part * gain(this.compteTitres);
      if (anciennete >= b.anneesExonerationPea.valeur) prelevements += b.prelevementsSociauxPlacements.valeur * Math.max(0, part * gain(this.principale));
      else plusValues += part * gain(this.principale);
    }
    if (this.enveloppe === 'assurance-vie') {
      const produits = Math.max(0, part * gain(this.principale));
      prelevements += b.prelevementsSociauxAssuranceVie.valeur * produits;
      if (anciennete < b.anneesAssuranceVie.valeur) {
        impotForfaitaire += b.impotForfaitaire.valeur * produits;
        baseBareme += produits;
      } else {
        const abattement = (this.personnes === 2 ? b.abattementAssuranceVieCouple : b.abattementAssuranceVieSeul).valeur;
        const seuil = b.seuilPrimesAssuranceVie.valeur * this.personnes;
        const primes = this.principale.versements;
        const partReduite = primes <= seuil ? produits : (produits * seuil) / primes;
        const partNormale = produits - partReduite;
        const abattementReduite = Math.min(abattement, partReduite);
        const abattementNormale = Math.min(abattement - abattementReduite, partNormale);
        impotForfaitaire +=
          b.impotAssuranceVieReduit.valeur * (partReduite - abattementReduite) + b.impotForfaitaire.valeur * (partNormale - abattementNormale);
        baseBareme += Math.max(0, produits - abattement);
      }
    }
    const assiette = Math.max(0, plusValues);
    prelevements += b.prelevementsSociauxPlacements.valeur * assiette;
    impotForfaitaire += b.impotForfaitaire.valeur * assiette;
    baseBareme += assiette;
    const impotBareme = trancheMarginale * (1 - b.csgDeductible.valeur) * baseBareme;
    return prelevements + Math.min(impotForfaitaire, impotBareme);
  }

  private ajouter(poche: Poche, montant: number): void {
    poche.valeur += montant;
    poche.versements += montant;
  }
}
