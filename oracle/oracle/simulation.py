from decimal import localcontext

from oracle.achat import infaisable, simuler_achat
from oracle.chaine import est_chaine, simuler_chaine
from oracle.demenagement import est_demenagement, simuler_demenagement
from oracle.locataire import UN, ZERO, produit, simuler_scenario, valider
from oracle.retraite import DeficitRetraiteNonFinance, annees_activite, valider_retraite


def simuler(entree: dict) -> list[dict]:
    with localcontext() as ctx:
        ctx.prec = 50
        valider(entree)
        valider_retraite(entree)
        return [decrire_precaution(entree, decrire_placements(entree, cumuler_impots(entree, simuler_un(entree, s)))) for s in entree["scenarios"]]


def decrire_precaution(entree: dict, resultat: dict) -> dict:
    if not resultat["faisable"]:
        return resultat
    utilisable = entree["menage"].get("epargnePrecautionUtilisable", False)
    for point in resultat["trajectoire"]:
        reconstitution = point.pop("reconstitution", ZERO)
        if utilisable:
            point["reconstitution"] = reconstitution
    if not utilisable:
        for bien in resultat["faits"].get("biens", []):
            del bien["epargnePrecaution"]
    return resultat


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
    resultat = simuler_sans_bien_en_cause(entree, scenario)
    raison = resultat.get("raison")
    if raison and raison["code"] == "cout-logement-superieur-au-budget":
        raison["bien"] = bien_loue_en_cause(entree, scenario, raison["annee"])
    return resultat


def bien_loue_en_cause(entree: dict, scenario: dict, annee: int) -> str | None:
    mises_en_location = [e["bien"] for e in scenario["evenements"] if e["type"] == "mettre-en-location" and e["annee"] <= annee]
    if len(mises_en_location) != 1:
        return None
    bien = mises_en_location[0]
    reste = {**scenario, "evenements": [e for e in scenario["evenements"] if e.get("bien") != bien]}
    sans_le_bien = simuler_un(entree, reste)
    return bien if sans_le_bien["faisable"] or sans_le_bien["raison"]["annee"] > annee else None


def simuler_sans_bien_en_cause(entree: dict, scenario: dict) -> dict:
    try:
        return simuler_selon_les_evenements(entree, scenario)
    except DeficitRetraiteNonFinance as deficit:
        return infaisable(scenario["nom"], "deficit-retraite-non-finance", deficit.annee, None, montant=deficit.montant)


def simuler_selon_les_evenements(entree: dict, scenario: dict) -> dict:
    if est_chaine(scenario):
        return simuler_chaine(entree, scenario)
    if est_demenagement(entree, scenario):
        return simuler_demenagement(entree, scenario)
    if any(e["type"] == "acheter" for e in scenario["evenements"]):
        return simuler_achat(entree, scenario)
    return simuler_scenario(entree, scenario)
