from decimal import Decimal

from oracle.locataire import CSG_DEDUCTIBLE, SaisieInvalide, UN, ZERO
from oracle.locatif import ANS_REPORT

PLAFOND_MICRO_BIC = Decimal(83600)
ABATTEMENT_MICRO_BIC = Decimal("0.5")
ABATTEMENT_MINIMUM = Decimal(305)
PS_BIC = Decimal("0.186")
TAUX_LOCAUX = Decimal("0.025")
TAUX_TOURISME = Decimal("0.015")
PLAFOND_FOYER = Decimal(10000)
PLAFOND_TOURISME = Decimal(5000)
SEUIL_LMP = Decimal(23000)
SEUIL_CFE = Decimal(5000)
TAUX_ABATTEMENT_REVENUS = Decimal("0.1")
PLANCHER_FRAIS = Decimal(509)
PLAFOND_FRAIS = Decimal(14555)
PLAFOND_ABATTEMENT_PENSION = Decimal(1000)
REGIMES_MEUBLES = ("micro-bic", "lmnp-reel")
MAX_BIENS = 3


def valider_meublee(meublee: dict) -> None:
    if not isinstance(meublee.get("tourisme"), bool):
        raise SaisieInvalide("meublé de tourisme : oui ou non")
    if meublee["mobilier"] < 0 or meublee["dureeMobilier"] < 1 or int(meublee["dureeMobilier"]) != meublee["dureeMobilier"] or not ZERO <= meublee["partTerrain"] < UN:
        raise SaisieInvalide("mobilier, durée du mobilier ou part du terrain invalide")
    if "cfe" not in meublee:
        raise SaisieInvalide("cotisation foncière des entreprises manquante")
    if meublee["cfe"] < 0:
        raise SaisieInvalide("cotisation foncière des entreprises négative")


def salaires_retenus(annuels: list[Decimal]) -> Decimal:
    return sum((s - min(s, PLAFOND_FRAIS, max(PLANCHER_FRAIS, TAUX_ABATTEMENT_REVENUS * s)) for s in annuels), ZERO)


def pension_retenue(annuelle: Decimal) -> Decimal:
    return annuelle - min(TAUX_ABATTEMENT_REVENUS * annuelle, PLAFOND_ABATTEMENT_PENSION)


class StatutLmp(Exception):
    def __init__(self, annee: int, bien: str):
        super().__init__(annee, bien)
        self.annee = annee
        self.bien = bien


class Cfe:
    def __init__(self, meubles: dict[str, dict]):
        self.meubles = meubles
        self.recettes: dict[int, dict[str, Decimal]] = {}

    def encaisser(self, annee: int, recettes: dict[str, Decimal]) -> None:
        self.recettes[annee] = recettes

    def due(self, annee: int, loues: list[str]) -> Decimal:
        if not self.recettes or not loues:
            return ZERO
        reference = self.recettes[max(min(self.recettes), annee - 2)]
        if sum(reference.values(), ZERO) <= SEUIL_CFE:
            return ZERO
        principal = max(loues, key=lambda nom: reference[nom])
        return sum((Decimal(self.meubles[nom]["cfe"]) for nom in loues if nom == principal or self.meubles[nom]["tourisme"]), ZERO)


class Amortissement:
    def __init__(self, meublee: dict, prix: Decimal, notaire: Decimal):
        self.tourisme = meublee["tourisme"]
        self.mobilier = Decimal(meublee["mobilier"])
        self.duree_mobilier = meublee["dureeMobilier"]
        self.base_locaux = (prix + notaire) * (UN - meublee["partTerrain"])
        self.dotations_locaux = ZERO
        self.dotations_mobilier = ZERO
        self.deduits_locaux = ZERO
        self.tranches: list[list] = []

    def immobiliser(self, annee: int, montant: Decimal) -> None:
        if montant > 0:
            self.tranches.append([annee, montant, ZERO])

    def doter(self, annee: int) -> tuple[Decimal, Decimal]:
        taux = TAUX_TOURISME if self.tourisme else TAUX_LOCAUX
        locaux = min(taux * self.base_locaux, self.base_locaux - self.dotations_locaux)
        self.dotations_locaux += locaux
        for tranche in self.tranches:
            if tranche[0] < annee:
                dotation = min(taux * tranche[1], tranche[1] - tranche[2])
                tranche[2] += dotation
                locaux += dotation
        mobilier = min(self.mobilier / self.duree_mobilier, self.mobilier - self.dotations_mobilier)
        self.dotations_mobilier += mobilier
        return locaux, mobilier


class Bic:
    def __init__(self, regime: str, tranche: Decimal):
        self.regime = regime
        self.applique: str | None = None
        self.tranche = tranche
        self.stock: list[list] = []
        self.recettes_passees: list[Decimal] = []
        self.perdus = ZERO

    def imposer(self, annee: int, lignes: list[tuple[Amortissement, Decimal, Decimal]], cfe: Decimal) -> Decimal:
        recettes = sum((r for _, r, _ in lignes), ZERO)
        charges = sum((c for _, _, c in lignes), cfe)
        self.stock = [s for s in self.stock if s[0] + ANS_REPORT >= annee]
        passees = self.recettes_passees
        micro = self.regime == "micro-bic" and not (len(passees) >= 2 and passees[-1] > PLAFOND_MICRO_BIC and passees[-2] > PLAFOND_MICRO_BIC)
        self.applique = ("micro-bic" if micro else "lmnp-reel") if lignes else None
        passees.append(recettes)
        if micro:
            resultat = recettes - max(min(ABATTEMENT_MINIMUM, recettes), ABATTEMENT_MICRO_BIC * recettes)
        else:
            resultat = self.reel(annee, [a for a, _, _ in lignes], recettes - charges)
        for s in self.stock:
            if resultat <= 0:
                break
            if s[0] == annee:
                continue
            utilise = min(s[1], resultat)
            s[1] -= utilise
            resultat -= utilise
        self.stock = [s for s in self.stock if s[1] > 0]
        return resultat * (self.tranche * (UN - CSG_DEDUCTIBLE) + PS_BIC)

    def reel(self, annee: int, biens: list[Amortissement], courant: Decimal) -> Decimal:
        dotations = [a.doter(annee) for a in biens]
        total = sum((dl + dm for dl, dm in dotations), ZERO)
        if courant < 0:
            self.stock.append([annee, -courant])
            self.perdus += total
            return ZERO
        t_brut = sum((dl for a, (dl, _) in zip(biens, dotations) if a.tourisme), ZERO)
        l_brut = sum((dl for a, (dl, _) in zip(biens, dotations) if not a.tourisme), ZERO)
        t = min(t_brut, PLAFOND_TOURISME)
        admis_locaux = min(l_brut + t, PLAFOND_FOYER)
        k = admis_locaux / (l_brut + t) if l_brut + t > 0 else ZERO
        disponibles = admis_locaux + sum((dm for _, dm in dotations), ZERO)
        deduits = min(disponibles, courant)
        ratio = deduits / disponibles if disponibles > 0 else ZERO
        for a, (dl, _) in zip(biens, dotations):
            part = (t / t_brut if t_brut > 0 else ZERO) if a.tourisme else UN
            a.deduits_locaux += dl * k * part * ratio
        self.perdus += total - deduits
        return courant - deduits

    @property
    def deficit(self) -> Decimal:
        return sum((s[1] for s in self.stock), ZERO)
