import type { Logement } from './parcours';
import type { Bareme } from './baremes';
import { mensualite } from './pret';

export type Bien = {
  readonly nom: string;
  readonly prix: number;
  readonly taxeFonciere: number;
  readonly copropriete: number;
  readonly entretien: number;
  readonly assuranceHabitation: number;
  readonly fraisRevente: number;
  readonly grosTravaux: number;
  readonly logementEquivalent?: Logement;
};

export type AssuranceEmprunteur = { readonly taux: number; readonly quotite: number };

export type Acheter = {
  readonly type: 'acheter';
  readonly annee: number;
  readonly bien: string;
  readonly apport?: number;
  readonly fraisGarantie: number;
  readonly fraisFormalites: number;
  readonly tauxAnnuel: number;
  readonly dureeMois: number;
  readonly assurances: readonly AssuranceEmprunteur[];
};

export type FaitsAchat = {
  readonly prix: number;
  readonly fraisNotaire: number;
  readonly fraisGarantie: number;
  readonly apport: number;
  readonly emprunt: number;
  readonly mensualite: number;
  readonly assuranceMensuelle: number;
  readonly tauxEndettement: number;
};

export type EchecAchat =
  | { readonly raison: 'apport-superieur-a-l-epargne' | 'apport-inferieur-aux-frais'; readonly montant: number }
  | { readonly raison: 'duree-hcsf' }
  | { readonly raison: 'taux-endettement-hcsf'; readonly tauxEndettement: number | 'aucun-revenu'; readonly tauxMax: number };

function emolumentVente(prix: number, bareme: Bareme): number {
  let total = 0;
  let bas = 0;
  for (const { plafond, taux } of bareme.emolumentVente.tranches) {
    const haut = Math.min(prix, plafond ?? prix);
    if (haut > bas) total += (haut - bas) * taux;
    if (plafond === null || prix <= plafond) break;
    bas = plafond;
  }
  return total;
}

export function fraisDeNotaire(prix: number, fraisFormalites: number, bareme: Bareme, majoree = false): number {
  const departementale = prix * (bareme.taxeDepartementale.valeur + (majoree ? bareme.majorationDepartementale.valeur : 0));
  const droits = departementale + prix * bareme.taxeCommunale.valeur + departementale * bareme.fraisAssiette.valeur;
  const emoluments = emolumentVente(prix, bareme) * (1 + bareme.tvaEmoluments.valeur);
  const securite = Math.max(bareme.minimumContributionSecuriteImmobiliere.valeur, prix * bareme.contributionSecuriteImmobiliere.valeur);
  return droits + emoluments + securite + fraisFormalites;
}

export type Financement = { readonly faits: FaitsAchat; readonly credit: Credit };

export type Investissement = { readonly loyerMensuel: number };

export type Encours = { readonly credits: number; readonly loyers: number };

export function majorationApplicable(achat: Pick<Acheter, 'annee'>, bareme: Bareme, locatif: boolean, dejaProprietaire = false): boolean {
  return (locatif || dejaProprietaire) && achat.annee <= bareme.majorationDepartementale.derniereAnnee;
}

export function financer(
  achat: Acheter & { readonly apport: number },
  bien: Bien,
  epargneDisponible: number,
  revenusMensuels: number,
  bareme: Bareme,
  investissement?: Investissement,
  encours: Encours = { credits: 0, loyers: 0 },
  dejaProprietaire = false,
): EchecAchat | Financement {
  const fraisNotaire = fraisDeNotaire(bien.prix, achat.fraisFormalites, bareme, majorationApplicable(achat, bareme, investissement !== undefined, dejaProprietaire));
  const frais = fraisNotaire + achat.fraisGarantie;
  if (achat.apport > epargneDisponible) return { raison: 'apport-superieur-a-l-epargne', montant: achat.apport - epargneDisponible };
  if (achat.apport < frais) return { raison: 'apport-inferieur-aux-frais', montant: frais - achat.apport };
  const emprunt = bien.prix + frais - achat.apport;
  const faits = { prix: bien.prix, fraisNotaire, fraisGarantie: achat.fraisGarantie, apport: achat.apport, emprunt };
  if (emprunt <= 0) return { faits: { ...faits, mensualite: 0, assuranceMensuelle: 0, tauxEndettement: 0 }, credit: new Credit(0, 0, 0, 0, 0) };
  if (achat.dureeMois > bareme.dureeMaxMoisHcsf.valeur) return { raison: 'duree-hcsf' };
  const echeance = mensualite({ capital: emprunt, tauxAnnuel: achat.tauxAnnuel, dureeMois: achat.dureeMois });
  const assuranceMensuelle = (emprunt * achat.assurances.reduce((s, a) => s + a.taux * a.quotite, 0)) / 12;
  const loyers = encours.loyers + (investissement?.loyerMensuel ?? 0);
  const revenus = revenusMensuels + (loyers > 0 ? bareme.ponderationLoyersHcsf.valeur * loyers : 0);
  if (!(revenus > 0)) return { raison: 'taux-endettement-hcsf', tauxEndettement: 'aucun-revenu', tauxMax: bareme.tauxEffortMaxHcsf.valeur };
  const tauxEndettement = (encours.credits + (echeance + assuranceMensuelle)) / revenus;
  if (!(tauxEndettement <= bareme.tauxEffortMaxHcsf.valeur)) return { raison: 'taux-endettement-hcsf', tauxEndettement, tauxMax: bareme.tauxEffortMaxHcsf.valeur };
  return {
    faits: { ...faits, mensualite: echeance, assuranceMensuelle, tauxEndettement },
    credit: new Credit(emprunt, achat.tauxAnnuel, achat.dureeMois, echeance, assuranceMensuelle),
  };
}

export class Credit {
  private echeances = 0;
  private fraisEmprunt = 0;

  constructor(
    private capitalRestantDu: number,
    private readonly tauxAnnuel: number,
    private readonly dureeMois: number,
    private readonly mensualite: number,
    private readonly assuranceMensuelle: number,
  ) {}

  payerMois(): number {
    if (this.echeances >= this.dureeMois) return 0;
    this.echeances += 1;
    this.fraisEmprunt += (this.capitalRestantDu * this.tauxAnnuel) / 12 + this.assuranceMensuelle;
    this.capitalRestantDu = this.echeances === this.dureeMois ? 0 : this.capitalRestantDu * (1 + this.tauxAnnuel / 12) - this.mensualite;
    return this.mensualite + this.assuranceMensuelle;
  }

  chargeMensuelle(): number {
    return this.echeances < this.dureeMois ? this.mensualite + this.assuranceMensuelle : 0;
  }

  releverFraisEmprunt(): number {
    const frais = this.fraisEmprunt;
    this.fraisEmprunt = 0;
    return frais;
  }

  remboursementALaVente(bareme: Bareme): { readonly capitalRembourse: number; readonly indemnites: number } {
    const crd = this.capitalRestantDu;
    const indemnites = Math.min((crd * this.tauxAnnuel * bareme.moisInteretsIndemnites.valeur) / 12, bareme.plafondIndemnitesCapital.valeur * crd);
    return { capitalRembourse: crd, indemnites };
  }

  soldeALaVente(bareme: Bareme): number {
    const { capitalRembourse, indemnites } = this.remboursementALaVente(bareme);
    return capitalRembourse + indemnites;
  }
}
