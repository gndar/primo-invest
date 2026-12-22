from collections.abc import Callable
from decimal import Decimal

from oracle.locataire import Placements, SaisieInvalide, UN, ZERO, impot_liquidation, produit

DOUZE = Decimal(12)
MODES = ("rente", "capital-preserve")
ANS_PEA_RETRAITE = 5
DEMI_CENTIME = Decimal("0.005")
PRECISION_RETRAIT = Decimal("1e-40")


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


def retirer(p: Placements, montant: Decimal) -> None:
    if montant <= 0:
        return
    part = montant / p.valeur
    for poche in (p.principale, p.compte_titres):
        poche.valeur *= UN - part
        poche.versements *= UN - part


class DeficitRetraiteNonFinance(Exception):
    def __init__(self, annee: int, montant: Decimal):
        super().__init__(annee)
        self.annee = annee
        self.montant = montant


def retrait_pour(p: Placements, net: Decimal, minimum: Decimal, anciennete: int, tranche: Decimal) -> Decimal:
    def net_de(brut: Decimal) -> Decimal:
        return brut - impot_liquidation(p, anciennete, tranche, brut / p.valeur)

    if p.valeur <= 0 or net_de(p.valeur) <= net:
        return p.valeur
    bas, haut = minimum, p.valeur
    while haut - bas > PRECISION_RETRAIT:
        milieu = (bas + haut) / 2
        bas, haut = (milieu, haut) if net_de(milieu) < net else (bas, milieu)
    return haut


def retrait_du_mode(mode: str, valeur: Decimal, restantes: list[dict]) -> Decimal:
    if mode == "capital-preserve":
        h = restantes[0]
        return max(ZERO, valeur * (UN - (UN + h["inflation"]) / (UN + h["rendementPlacements"])))
    somme = ZERO
    prix = croissance = UN
    for h in restantes:
        somme += prix / croissance
        prix *= UN + h["inflation"]
        croissance *= UN + h["rendementPlacements"]
    return valeur / somme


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
    points = []
    patrimoine = []
    for k in range(duree):
        i = debut + k
        h = hypotheses[i]
        prix = indice(hypotheses, i)
        g = UN + h["rendementPlacements"]
        cout = cout_logement(i)
        loue = location(i)
        besoin = cout - loue["loyers"] - DOUZE * r["pensionMensuelle"] * prix
        anciennete = i - ouverture
        brut = min(placements.valeur, retrait_du_mode(r["mode"], placements.valeur, hypotheses[i:]))
        impot = impot_liquidation(placements, anciennete, tranche, brut / placements.valeur) if brut > 0 else ZERO
        total, impot_total, preleve_livrets = brut, impot, ZERO
        if besoin - (brut - impot) >= DEMI_CENTIME:
            total = retrait_pour(placements, besoin, brut, anciennete, tranche)
            impot_total = impot_liquidation(placements, anciennete, tranche, total / placements.valeur) if total > 0 else ZERO
            preleve_livrets = max(ZERO, besoin - (total - impot_total))
            manque = preleve_livrets - livrets
            if manque >= DEMI_CENTIME:
                raise DeficitRetraiteNonFinance(depart + i, manque / DOUZE / prix)
            preleve_livrets = min(preleve_livrets, livrets)
        retirer(placements, total)
        placements.croitre(g)
        livrets = (livrets - preleve_livrets) * (UN + h["tauxLivret"])
        revenu = (brut - impot) / DOUZE / prix
        logement = cout / DOUZE / prix
        pension = r["pensionMensuelle"]
        loyers = loue["loyers"] / DOUZE / prix
        deficit_retraite = {"retrait": total - brut, "impots": impot_total - impot, "livrets": preleve_livrets}
        prelevement = (deficit_retraite["retrait"] - deficit_retraite["impots"] + deficit_retraite["livrets"]) / DOUZE / prix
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
            "impotsAnnee": impot_total + loue["impot"] + loue["cfe"],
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
                "prelevementDeficitRetraite": prelevement,
                "deficitRetraite": deficit_retraite,
                "resteAVivre": pension + revenu + loyers + prelevement - logement,
                "capital": {"courants": liquide, "constants": liquide / deflateur},
            }
        )
    moyenne = {
        nom: sum((p[champ] for p in points), ZERO) / duree
        for nom, champ in (("pension", "pension"), ("revenuPatrimoine", "revenuPatrimoine"), ("loyersNets", "loyersNets"), ("prelevementDeficitRetraite", "prelevementDeficitRetraite"), ("coutLogement", "coutLogement"), ("total", "resteAVivre"))
    }
    return {"annee": depart + debut, "resteAVivre": moyenne, "trajectoire": points}, patrimoine
