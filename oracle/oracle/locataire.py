from dataclasses import dataclass, field
from decimal import Decimal

ZERO = Decimal(0)
UN = Decimal(1)
DEMI_CENTIME = Decimal("0.005")

PFU_IR = Decimal("0.128")
AV_IR_REDUIT = Decimal("0.075")
PS_PLACEMENTS = Decimal("0.186")
PS_ASSURANCE_VIE = Decimal("0.172")
CSG_DEDUCTIBLE = Decimal("0.068")
PLAFOND_PEA = Decimal(150000)
ANS_PEA = 5
ANS_AV = 8
ABATTEMENT_AV = {1: Decimal(4600), 2: Decimal(9200)}
SEUIL_PRIMES_AV = Decimal(150000)
PLAFOND_LIVRETS = Decimal(22950) + Decimal(12000)


class SaisieInvalide(ValueError):
    pass


@dataclass
class Poche:
    valeur: Decimal = ZERO
    versements: Decimal = ZERO

    def verser(self, montant: Decimal) -> None:
        self.valeur += montant
        self.versements += montant

    @property
    def gain(self) -> Decimal:
        return self.valeur - self.versements


@dataclass
class Placements:
    enveloppe: str
    personnes: int
    principale: Poche = field(default_factory=Poche)
    compte_titres: Poche = field(default_factory=Poche)
    annee_plafond: int | None = None

    def verser(self, montant: Decimal, annee: int) -> None:
        if self.enveloppe != "pea":
            self.principale.verser(montant)
            return
        place = max(ZERO, PLAFOND_PEA * self.personnes - self.principale.versements)
        dans_pea = min(montant, place)
        self.principale.verser(dans_pea)
        if montant > dans_pea:
            self.compte_titres.verser(montant - dans_pea)
            if self.annee_plafond is None:
                self.annee_plafond = annee

    def croitre(self, facteur: Decimal) -> None:
        self.principale.valeur *= facteur
        self.compte_titres.valeur *= facteur

    @property
    def valeur(self) -> Decimal:
        return self.principale.valeur + self.compte_titres.valeur


def impot_liquidation(p: Placements, anciennete: int, tranche: Decimal, part: Decimal = UN) -> Decimal:
    plus_values = ZERO
    ps = ZERO
    ir_pfu = ZERO
    base_bareme = ZERO
    if p.enveloppe == "compte-titres":
        plus_values += part * p.principale.gain
    elif p.enveloppe == "pea":
        plus_values += part * p.compte_titres.gain
        if anciennete >= ANS_PEA:
            ps += PS_PLACEMENTS * max(ZERO, part * p.principale.gain)
        else:
            plus_values += part * p.principale.gain
    elif p.enveloppe == "assurance-vie":
        produits = max(ZERO, part * p.principale.gain)
        ps += PS_ASSURANCE_VIE * produits
        if anciennete < ANS_AV:
            ir_pfu += PFU_IR * produits
            base_bareme += produits
        else:
            abattement = ABATTEMENT_AV[p.personnes]
            seuil = SEUIL_PRIMES_AV * p.personnes
            primes = p.principale.versements
            part_reduite = produits if primes <= seuil else produits * seuil / primes
            part_normale = produits - part_reduite
            abat_reduite = min(abattement, part_reduite)
            abat_normale = min(abattement - abat_reduite, part_normale)
            ir_pfu += AV_IR_REDUIT * (part_reduite - abat_reduite) + PFU_IR * (part_normale - abat_normale)
            base_bareme += max(ZERO, produits - abattement)
    else:
        raise SaisieInvalide(f"enveloppe inconnue : {p.enveloppe}")
    assiette = max(ZERO, plus_values)
    ps += PS_PLACEMENTS * assiette
    ir_pfu += PFU_IR * assiette
    base_bareme += assiette
    ir_bareme = tranche * (UN - CSG_DEDUCTIBLE) * base_bareme
    return ps + min(ir_pfu, ir_bareme)


def au_centime(montant: Decimal) -> Decimal:
    exact = Decimal(montant)
    micro = abs(exact).quantize(Decimal("0.000001"), rounding="ROUND_HALF_UP")
    centimes = micro.quantize(Decimal("0.01"), rounding="ROUND_HALF_UP")
    return -centimes if exact < 0 and centimes != 0 else centimes


def produit(taux: list[Decimal]) -> Decimal:
    resultat = UN
    for t in taux:
        resultat *= UN + t
    return resultat


def valider(entree: dict) -> None:
    menage = entree["menage"]
    if menage["personnes"] not in (1, 2):
        raise SaisieInvalide("le ménage compte une ou deux personnes")
    if not entree["hypotheses"]:
        raise SaisieInvalide("aucune année d'hypothèses")
    if menage["epargnePrecaution"] < 0 or menage["epargne"] < menage["epargnePrecaution"]:
        raise SaisieInvalide("épargne de précaution négative ou supérieure à l'épargne")
    if menage["epargnePrecaution"] > PLAFOND_LIVRETS * menage["personnes"]:
        raise SaisieInvalide("épargne de précaution au-delà des plafonds du Livret A et du LDDS")
    if not isinstance(menage.get("epargnePrecautionUtilisable", False), bool):
        raise SaisieInvalide("option d'utilisation de l'épargne de précaution ni vraie ni fausse")
    if any(b["grosTravaux"] < 0 for b in entree.get("biens", [])):
        raise SaisieInvalide("gros travaux négatifs")


def simuler_scenario(entree: dict, scenario: dict) -> dict:
    from oracle.retraite import annees_activite, vivre_retraite


    depart = entree["anneeDepart"]
    menage = entree["menage"]
    hypotheses = entree["hypotheses"]
    personnes = menage["personnes"]
    tranche = menage["trancheMarginale"]
    demenagements = {e["annee"]: e["logement"] for e in scenario["evenements"] if e["type"] == "demenager"}

    placements = Placements(scenario["enveloppe"], personnes)
    livrets = menage["epargnePrecaution"]
    placements.verser(menage["epargne"] - livrets, depart)
    logement = entree["logement"]
    trajectoire = []
    for i, h in enumerate(hypotheses[: annees_activite(entree)]):
        annee = depart + i
        logement = demenagements.get(annee, logement)
        inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
        loyers_passes = produit([x["hausseLoyers"] for x in hypotheses[:i]])
        budget = menage["budgetMensuel"] * inflation_passee
        cout = logement["loyerMensuel"] * loyers_passes + logement["chargesMensuelles"] * inflation_passee
        versement = budget - cout
        if versement < 0:
            return {"nom": scenario["nom"], "faisable": False, "raison": {"code": "cout-logement-superieur-au-budget", "annee": annee, "bien": None, "montant": -versement / inflation_passee}}
        facteur = (UN + h["rendementPlacements"]) ** (UN / 12)
        for _ in range(12):
            placements.verser(versement, annee)
            placements.croitre(facteur)
        livrets *= UN + h["tauxLivret"]
        impots = impot_liquidation(placements, i + 1, tranche)
        liquide = placements.valeur - impots + livrets
        deflateur = produit([x["inflation"] for x in hypotheses[: i + 1]])
        trajectoire.append(
            {
                "annee": annee,
                "versements": versement * 12 + (menage["epargne"] - menage["epargnePrecaution"] if i == 0 else ZERO),
                "versementsMensuels": versement * 12,
                "grosTravaux": ZERO,
                "impots": impots,
                "impotsAnnee": ZERO,
                "courants": {"liquide": liquide, "immobilier": ZERO, "netLiquidable": liquide},
                "constants": {"liquide": liquide / deflateur, "immobilier": ZERO, "netLiquidable": liquide / deflateur},
            }
        )
    def cout_logement(i: int) -> Decimal:
        nonlocal logement
        logement = demenagements.get(depart + i, logement)
        loyers = produit([x["hausseLoyers"] for x in hypotheses[:i]])
        return 12 * (logement["loyerMensuel"] * loyers + logement["chargesMensuelles"] * produit([x["inflation"] for x in hypotheses[:i]]))

    retraite = None
    if "retraite" in entree:
        retraite, patrimoine = vivre_retraite(entree, placements, livrets, cout_logement)
        trajectoire.extend(patrimoine)
    return {
        "nom": scenario["nom"],
        "faisable": True,
        "trajectoire": trajectoire,
        "faits": {"anneePlafondPea": placements.annee_plafond},
        "retraite": retraite,
    }


