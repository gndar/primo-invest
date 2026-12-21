from decimal import Decimal

PROFILS = {
    "pessimiste": {
        "rendementPlacements": Decimal("0.04"),
        "haussePrixImmobilier": Decimal("0.005"),
        "hausseLoyers": Decimal("0.015"),
        "inflation": Decimal("0.025"),
        "tauxLivret": Decimal("0.017"),
    },
    "prudent": {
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

KRACH = {"rendementPlacements": Decimal("-0.45"), "haussePrixImmobilier": Decimal("-0.1")}
STAGNATION = {"rendementPlacements": Decimal(0), "haussePrixImmobilier": Decimal(0)}

CRISE_JAPONAISE = [
    (
        3,
        {
            "rendementPlacements": Decimal("-0.242"),
            "haussePrixImmobilier": Decimal("-0.035"),
            "hausseLoyers": Decimal("0.026"),
            "inflation": Decimal("0.027"),
            "tauxLivret": Decimal("0.046"),
        },
    ),
    (
        7,
        {
            "rendementPlacements": Decimal(0),
            "haussePrixImmobilier": Decimal("-0.024"),
            "hausseLoyers": Decimal("0.012"),
            "inflation": Decimal("0.006"),
            "tauxLivret": Decimal("0.01"),
        },
    ),
]


class HypothesesInvalides(ValueError):
    pass


def taux_du_krach(evenement_marche: dict) -> dict:
    taux = {nom: Decimal(str(evenement_marche.get(nom, defaut))) for nom, defaut in KRACH.items()}
    for nom, valeur in taux.items():
        if valeur <= -1:
            raise HypothesesInvalides(f"krach, {nom} : {valeur}")
    return taux


def taux_imposes_de(evenement_marche: dict) -> list[tuple[int, dict]]:
    if evenement_marche["type"] == "krach":
        return [(evenement_marche["annee"], taux_du_krach(evenement_marche))]
    if evenement_marche["type"] == "stagnation":
        if evenement_marche["duree"] <= 0:
            raise HypothesesInvalides(f"stagnation de durée {evenement_marche['duree']}")
        return [(evenement_marche["debut"] + i, STAGNATION) for i in range(evenement_marche["duree"])]
    if evenement_marche["type"] == "crise-japonaise":
        valeurs = [taux for duree, taux in CRISE_JAPONAISE for _ in range(duree)]
        return [(evenement_marche["debut"] + i, taux) for i, taux in enumerate(valeurs)]
    raise HypothesesInvalides(f"événement de marché inconnu : {evenement_marche['type']}")


def serie(profil: str, annee_depart: int, annees: int, evenements_marche: list[dict]) -> list[dict]:
    if annees <= 0:
        raise HypothesesInvalides("aucune année")
    imposes: dict[int, dict] = {}
    for evenement_marche in evenements_marche:
        for annee, taux in taux_imposes_de(evenement_marche):
            if not annee_depart <= annee < annee_depart + annees:
                raise HypothesesInvalides(f"{annee} hors de la période")
            if annee in imposes:
                raise HypothesesInvalides(f"{annee} : deux événements de marché")
            imposes[annee] = taux
    return [{**PROFILS[profil], **imposes.get(annee_depart + i, {})} for i in range(annees)]
