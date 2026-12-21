from collections.abc import Callable
from decimal import Decimal

from oracle.locataire import Placements, SaisieInvalide, UN, ZERO, impot_liquidation, produit

DOUZE = Decimal(12)
MODES = ("rente", "capital-preserve")
ANS_PEA_RETRAITE = 5


def annees_activite(entree: dict) -> int:
    retraite = entree.get("retraite")
    if retraite is None:
        return len(entree["hypotheses"])
    return retraite["ageDepart"] - retraite["age"]


def valider_retraite(entree: dict) -> None:
    r = entree.get("retraite")
    if r is None:
        return
    for champ in ("age", "ageDepart", "duree"):
        if not isinstance(r[champ], int):
            raise SaisieInvalide(f"{champ} doit être un entier")
    if r["ageDepart"] <= r["age"]:
        raise SaisieInvalide("âge de départ à la retraite inférieur ou égal à l'âge")
    if r["duree"] < 1:
        raise SaisieInvalide("durée de la retraite inférieure à un an")
    if r["pensionMensuelle"] < 0:
        raise SaisieInvalide("pension négative")
    if r["mode"] not in MODES:
        raise SaisieInvalide(f"mode inconnu : {r['mode']}")
    if len(entree["hypotheses"]) != r["ageDepart"] - r["age"] + r["duree"]:
        raise SaisieInvalide("les hypothèses doivent couvrir exactement l'activité et la retraite")
    if r["ageDepart"] - r["age"] < ANS_PEA_RETRAITE and any(s["enveloppe"] == "pea" for s in entree["scenarios"]):
        raise SaisieInvalide("retraite moins de 5 ans après l'ouverture du PEA")


def indice(hypotheses: list[dict], i: int) -> Decimal:
    return produit([h["inflation"] for h in hypotheses[:i]])


def retirer(p: Placements, montant: Decimal, anciennete: int, tranche: Decimal) -> Decimal:
    if p.valeur <= 0 or montant <= 0:
        return ZERO
    part = min(UN, montant / p.valeur)
    impot = impot_liquidation(p, anciennete, tranche, part)
    for poche in (p.principale, p.compte_titres):
        poche.valeur *= UN - part
        poche.versements *= UN - part
    return impot


def sans_immobilier(_: int) -> Decimal:
    return ZERO


def sans_location(_: int) -> dict:
    return {"loyers": ZERO, "impot": ZERO, "cfe": ZERO, "impotRevente": ZERO}


def vivre_retraite(
    entree: dict,
    placements: Placements,
    livrets: Decimal,
    cout_logement: Callable[[int], Decimal],
    immobilier: Callable[[int], Decimal] = sans_immobilier,
    location: Callable[[int], dict] = sans_location,
    ouverture: int = 0,
    gros_travaux: Callable[[int], Decimal] = sans_immobilier,
) -> tuple[dict, list[dict]]:
    r = entree["retraite"]
    hypotheses = entree["hypotheses"]
    depart = entree["anneeDepart"]
    tranche = entree["menage"]["trancheMarginale"]
    debut = annees_activite(entree)
    duree = r["duree"]
    rente = ZERO
    if r["mode"] == "rente":
        somme = ZERO
        croissance = UN
        for k in range(duree):
            i = debut + k
            somme += indice(hypotheses, i) / croissance
            croissance *= UN + hypotheses[i]["rendementPlacements"]
        rente = placements.valeur / somme
    points = []
    patrimoine = []
    for k in range(duree):
        i = debut + k
        h = hypotheses[i]
        prix = indice(hypotheses, i)
        g = UN + h["rendementPlacements"]
        if r["mode"] == "rente":
            brut = placements.valeur if k == duree - 1 else rente * prix
        else:
            brut = max(ZERO, placements.valeur * (UN - (UN + h["inflation"]) / g))
        impot = retirer(placements, brut, i - ouverture, tranche)
        placements.croitre(g)
        livrets *= UN + h["tauxLivret"]
        revenu = (brut - impot) / DOUZE / prix
        logement = cout_logement(i) / DOUZE / prix
        pension = r["pensionMensuelle"]
        loue = location(i)
        loyers = loue["loyers"] / DOUZE / prix
        impots_liquidation = impot_liquidation(placements, i + 1 - ouverture, tranche)
        liquide = placements.valeur - impots_liquidation - loue["impot"] + livrets
        deflateur = indice(hypotheses, i + 1)
        bien = immobilier(i)
        point = {
            "annee": depart + i,
            "versements": ZERO,
            "versementsMensuels": ZERO,
            "grosTravaux": gros_travaux(i),
            "impots": impots_liquidation + loue["impot"] + loue["impotRevente"],
            "impotsAnnee": impot + loue["impot"] + loue["cfe"],
            "courants": {"liquide": liquide, "immobilier": bien, "netLiquidable": liquide + bien},
            "constants": {"liquide": liquide / deflateur, "immobilier": bien / deflateur, "netLiquidable": (liquide + bien) / deflateur},
        }
        if "fiscalite" in loue:
            point["location"] = loue["fiscalite"]
        patrimoine.append(point)
        points.append(
            {
                "annee": depart + i,
                "retrait": brut,
                "impots": impot,
                "pension": pension,
                "revenuPatrimoine": revenu,
                "loyersNets": loyers,
                "coutLogement": logement,
                "resteAVivre": pension + revenu + loyers - logement,
                "capital": {"courants": liquide, "constants": liquide / deflateur},
            }
        )
    moyenne = {
        nom: sum((p[champ] for p in points), ZERO) / duree
        for nom, champ in (("pension", "pension"), ("revenuPatrimoine", "revenuPatrimoine"), ("loyersNets", "loyersNets"), ("coutLogement", "coutLogement"), ("total", "resteAVivre"))
    }
    return {"annee": depart + debut, "resteAVivre": moyenne, "trajectoire": points}, patrimoine
