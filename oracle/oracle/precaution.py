from dataclasses import dataclass
from decimal import Decimal

from oracle.locataire import Placements, ZERO

DEMI_CENTIME = Decimal("0.005")
QUINZAINES = Decimal(24)


@dataclass
class Prelevement:
    bien: str
    montant: Decimal
    mois_ecoules: int
    reste: Decimal
    mois_reconstitution: int | None = None


class EpargnePrecaution:
    def __init__(self, menage: dict):
        self.solde: Decimal = menage["epargnePrecaution"]
        self.utilisable: bool = menage.get("epargnePrecautionUtilisable", False)
        self.prelevements: list[Prelevement] = []
        self.sans_interets = ZERO

    @property
    def mobilisable(self) -> Decimal:
        return self.solde if self.utilisable else ZERO

    def prelever(self, bien: str, montant: Decimal, rang: int) -> None:
        if montant > 0:
            self.solde -= montant
            self.prelevements.append(Prelevement(bien, montant, 12 * rang, montant))

    def placer_capital(self, placements: Placements, montant: Decimal, annee: int, rang: int) -> None:
        placements.verser(montant - self._reconstituer(montant, 12 * rang, 1), annee)

    def placer_versement(self, placements: Placements, montant: Decimal, annee: int, rang: int, mois: int) -> Decimal:
        reconstitue = self._reconstituer(montant, 12 * rang + mois, mois)
        placements.verser(montant - reconstitue, annee)
        return reconstitue

    def _reconstituer(self, montant: Decimal, mois_ecoules: int, mois_du_depot: int) -> Decimal:
        total = ZERO
        for p in self.prelevements:
            if p.mois_reconstitution is not None:
                continue
            verse = min(montant - total, p.reste)
            total += verse
            p.reste -= verse
            if p.reste >= DEMI_CENTIME:
                break
            p.mois_reconstitution = mois_ecoules - p.mois_ecoules
        self.solde += total
        self.sans_interets += total * (2 * mois_du_depot - 1) / QUINZAINES
        return total

    def capitaliser(self, taux: Decimal) -> None:
        self.solde += (self.solde - self.sans_interets) * taux
        self.sans_interets = ZERO

    def faits(self, bien: str) -> dict:
        siens = [p for p in self.prelevements if p.bien == bien]
        durees = [p.mois_reconstitution for p in siens]
        return {
            "montantPreleve": sum((p.montant for p in siens), ZERO),
            "moisReconstitution": None if None in durees else max(durees, default=0),
        }
