from decimal import localcontext

from oracle.achat import simuler_achat
from oracle.chaine import est_chaine, simuler_chaine
from oracle.demenagement import est_demenagement, simuler_demenagement
from oracle.locataire import UN, ZERO, produit, simuler_scenario, valider
from oracle.retraite import annees_activite, valider_retraite


def simuler(entree: dict) -> list[dict]:
    with localcontext() as ctx:
        ctx.prec = 50
        valider(entree)
        valider_retraite(entree)
        return [decrire_placements(entree, cumuler_impots(entree, simuler_un(entree, s))) for s in entree["scenarios"]]


def decrire_placements(entree: dict, resultat: dict) -> dict:
    if not resultat["faisable"]:
        return resultat
    annees = annees_activite(entree)
    verses = sum((point.pop("versementsMensuels") for point in resultat["trajectoire"]), ZERO)
    rendements = [h["rendementPlacements"] for h in entree["hypotheses"][:annees]]
    resultat["faits"]["placements"] = {
        "versementMensuelMoyen": verses / (12 * annees),
        "rendementAnnuelMoyen": produit(rendements) ** (UN / annees) - UN,
    }
    return resultat


def cumuler_impots(entree: dict, resultat: dict) -> dict:
    if not resultat["faisable"]:
        return resultat
    depart = entree["anneeDepart"]
    inflations = [h["inflation"] for h in entree["hypotheses"]]
    courants = constants = ZERO
    for point in resultat["trajectoire"]:
        montant = point.pop("impotsAnnee")
        courants += montant
        constants += montant / produit(inflations[: point["annee"] - depart + 1])
        point["impotsPayes"] = {"courants": courants, "constants": constants}
    return resultat


def simuler_un(entree: dict, scenario: dict) -> dict:
    if est_chaine(scenario):
        return simuler_chaine(entree, scenario)
    if est_demenagement(entree, scenario):
        return simuler_demenagement(entree, scenario)
    if any(e["type"] == "acheter" for e in scenario["evenements"]):
        return simuler_achat(entree, scenario)
    return simuler_scenario(entree, scenario)
