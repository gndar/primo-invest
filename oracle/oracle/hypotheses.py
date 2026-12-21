from decimal import Decimal

PROFILS = {
    "prudent": {
        "rendementPlacements": Decimal("0.04"),
        "haussePrixImmobilier": Decimal("0.005"),
        "hausseLoyers": Decimal("0.015"),
        "inflation": Decimal("0.025"),
        "tauxLivret": Decimal("0.017"),
    },
    "central": {
        "rendementPlacements": Decimal("0.06"),
        "haussePrixImmobilier": Decimal("0.02"),
        "hausseLoyers": Decimal("0.02"),
        "inflation": Decimal("0.02"),
        "tauxLivret": Decimal("0.017"),
    },
    "favorable": {
        "rendementPlacements": Decimal("0.07"),
        "haussePrixImmobilier": Decimal("0.03"),
        "hausseLoyers": Decimal("0.025"),
        "inflation": Decimal("0.015"),
        "tauxLivret": Decimal("0.017"),
    },
}

KRACH = {"rendementPlacements": Decimal("-0.4268"), "haussePrixImmobilier": Decimal("-0.093")}
STAGNATION = {"rendementPlacements": Decimal(0), "haussePrixImmobilier": Decimal(0)}


class HypothesesInvalides(ValueError):
    pass


def annees_touchees(stress: dict) -> list[int]:
    if stress["type"] == "krach":
        return [stress["annee"]]
    if stress["type"] == "stagnation":
        if stress["duree"] <= 0:
            raise HypothesesInvalides(f"stagnation de durée {stress['duree']}")
        return list(range(stress["debut"], stress["debut"] + stress["duree"]))
    raise HypothesesInvalides(f"stress test inconnu : {stress['type']}")


def serie(profil: str, annee_depart: int, annees: int, stress_tests: list[dict]) -> list[dict]:
    if annees <= 0:
        raise HypothesesInvalides("aucune année")
    chocs: dict[int, dict] = {}
    for stress in stress_tests:
        for annee in annees_touchees(stress):
            if not annee_depart <= annee < annee_depart + annees:
                raise HypothesesInvalides(f"{annee} hors de la période")
            if annee in chocs:
                raise HypothesesInvalides(f"{annee} : deux stress tests")
            chocs[annee] = KRACH if stress["type"] == "krach" else STAGNATION
    return [{**PROFILS[profil], **chocs.get(annee_depart + i, {})} for i in range(annees)]
