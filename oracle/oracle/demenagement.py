from decimal import Decimal

from oracle.achat import DOUZE, DUREE_MAX_MOIS, EchecFinancement, endettement_excessif, endettement_refuse, frais_notaire, indemnites, infaisable, taux_endettement_de
from oracle.locataire import Placements, SaisieInvalide, UN, ZERO, impot_liquidation, produit
from oracle.precaution import EpargnePrecaution
from oracle.pret import mensualite
from oracle.retraite import annees_activite, vivre_retraite

ANS_PEA_AVANT_RETRAITE = 5


def est_demenagement(entree: dict, scenario: dict) -> bool:
    depart = entree["anneeDepart"]
    evenements = scenario["evenements"]
    return any(e["type"] == "acheter" and e["annee"] != depart for e in evenements) or any(e["type"] == "demenager" and "bien" in e for e in evenements)


def annee_retraite(entree: dict) -> int | None:
    if "retraite" not in entree:
        return None
    return entree["anneeDepart"] + annees_activite(entree)


def valider_demenagement(entree: dict, scenario: dict) -> dict:
    depart = entree["anneeDepart"]
    fin = depart + len(entree["hypotheses"])
    retraite = annee_retraite(entree)
    evenements = scenario["evenements"]
    for e in evenements:
        if not depart <= e["annee"] < fin:
            raise SaisieInvalide(f"événement hors de la période : {e['annee']}")
    achats = [e for e in evenements if e["type"] == "acheter"]
    if any(e["type"] == "demenager" and "bien" in e for e in evenements):
        raise SaisieInvalide("retour vers un bien qui n'est pas loué")
    demenagements = [e for e in evenements if e["type"] == "demenager"]
    if len(achats) != 1:
        raise SaisieInvalide("un seul achat par scénario")
    achat = achats[0]
    a = achat["annee"]
    differe = a > depart
    if differe and "apport" in achat:
        raise SaisieInvalide("apport saisi pour un achat différé")
    if not differe and "apport" not in achat:
        raise SaisieInvalide("apport manquant pour un achat l'année de départ")
    if retraite is not None and a >= retraite:
        raise SaisieInvalide("achat pendant la retraite")
    biens = {b["nom"]: b for b in entree.get("biens", [])}
    if achat["bien"] not in biens:
        raise SaisieInvalide(f"bien inconnu : {achat['bien']}")
    bien = biens[achat["bien"]]
    annees_demenagement = [e["annee"] for e in demenagements]
    if len(set(annees_demenagement)) != len(annees_demenagement):
        raise SaisieInvalide("deux déménagements la même année")
    if differe and a in annees_demenagement:
        raise SaisieInvalide("déménagement l'année d'un achat différé")
    for e in demenagements:
        y = e["annee"]
        if y >= a:
            raise SaisieInvalide("propriétaire occupant qui déménage sans mettre sa résidence principale en location")
    if retraite is not None and differe and scenario["enveloppe"] == "pea" and retraite - a < ANS_PEA_AVANT_RETRAITE:
        raise SaisieInvalide("achat différé qui rouvre le PEA moins de 5 ans avant la retraite")
    menage = entree["menage"]
    if len(menage.get("revenusMensuels", [])) != menage["personnes"]:
        raise SaisieInvalide("un revenu par personne du ménage")
    if len(achat["assurances"]) != menage["personnes"]:
        raise SaisieInvalide("une assurance emprunteur par personne du ménage")
    for assurance in achat["assurances"]:
        if not ZERO <= assurance["quotite"] <= UN:
            raise SaisieInvalide("quotité hors de [0, 1]")
    if any("haussePrixImmobilier" not in h for h in entree["hypotheses"]):
        raise SaisieInvalide("hausse des prix immobiliers manquante")
    return {"achat": achat, "bien": bien, "logements": {e["annee"]: e["logement"] for e in demenagements}}


def financer(menage: dict, achat: dict, prix: Decimal, indice_achat: Decimal, disponible: Decimal, mobilisable: Decimal) -> EchecFinancement | dict:
    notaire = frais_notaire(prix, achat["fraisFormalites"] * indice_achat)
    garantie = achat["fraisGarantie"] * indice_achat
    prelevement = ZERO
    if "apport" in achat:
        apport = achat["apport"]
        if apport > prix + notaire + garantie:
            raise SaisieInvalide("apport supérieur au coût de l'achat")
        prelevement = max(ZERO, apport - disponible)
        if prelevement > mobilisable:
            return EchecFinancement("apport-superieur-a-l-epargne", {"montant": (prelevement - mobilisable) / indice_achat})
    elif disponible >= prix + notaire:
        apport, garantie = prix + notaire, ZERO
    else:
        prelevement = max(ZERO, notaire + garantie - disponible)
        if prelevement > mobilisable:
            return EchecFinancement("apport-inferieur-aux-frais", {"montant": (prelevement - mobilisable) / indice_achat})
        apport = max(disponible, notaire + garantie)
    if apport < notaire + garantie:
        return EchecFinancement("apport-inferieur-aux-frais", {"montant": (notaire + garantie - apport) / indice_achat})
    emprunt = prix + notaire + garantie - apport
    taux = achat["tauxAnnuel"]
    duree = achat["dureeMois"]
    if emprunt > 0:
        if duree > DUREE_MAX_MOIS:
            return EchecFinancement("duree-hcsf", {})
        m = mensualite(emprunt, taux, duree)
        assurance = emprunt * sum((a["taux"] * a["quotite"] for a in achat["assurances"]), ZERO) / DOUZE
        revenus = sum(menage["revenusMensuels"], ZERO) * indice_achat
        taux_endettement = taux_endettement_de(m + assurance, revenus)
        if endettement_refuse(taux_endettement):
            return endettement_excessif(taux_endettement)
    else:
        duree, m, assurance, taux_endettement = 0, ZERO, ZERO, ZERO
    return {
        "duree": duree,
        "prelevement": prelevement,
        "taux": taux,
        "faits": {
            "prix": prix,
            "fraisNotaire": notaire,
            "fraisGarantie": garantie,
            "apport": apport,
            "emprunt": emprunt,
            "mensualite": m,
            "assuranceMensuelle": assurance,
            "tauxEndettement": taux_endettement,
        },
    }


def simuler_demenagement(entree: dict, scenario: dict) -> dict:
    plan = valider_demenagement(entree, scenario)
    nom = scenario["nom"]
    depart = entree["anneeDepart"]
    menage = entree["menage"]
    hypotheses = entree["hypotheses"]
    tranche = menage["trancheMarginale"]
    personnes = menage["personnes"]
    achat, bien = plan["achat"], plan["bien"]
    annee_achat = achat["annee"]
    rang_achat = annee_achat - depart
    charges_occupant = bien["taxeFonciere"] + bien["copropriete"] + bien["entretien"] + bien["assuranceHabitation"] + bien["grosTravaux"]

    placements = Placements(scenario["enveloppe"], personnes)
    precaution = EpargnePrecaution(menage)
    disponible = menage["epargne"] - precaution.solde
    ouverture = 0
    financement = None
    origine_apport = None
    prix_paye = bien["prix"]
    if rang_achat == 0:
        financement = financer(menage, achat, prix_paye, UN, disponible, precaution.mobilisable)
        if isinstance(financement, EchecFinancement):
            return infaisable(nom, financement.code, depart, bien["nom"], **financement.ecart)
        precaution.prelever(bien["nom"], financement["prelevement"], 0)
        capital_depart = disponible + financement["prelevement"] - financement["faits"]["apport"]
    else:
        capital_depart = disponible
    placements.verser(capital_depart, depart)

    logement = entree["logement"]
    occupe = rang_achat == 0
    duree, taux, m, assurance, crd, echeances = 0, ZERO, ZERO, ZERO, ZERO, 0
    if financement:
        duree, taux = financement["duree"], financement["taux"]
        m, assurance, crd = financement["faits"]["mensualite"], financement["faits"]["assuranceMensuelle"], financement["faits"]["emprunt"]
    trajectoire = []

    def valeur_bien(i: int) -> Decimal:
        return prix_paye * produit([x["haussePrixImmobilier"] for x in hypotheses[rang_achat : i + 1]])

    for i, h in enumerate(hypotheses[: annees_activite(entree)]):
        annee = depart + i
        inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
        loyers_passes = produit([x["hausseLoyers"] for x in hypotheses[:i]])
        impot_achat = ZERO
        if i == rang_achat and i > 0:
            prix_paye = bien["prix"] * produit([x["haussePrixImmobilier"] for x in hypotheses[:i]])
            impot_achat = impot_liquidation(placements, i - ouverture, tranche)
            liquidation = placements.valeur - impot_achat
            financement = financer(menage, achat, prix_paye, inflation_passee, liquidation, precaution.mobilisable)
            if isinstance(financement, EchecFinancement):
                return infaisable(nom, financement.code, annee, bien["nom"], **financement.ecart)
            duree, taux = financement["duree"], financement["taux"]
            m, assurance, crd = financement["faits"]["mensualite"], financement["faits"]["assuranceMensuelle"], financement["faits"]["emprunt"]
            plafond = placements.annee_plafond
            placements = Placements(scenario["enveloppe"], personnes)
            placements.annee_plafond = plafond
            reste = liquidation + financement["prelevement"] - financement["faits"]["apport"]
            precaution.placer_capital(placements, reste, annee, i)
            precaution.prelever(bien["nom"], financement["prelevement"], i)
            origine_apport = {"placementsVendus": liquidation, "produitRevente": ZERO, "replace": reste}
            ouverture = i
            occupe = True
        if annee in plan["logements"]:
            logement = plan["logements"][annee]
            occupe = False
        proprietaire = i >= rang_achat

        budget = menage["budgetMensuel"] * inflation_passee
        gros_travaux = bien["grosTravaux"] * inflation_passee if proprietaire else ZERO
        if occupe:
            cout_occupation = charges_occupant * inflation_passee / DOUZE
        else:
            cout_occupation = logement["loyerMensuel"] * loyers_passes + logement["chargesMensuelles"] * inflation_passee
        facteur = (UN + h["rendementPlacements"]) ** (UN / 12)
        verse = reconstitution = ZERO
        for mois in range(1, 13):
            credit = ZERO
            if proprietaire and echeances < duree:
                credit = m + assurance
                echeances += 1
                crd = ZERO if echeances == duree else crd * (UN + taux / DOUZE) - m
            versement = budget - cout_occupation - credit
            if versement < 0:
                return infaisable(nom, "cout-logement-superieur-au-budget", annee, None, montant=-versement / inflation_passee)
            reconstitue = precaution.placer_versement(placements, versement, annee, i, mois)
            placements.croitre(facteur)
            verse += versement - reconstitue
            reconstitution += reconstitue
        precaution.capitaliser(h["tauxLivret"])

        immobilier = ZERO
        if proprietaire:
            immobilier = valeur_bien(i) * (UN - bien["fraisRevente"]) - crd - indemnites(crd, taux)
        impots_placements = impot_liquidation(placements, i - ouverture + 1, tranche)
        liquide = placements.valeur - impots_placements + precaution.solde
        net = liquide + immobilier
        deflateur = produit([x["inflation"] for x in hypotheses[: i + 1]])
        trajectoire.append(
            {
                "annee": annee,
                "versements": verse + (capital_depart if i == 0 else ZERO),
                "versementsMensuels": verse,
                "reconstitution": reconstitution,
                "grosTravaux": gros_travaux,
                "impots": impots_placements,
                "impotsAnnee": impot_achat,
                "courants": {"liquide": liquide, "immobilier": immobilier, "netLiquidable": net},
                "constants": {"liquide": liquide / deflateur, "immobilier": immobilier / deflateur, "netLiquidable": net / deflateur},
            }
        )

    retraite = None
    if "retraite" in entree:
        def cout_logement(i: int) -> Decimal:
            nonlocal crd, echeances
            credits = ZERO
            for _ in range(12):
                if echeances < duree:
                    credits += m + assurance
                    echeances += 1
                    crd = ZERO if echeances == duree else crd * (UN + taux / DOUZE) - m
            return charges_occupant * produit([x["inflation"] for x in hypotheses[:i]]) + credits

        def immobilier_retraite(i: int) -> Decimal:
            return valeur_bien(i) * (UN - bien["fraisRevente"]) - crd - indemnites(crd, taux)

        retraite, patrimoine = vivre_retraite(entree, placements, precaution.solde, cout_logement, immobilier_retraite, ouverture=ouverture, gros_travaux=lambda i: bien["grosTravaux"] * produit([x["inflation"] for x in hypotheses[:i]]))
        trajectoire.extend(patrimoine)
    return {"nom": nom, "faisable": True, "retraite": retraite, "trajectoire": trajectoire, "faits": {"anneePlafondPea": placements.annee_plafond, "biens": [{"bien": bien["nom"], "achat": financement["faits"], "epargnePrecaution": precaution.faits(bien["nom"]), "location": None, "origineApport": origine_apport, "grosTravaux": bien["grosTravaux"] * produit([x["inflation"] for x in hypotheses[:rang_achat]])}]}}
