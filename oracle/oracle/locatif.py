from decimal import Decimal

from oracle.achat import CSI_MINIMUM, CSI_TAUX, FRAIS_ASSIETTE, TAXE_COMMUNALE, TAXE_DEPARTEMENTALE, TVA, emolument_vente
from oracle.locataire import CSG_DEDUCTIBLE, UN, ZERO

MAJORATION_DEPARTEMENTALE = Decimal("0.005")
DERNIERE_ANNEE_MAJORATION = 2028
PONDERATION_LOYERS = Decimal("0.7")
PLAFOND_MICRO = Decimal(15000)
ABATTEMENT_MICRO = Decimal("0.3")
FORFAIT_LOCAL = Decimal(20)
PLAFOND_DEFICIT_GLOBAL = Decimal(10700)
ANS_REPORT = 10
ANS_LOCATION_APRES_IMPUTATION = 3
PS_FONCIER = Decimal("0.172")
IR_PLUS_VALUE = Decimal("0.19")
PS_PLUS_VALUE = Decimal("0.172")
FORFAIT_ACQUISITION = Decimal("0.075")
FORFAIT_TRAVAUX = Decimal("0.15")
ANS_FORFAIT_TRAVAUX = 5
REGIMES = ("micro-foncier", "reel-foncier")


def abattement_ir(d: int) -> Decimal:
    if d <= 5:
        return ZERO
    if d <= 21:
        return Decimal("0.06") * (d - 5)
    return UN


def abattement_ps(d: int) -> Decimal:
    if d <= 5:
        return ZERO
    if d <= 21:
        return Decimal("0.0165") * (d - 5)
    if d == 22:
        return Decimal("0.0165") * 16 + Decimal("0.016")
    if d <= 30:
        return Decimal("0.0165") * 16 + Decimal("0.016") + Decimal("0.09") * (d - 22)
    return UN


def surtaxe(pv: Decimal) -> Decimal:
    if pv <= 50000:
        return ZERO
    paliers = [
        (60000, "0.02", 60000, Decimal(1) / 20),
        (100000, "0.02", None, None),
        (110000, "0.03", 110000, Decimal(1) / 10),
        (150000, "0.03", None, None),
        (160000, "0.04", 160000, Decimal("0.15")),
        (200000, "0.04", None, None),
        (210000, "0.05", 210000, Decimal("0.20")),
        (250000, "0.05", None, None),
        (260000, "0.06", 260000, Decimal("0.25")),
    ]
    for haut, taux, borne, coef in paliers:
        if pv <= haut:
            montant = Decimal(taux) * pv
            return montant - (borne - pv) * coef if borne is not None else montant
    return Decimal("0.06") * pv


def frais_notaire_locatif(prix: Decimal, formalites: Decimal, annee: int) -> Decimal:
    departementale = TAXE_DEPARTEMENTALE + (MAJORATION_DEPARTEMENTALE if annee <= DERNIERE_ANNEE_MAJORATION else ZERO)
    droits = prix * departementale + prix * TAXE_COMMUNALE + prix * departementale * FRAIS_ASSIETTE
    return droits + emolument_vente(prix) * (UN + TVA) + max(CSI_MINIMUM, prix * CSI_TAUX) + formalites


def revenu_foncier(regime: str, recettes: Decimal, frais_emprunt: Decimal, autres: Decimal, stock: list[list], annee: int) -> tuple[Decimal, Decimal, list[list]]:
    stock = [s for s in stock if s[0] + ANS_REPORT >= annee]
    imputation = ZERO
    if regime == "micro-foncier" and recettes <= PLAFOND_MICRO:
        resultat = (UN - ABATTEMENT_MICRO) * recettes
    elif recettes >= frais_emprunt:
        resultat = recettes - frais_emprunt - autres
        if resultat < 0:
            imputation = min(-resultat, PLAFOND_DEFICIT_GLOBAL)
            stock.append([annee, -resultat - imputation])
            resultat = ZERO
    else:
        part_interets = frais_emprunt - recettes
        imputation = min(autres, PLAFOND_DEFICIT_GLOBAL)
        stock.append([annee, part_interets + autres - imputation])
        resultat = ZERO
    for s in stock:
        if resultat <= 0:
            break
        utilise = min(s[1], resultat)
        s[1] -= utilise
        resultat -= utilise
    return resultat, imputation, [s for s in stock if s[1] > 0]


def impot_foncier(resultat: Decimal, imputation: Decimal, tranche: Decimal) -> Decimal:
    return resultat * (tranche * (UN - CSG_DEDUCTIBLE) + PS_FONCIER) - imputation * tranche


def impot_plus_value(prix: Decimal, notaire: Decimal, cession: Decimal, d: int, personnes: int, deduits: Decimal = ZERO) -> Decimal:
    acquisition = prix - deduits + max(FORFAIT_ACQUISITION * prix, notaire) + (FORFAIT_TRAVAUX * prix if d > ANS_FORFAIT_TRAVAUX else ZERO)
    pv = max(ZERO, cession - acquisition)
    imposable = pv * (UN - abattement_ir(d))
    return IR_PLUS_VALUE * imposable + PS_PLUS_VALUE * pv * (UN - abattement_ps(d)) + personnes * surtaxe(imposable / personnes)


class Foncier:
    def __init__(self, regime: str, tranche: Decimal):
        self.regime = regime
        self.applique: str | None = None
        self.tranche = tranche
        self.stock: list[list] = []
        self.imputations: dict[int, Decimal] = {}

    def imposer(self, annee: int, recettes: Decimal, frais_emprunt: Decimal, autres: Decimal) -> Decimal:
        self.applique = "micro-foncier" if self.regime == "micro-foncier" and recettes <= PLAFOND_MICRO else "reel-foncier"
        resultat, imputation, self.stock = revenu_foncier(self.regime, recettes, frais_emprunt, autres, self.stock, annee)
        self.imputations[annee] = imputation
        return impot_foncier(resultat, imputation, self.tranche)

    def sans_location(self, annee: int, retour: bool) -> Decimal:
        self.applique = None
        self.stock = [s for s in self.stock if s[0] + ANS_REPORT >= annee]
        if not retour:
            return ZERO
        reintegrees = [y for y in self.imputations if y + ANS_LOCATION_APRES_IMPUTATION > annee - 1]
        return self.tranche * sum((self.imputations.pop(y) for y in reintegrees), ZERO)

    def reprise(self, annee: int) -> Decimal:
        return self.tranche * sum((v for y, v in self.imputations.items() if y + ANS_LOCATION_APRES_IMPUTATION > annee), ZERO)

    @property
    def deficit(self) -> Decimal:
        return sum((s[1] for s in self.stock), ZERO)
