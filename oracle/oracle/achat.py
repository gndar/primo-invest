from dataclasses import dataclass
from decimal import Decimal

from oracle.locataire import Placements, SaisieInvalide, UN, ZERO, impot_liquidation, produit
from oracle.precaution import EpargnePrecaution
from oracle.pret import mensualite
from oracle.retraite import annees_activite, vivre_retraite

DOUZE = Decimal(12)

TAXE_DEPARTEMENTALE = Decimal("0.045")
TAXE_COMMUNALE = Decimal("0.012")
FRAIS_ASSIETTE = Decimal("0.0237")
TRANCHES_EMOLUMENT = [
    (Decimal(6500), Decimal("0.0387")),
    (Decimal(17000), Decimal("0.01596")),
    (Decimal(60000), Decimal("0.01064")),
    (None, Decimal("0.00799")),
]
TVA = Decimal("0.20")
CSI_TAUX = Decimal("0.001")
CSI_MINIMUM = Decimal(15)
TAUX_EFFORT_MAX = Decimal("0.35")
DUREE_MAX_MOIS = 300
IRA_PLAFOND_CAPITAL = Decimal("0.03")
AUCUN_REVENU = "aucun-revenu"


def droits_mutation(prix: Decimal) -> Decimal:
    return prix * TAXE_DEPARTEMENTALE + prix * TAXE_COMMUNALE + prix * TAXE_DEPARTEMENTALE * FRAIS_ASSIETTE


def emolument_vente(prix: Decimal) -> Decimal:
    total = ZERO
    bas = ZERO
    for haut, taux in TRANCHES_EMOLUMENT:
        if prix <= bas:
            break
        tranche = prix - bas if haut is None else min(prix, haut) - bas
        total += tranche * taux
        if haut is None:
            break
        bas = haut
    return total


def frais_notaire(prix: Decimal, formalites: Decimal) -> Decimal:
    csi = max(CSI_MINIMUM, prix * CSI_TAUX)
    return droits_mutation(prix) + emolument_vente(prix) * (UN + TVA) + csi + formalites


def indemnites(crd: Decimal, taux: Decimal) -> Decimal:
    return min(crd * taux / 2, IRA_PLAFOND_CAPITAL * crd)


@dataclass(frozen=True)
class EchecFinancement:
    code: str
    ecart: dict


def infaisable(nom: str, code: str, annee: int, bien: str | None, **ecart) -> dict:
    return {"nom": nom, "faisable": False, "raison": {"code": code, "annee": annee, "bien": bien, **ecart}}


def endettement_excessif(taux_endettement: Decimal | str) -> EchecFinancement:
    return EchecFinancement("taux-endettement-hcsf", {"tauxEndettement": taux_endettement, "tauxMax": TAUX_EFFORT_MAX})


def taux_endettement_de(charges: Decimal, revenus: Decimal) -> Decimal | str:
    return charges / revenus if revenus > 0 else AUCUN_REVENU


def endettement_refuse(taux_endettement: Decimal | str) -> bool:
    return taux_endettement == AUCUN_REVENU or taux_endettement > TAUX_EFFORT_MAX


def valider_garantie(achat: dict, differe: bool) -> None:
    attendu, refuse = ("regleGarantie", "fraisGarantie") if differe else ("fraisGarantie", "regleGarantie")
    if attendu not in achat or refuse in achat:
        raise SaisieInvalide("un achat différé porte la règle de garantie, un achat l'année de départ les frais de garantie")
    if differe and (achat["regleGarantie"]["partFixe"] < 0 or not ZERO <= achat["regleGarantie"]["taux"] < UN):
        raise SaisieInvalide("règle de garantie hors bornes")


@dataclass(frozen=True)
class Apport:
    montant: Decimal
    garantie: Decimal
    prelevement: Decimal


def apport_immediat(achat: dict, prix: Decimal, notaire: Decimal, disponible: Decimal, mobilisable: Decimal) -> Apport | EchecFinancement:
    montant, garantie = achat["apport"], achat["fraisGarantie"]
    frais = notaire + garantie
    if montant > prix + frais:
        raise SaisieInvalide("apport supérieur au coût de l'achat")
    prelevement = max(ZERO, montant - disponible)
    if prelevement > mobilisable:
        return EchecFinancement("apport-superieur-a-l-epargne", {"montant": prelevement - mobilisable})
    if montant < frais:
        return EchecFinancement("apport-inferieur-aux-frais", {"montant": frais - montant})
    return Apport(montant, garantie, prelevement)


def apport_differe(regle: dict, prix: Decimal, notaire: Decimal, indice: Decimal, disponible: Decimal, mobilisable: Decimal) -> Apport | EchecFinancement:
    if disponible >= prix + notaire:
        return Apport(prix + notaire, ZERO, ZERO)
    part_fixe = regle["partFixe"] * indice
    apport_minimal = notaire + part_fixe + regle["taux"] * prix
    prelevement = max(ZERO, apport_minimal - disponible)
    if prelevement > mobilisable:
        return EchecFinancement("apport-inferieur-aux-frais", {"montant": (prelevement - mobilisable) / indice})
    montant = max(disponible, apport_minimal)
    garantie = (part_fixe + regle["taux"] * (prix + notaire - montant)) / (UN - regle["taux"])
    return Apport(montant, garantie, prelevement)


def apporter(achat: dict, prix: Decimal, notaire: Decimal, indice: Decimal, disponible: Decimal, mobilisable: Decimal) -> Apport | EchecFinancement:
    if "regleGarantie" in achat:
        return apport_differe(achat["regleGarantie"], prix, notaire, indice, disponible, mobilisable)
    return apport_immediat(achat, prix, notaire, disponible, mobilisable)


def valider_achat(entree: dict, scenario: dict) -> tuple[dict, dict]:
    achats = [e for e in scenario["evenements"] if e["type"] == "acheter"]
    if len(achats) != 1:
        raise SaisieInvalide("un seul achat par scénario")
    if any(e["type"] == "demenager" for e in scenario["evenements"]):
        raise SaisieInvalide("déménagement après un achat non pris en charge")
    achat = achats[0]
    if achat["annee"] != entree["anneeDepart"]:
        raise SaisieInvalide("achat après l'année de départ non pris en charge")
    valider_garantie(achat, differe=False)
    biens = {b["nom"]: b for b in entree.get("biens", [])}
    if achat["bien"] not in biens:
        raise SaisieInvalide(f"bien inconnu : {achat['bien']}")
    menage = entree["menage"]
    if len(menage.get("revenusMensuels", [])) != menage["personnes"]:
        raise SaisieInvalide("un revenu par personne du ménage")
    if len(achat["assurances"]) != menage["personnes"]:
        raise SaisieInvalide("une assurance emprunteur par personne du ménage")
    for a in achat["assurances"]:
        if not ZERO <= a["quotite"] <= UN:
            raise SaisieInvalide("quotité hors de [0, 1]")
    if any("haussePrixImmobilier" not in h for h in entree["hypotheses"]):
        raise SaisieInvalide("hausse des prix immobiliers manquante")
    return achat, biens[achat["bien"]]


def simuler_achat(entree: dict, scenario: dict) -> dict:
    achat, bien = valider_achat(entree, scenario)
    nom = scenario["nom"]
    depart = entree["anneeDepart"]
    menage = entree["menage"]
    hypotheses = entree["hypotheses"]
    prix = bien["prix"]
    notaire = frais_notaire(prix, achat["fraisFormalites"])
    disponible = menage["epargne"] - menage["epargnePrecaution"]
    precaution = EpargnePrecaution(menage)
    apport = apport_immediat(achat, prix, notaire, disponible, precaution.mobilisable)
    if isinstance(apport, EchecFinancement):
        return infaisable(nom, apport.code, depart, bien["nom"], **apport.ecart)
    emprunt = prix + notaire + apport.garantie - apport.montant
    taux = achat["tauxAnnuel"]
    duree = achat["dureeMois"]
    if emprunt > 0:
        if duree > DUREE_MAX_MOIS:
            return infaisable(nom, "duree-hcsf", depart, bien["nom"])
        m = mensualite(emprunt, taux, duree)
        assurance = emprunt * sum((a["taux"] * a["quotite"] for a in achat["assurances"]), ZERO) / DOUZE
        revenus = sum(menage["revenusMensuels"], ZERO)
        taux_endettement = taux_endettement_de(m + assurance, revenus)
        if endettement_refuse(taux_endettement):
            echec = endettement_excessif(taux_endettement)
            return infaisable(nom, echec.code, depart, bien["nom"], **echec.ecart)
    else:
        duree, m, assurance, taux_endettement = 0, ZERO, ZERO, ZERO

    charges_annuelles = bien["taxeFonciere"] + bien["copropriete"] + bien["entretien"] + bien["assuranceHabitation"]
    placements = Placements(scenario["enveloppe"], menage["personnes"])
    precaution.prelever(bien["nom"], apport.prelevement, 0)
    capital_depart = disponible + apport.prelevement - apport.montant
    placements.verser(capital_depart, depart)
    crd = emprunt
    echeances = 0
    trajectoire = []
    for i, h in enumerate(hypotheses[: annees_activite(entree)]):
        annee = depart + i
        inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
        budget = menage["budgetMensuel"] * inflation_passee
        gros_travaux = bien["grosTravaux"] * inflation_passee
        charges = (charges_annuelles + bien["grosTravaux"]) * inflation_passee / DOUZE
        facteur = (UN + h["rendementPlacements"]) ** (UN / 12)
        verse = reconstitution = ZERO
        for mois in range(1, 13):
            credit = ZERO
            if echeances < duree:
                credit = m + assurance
                echeances += 1
                crd = ZERO if echeances == duree else crd * (UN + taux / DOUZE) - m
            versement = budget - credit - charges
            if versement < 0:
                return infaisable(nom, "cout-logement-superieur-au-budget", annee, None, montant=-versement / inflation_passee)
            reconstitue = precaution.placer_versement(placements, versement, annee, i, mois)
            placements.croitre(facteur)
            verse += versement - reconstitue
            reconstitution += reconstitue
        precaution.capitaliser(h["tauxLivret"])
        impots = impot_liquidation(placements, i + 1, menage["trancheMarginale"])
        liquide = placements.valeur - impots + precaution.solde
        valeur = prix * produit([x["haussePrixImmobilier"] for x in hypotheses[: i + 1]])
        immobilier = valeur * (UN - bien["fraisRevente"]) - crd - indemnites(crd, taux)
        net = liquide + immobilier
        deflateur = produit([x["inflation"] for x in hypotheses[: i + 1]])
        trajectoire.append(
            {
                "annee": annee,
                "versements": verse + (capital_depart if i == 0 else ZERO),
                "versementsMensuels": verse,
                "reconstitution": reconstitution,
                "grosTravaux": gros_travaux,
                "impots": impots,
                "impotsAnnee": ZERO,
                "courants": {"liquide": liquide, "immobilier": immobilier, "netLiquidable": net},
                "constants": {"liquide": liquide / deflateur, "immobilier": immobilier / deflateur, "netLiquidable": net / deflateur},
            }
        )
    def cout_logement(i: int) -> Decimal:
        nonlocal crd, echeances
        credits = ZERO
        for _ in range(12):
            if echeances < duree:
                credits += m + assurance
                echeances += 1
                crd = ZERO if echeances == duree else crd * (UN + taux / DOUZE) - m
        return (charges_annuelles + bien["grosTravaux"]) * produit([x["inflation"] for x in hypotheses[:i]]) + credits

    def immobilier_retraite(i: int) -> Decimal:
        valeur = prix * produit([x["haussePrixImmobilier"] for x in hypotheses[: i + 1]])
        return valeur * (UN - bien["fraisRevente"]) - crd - indemnites(crd, taux)

    retraite = None
    if "retraite" in entree:
        retraite, patrimoine = vivre_retraite(entree, placements, precaution.solde, cout_logement, immobilier_retraite, gros_travaux=lambda i: bien["grosTravaux"] * produit([x["inflation"] for x in hypotheses[:i]]))
        trajectoire.extend(patrimoine)
    return {
        "nom": nom,
        "faisable": True,
        "retraite": retraite,
        "trajectoire": trajectoire,
        "faits": {
            "anneePlafondPea": placements.annee_plafond,
            "biens": [
                {
                    "bien": bien["nom"],
                    "achat": {
                        "prix": prix,
                        "fraisNotaire": notaire,
                        "fraisGarantie": apport.garantie,
                        "apport": apport.montant,
                        "emprunt": emprunt,
                        "mensualite": m,
                        "assuranceMensuelle": assurance,
                        "tauxEndettement": taux_endettement,
                    },
                    "epargnePrecaution": precaution.faits(bien["nom"]),
                    "location": None,
                    "grosTravaux": bien["grosTravaux"],
                }
            ],
        },
    }
