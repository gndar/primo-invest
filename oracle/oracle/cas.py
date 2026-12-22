import json
from decimal import Decimal

from oracle.achat import AUCUN_REVENU
from oracle.hypotheses import serie
from oracle.locataire import au_centime
from oracle.pret import mensualite
from oracle.simulation import simuler

FORMAT = 2


def euros(montant: Decimal) -> str:
    return str(au_centime(montant))


def cas_mensualite(nom: str, capital: str, taux_annuel: str, duree_mois: int) -> dict:
    return {
        "format": FORMAT,
        "nom": nom,
        "fonction": "mensualite",
        "entree": {"capital": json.loads(capital), "tauxAnnuel": json.loads(taux_annuel), "dureeMois": duree_mois},
        "attendu": {"mensualite": euros(mensualite(Decimal(capital), Decimal(taux_annuel), duree_mois))},
    }


def a_plat(resultats: list[dict]) -> dict[str, str]:
    attendu: dict[str, str] = {}
    for r in resultats:
        nom = r["nom"]
        if not r["faisable"]:
            attendu[f"{nom}.raison.code"] = r["raison"]["code"]
            attendu[f"{nom}.raison.annee"] = str(r["raison"]["annee"])
            attendu[f"{nom}.raison.bien"] = r["raison"]["bien"] or "aucun"
            if "montant" in r["raison"]:
                attendu[f"{nom}.raison.montant"] = euros(r["raison"]["montant"])
            if "tauxMax" in r["raison"]:
                taux = r["raison"]["tauxEndettement"]
                attendu[f"{nom}.raison.tauxEndettementPourcent"] = "aucun" if taux == AUCUN_REVENU else euros(taux * 100)
                attendu[f"{nom}.raison.tauxMaxPourcent"] = euros(r["raison"]["tauxMax"] * 100)
            continue
        plafond = r["faits"]["anneePlafondPea"]
        attendu[f"{nom}.faits.anneePlafondPea"] = "aucune" if plafond is None else str(plafond)
        placements = r["faits"]["placements"]
        attendu[f"{nom}.faits.placements.versementMensuelMoyen"] = euros(placements["versementMensuelMoyen"])
        attendu[f"{nom}.faits.placements.rendementAnnuelMoyenPourcent"] = euros(placements["rendementAnnuelMoyen"] * 100)
        for detenu in r["faits"].get("biens", []):
            prefixe = f"{nom}.faits.biens.{detenu['bien']}"
            for champ, valeur in detenu["achat"].items():
                if champ == "tauxEndettement":
                    attendu[f"{prefixe}.achat.tauxEndettementPourcent"] = euros(valeur * 100)
                else:
                    attendu[f"{prefixe}.achat.{champ}"] = euros(Decimal(valeur))
            attendu[f"{prefixe}.grosTravaux"] = euros(detenu["grosTravaux"])
            if "epargnePrecaution" in detenu:
                mois = detenu["epargnePrecaution"]["moisReconstitution"]
                attendu[f"{prefixe}.epargnePrecaution.montantPreleve"] = euros(detenu["epargnePrecaution"]["montantPreleve"])
                attendu[f"{prefixe}.epargnePrecaution.moisReconstitution"] = "aucun" if mois is None else str(mois)
            for groupe in ("revente", "origineApport"):
                for champ, valeur in (detenu.get(groupe) or {}).items():
                    attendu[f"{prefixe}.{groupe}.{champ}"] = str(valeur) if champ == "annee" else euros(valeur)
            if detenu.get("location"):
                attendu[f"{prefixe}.location.regime"] = detenu["location"]["regime"]
                attendu[f"{prefixe}.location.loyersAnnuels"] = euros(detenu["location"]["loyersAnnuels"])
                attendu[f"{prefixe}.location.chargesAnnuelles"] = euros(detenu["location"]["chargesAnnuelles"])
        retraite = r.get("retraite")
        if retraite:
            deficit_a_la_retraite = any(point["prelevementDeficitRetraite"] for point in retraite["trajectoire"])
            attendu[f"{nom}.retraite.annee"] = str(retraite["annee"])
            for champ, valeur in retraite["resteAVivre"].items():
                if champ == "prelevementDeficitRetraite" and not deficit_a_la_retraite:
                    continue
                attendu[f"{nom}.retraite.resteAVivre.{champ}"] = euros(valeur)
            for point in retraite["trajectoire"]:
                prefixe = f"{nom}.retraite.{point['annee']}"
                for champ in ("retrait", "impots", "pension", "revenuPatrimoine", "loyersNets", "coutLogement", "resteAVivre"):
                    attendu[f"{prefixe}.{champ}"] = euros(Decimal(point[champ]))
                if deficit_a_la_retraite:
                    attendu[f"{prefixe}.prelevementDeficitRetraite"] = euros(point["prelevementDeficitRetraite"])
                    for champ, valeur in point["deficitRetraite"].items():
                        attendu[f"{prefixe}.deficitRetraite.{champ}"] = euros(valeur)
                for monnaie in ("courants", "constants"):
                    attendu[f"{prefixe}.capital.{monnaie}"] = euros(point["capital"][monnaie])
        for point in r["trajectoire"]:
            prefixe = f"{nom}.{point['annee']}"
            attendu[f"{prefixe}.versements"] = euros(point["versements"])
            if "reconstitution" in point:
                attendu[f"{prefixe}.reconstitution"] = euros(point["reconstitution"])
            attendu[f"{prefixe}.grosTravaux"] = euros(point["grosTravaux"])
            attendu[f"{prefixe}.impots"] = euros(point["impots"])
            for monnaie in ("courants", "constants"):
                attendu[f"{prefixe}.impotsPayes.{monnaie}"] = euros(point["impotsPayes"][monnaie])
            for monnaie in ("courants", "constants"):
                for champ in ("liquide", "immobilier", "netLiquidable"):
                    attendu[f"{prefixe}.{monnaie}.{champ}"] = euros(point[monnaie][champ])
            location = point.get("location", {})
            if location:
                attendu[f"{prefixe}.location.impotRevente"] = euros(location["impotRevente"])
            for categorie in ("nue", "meublee"):
                for champ, valeur in location.get(categorie, {}).items():
                    attendu[f"{prefixe}.location.{categorie}.{champ}"] = (valeur or "aucun") if champ == "regime" else euros(valeur)
    return attendu


def cas_simulation(nom: str, entree: dict) -> dict:
    texte = json.dumps(entree)
    return {
        "format": FORMAT,
        "nom": nom,
        "fonction": "simuler",
        "entree": json.loads(texte),
        "attendu": a_plat(simuler(json.loads(texte, parse_float=Decimal))),
    }


def cas_marche(nom: str, marche: dict, remplacements: dict | None = None) -> dict:
    entree = {"anneeDepart": 2027, "menage": menage(), "logement": LOGEMENT, "marche": marche, "scenarios": trois_enveloppes(), **(remplacements or {})}
    texte = json.dumps(entree)
    calcul = json.loads(texte, parse_float=Decimal)
    calcul["hypotheses"] = serie(marche["profil"], calcul["anneeDepart"], marche["annees"], marche["evenementsMarche"])
    return {"format": FORMAT, "nom": nom, "fonction": "simulerMarche", "entree": json.loads(texte), "attendu": a_plat(simuler(calcul))}


def hypotheses(annees: int, rendement: float = 0.05, inflation: float = 0.02, loyers: float = 0.015, livret: float = 0.017, krach: dict[int, float] | None = None) -> list[dict]:
    return [
        {"rendementPlacements": (krach or {}).get(i, rendement), "inflation": inflation, "hausseLoyers": loyers, "tauxLivret": livret}
        for i in range(annees)
    ]


def menage(personnes: int = 1, tranche: float = 0.3, budget: int = 1800, epargne: int = 40000, precaution: int = 10000) -> dict:
    return {"personnes": personnes, "trancheMarginale": tranche, "budgetMensuel": budget, "epargne": epargne, "epargnePrecaution": precaution}


def trois_enveloppes(evenements: list | None = None) -> list[dict]:
    return [
        {"nom": nom, "enveloppe": enveloppe, "evenements": evenements or []}
        for nom, enveloppe in (("Rester locataire en PEA", "pea"), ("Rester locataire en assurance vie", "assurance-vie"), ("Rester locataire en compte-titres", "compte-titres"))
    ]


def hypotheses_achat(annees: int, immobilier: float = 0.02, baisse: dict[int, float] | None = None, **autres) -> list[dict]:
    return [{**h, "haussePrixImmobilier": (baisse or {}).get(i, immobilier)} for i, h in enumerate(hypotheses(annees, **autres))]


T3 = {"nom": "Appartement T3", "prix": 230000, "taxeFonciere": 1100, "copropriete": 1200, "entretien": 900, "assuranceHabitation": 250, "fraisRevente": 0.05, "grosTravaux": 0}
CHER = {**T3, "nom": "Appartement cher", "prix": 400000}
CHARGES_LOURDES = {"nom": "Appartement aux charges lourdes", "prix": 260000, "taxeFonciere": 2500, "copropriete": 4800, "entretien": 2000, "assuranceHabitation": 400, "fraisRevente": 0.05, "grosTravaux": 0}
MAISON = {"nom": "Maison", "prix": 380000, "taxeFonciere": 1900, "copropriete": 0, "entretien": 2500, "assuranceHabitation": 450, "fraisRevente": 0.06, "grosTravaux": 0}


def acheter(bien: dict, apport: int, duree: int = 300, taux: float = 0.034, assurances: list[dict] | None = None, garantie: int = 2300, formalites: int = 1200) -> dict:
    return {
        "type": "acheter",
        "annee": 2027,
        "bien": bien["nom"],
        "apport": apport,
        "fraisGarantie": garantie,
        "fraisFormalites": formalites,
        "tauxAnnuel": taux,
        "dureeMois": duree,
        "assurances": assurances or [{"taux": 0.003, "quotite": 1}],
    }


def menage_acheteur() -> dict:
    return {**menage(budget=1900, epargne=60000), "revenusMensuels": [4000]}


STUDIO = {"nom": "Studio", "prix": 150000, "taxeFonciere": 750, "copropriete": 1100, "entretien": 500, "assuranceHabitation": 0, "fraisRevente": 0.05, "grosTravaux": 0}
VETUSTE = {"nom": "Appartement à rénover", "prix": 170000, "taxeFonciere": 1400, "copropriete": 3000, "entretien": 9000, "assuranceHabitation": 0, "fraisRevente": 0.06, "grosTravaux": 0}
TRAVAUX_LOURDS = {**VETUSTE, "nom": "Immeuble aux gros travaux", "entretien": 21000}
PETIT = {"nom": "Petit appartement", "prix": 90000, "taxeFonciere": 400, "copropriete": 300, "entretien": 200, "assuranceHabitation": 0, "fraisRevente": 0.05, "grosTravaux": 0}
T2 = {"nom": "T2", "prix": 320000, "taxeFonciere": 1500, "copropriete": 2000, "entretien": 1200, "assuranceHabitation": 0, "fraisRevente": 0.05, "grosTravaux": 0}


def louer(bien: dict, loyer: int, recuperables: int = 600, vacance: float = 0.04, gestion: float = 0.07, pno: int = 150, bail: int = 3, relocation: int = 600, regime: str | None = None, annee: int = 2027) -> dict:
    evenement = {
        "type": "mettre-en-location",
        "annee": annee,
        "bien": bien["nom"],
        "loyerMensuel": loyer,
        "chargesRecuperables": recuperables,
        "vacance": vacance,
        "gestion": gestion,
        "assuranceProprietaire": pno,
        "rotation": {"annees": bail, "frais": relocation},
    }
    return {**evenement, "regime": regime} if regime else evenement


def locatif(nom: str, bien: dict, apport: int, loyer: int, enveloppe: str = "pea", achat: dict | None = None, annee: int = 2027, demenager: list | None = None, **location) -> dict:
    evenements = [{**acheter(bien, apport), "annee": annee, **(achat or {})}, louer(bien, loyer, annee=annee, **location)]
    return {"nom": nom, "enveloppe": enveloppe, "evenements": evenements + (demenager or [])}


def meublee(mobilier: int = 5000, duree: int = 7, terrain: float = 0.15, tourisme: bool = False, cfe: int = 0) -> dict:
    return {"mobilier": mobilier, "dureeMobilier": duree, "partTerrain": terrain, "tourisme": tourisme, "cfe": cfe}


def meuble(nom: str, biens: list[tuple], enveloppe: str = "pea", regime: str | None = None, demenager: list | None = None) -> dict:
    evenements = []
    for bien, apport, loyer, achat, location, ameublement in biens:
        evenements.append({**acheter(bien, apport), **(achat or {})})
        evenements.append({**louer(bien, loyer, regime=regime, **(location or {})), "meublee": ameublement})
    return {"nom": nom, "enveloppe": enveloppe, "evenements": evenements + (demenager or [])}


ASSURANCES_COUPLE = {"assurances": [{"taux": 0.0025, "quotite": 0.5}, {"taux": 0.003, "quotite": 0.5}]}
PRET_20_ANS = {"dureeMois": 240, "tauxAnnuel": 0.033, **ASSURANCES_COUPLE}
T2_MEUBLE = {"nom": "T2 meublé", "prix": 240000, "taxeFonciere": 1300, "copropriete": 1800, "entretien": 900, "assuranceHabitation": 0, "fraisRevente": 0.05, "grosTravaux": 0}
T3_MEUBLE = {"nom": "T3 meublé", "prix": 260000, "taxeFonciere": 1500, "copropriete": 2200, "entretien": 1100, "assuranceHabitation": 0, "fraisRevente": 0.05, "grosTravaux": 0}
GITE = {"nom": "Meublé de tourisme", "prix": 180000, "taxeFonciere": 1000, "copropriete": 900, "entretien": 1500, "assuranceHabitation": 0, "fraisRevente": 0.06, "grosTravaux": 0}
MENAGE_TROIS_BIENS = {**menage(personnes=2, tranche=0.41, budget=5200, epargne=190000, precaution=30000), "revenusMensuels": [7800, 7200]}


PRET_COUPLE = {"assurances": [{"taux": 0.0025, "quotite": 0.5}, {"taux": 0.003, "quotite": 0.5}], "dureeMois": 240, "tauxAnnuel": 0.031}

LOGEMENT = {"loyerMensuel": 950, "chargesMensuelles": 80}


def retraite(age: int, age_depart: int, duree: int, mode: str, pension: int) -> dict:
    return {"age": age, "ageDepart": age_depart, "duree": duree, "mode": mode, "pensionMensuelle": pension}


def acheter_plus_tard(bien: dict, annee: int, duree: int = 300, taux: float = 0.036, assurances: list[dict] | None = None, garantie: int = 2300, formalites: int = 1200, taux_garantie: float = 0) -> dict:
    evenement = acheter(bien, 0, duree=duree, taux=taux, assurances=assurances, formalites=formalites)
    del evenement["apport"], evenement["fraisGarantie"]
    return {**evenement, "annee": annee, "regleGarantie": {"partFixe": garantie, "taux": taux_garantie}}


def demenager(annee: int, loyer: int, charges: int) -> dict:
    return {"type": "demenager", "annee": annee, "logement": {"loyerMensuel": loyer, "chargesMensuelles": charges}}


def revenir(annee: int, bien: dict) -> dict:
    return {"type": "demenager", "annee": annee, "bien": bien["nom"]}


ANCIEN = {"nom": "Appartement ancien", "prix": 210000, "taxeFonciere": 1400, "copropriete": 3000, "entretien": 10000, "assuranceHabitation": 300, "fraisRevente": 0.06, "grosTravaux": 0}
T4 = {"nom": "Appartement T4", "prix": 320000, "taxeFonciere": 1500, "copropriete": 1800, "entretien": 1200, "assuranceHabitation": 300, "fraisRevente": 0.05, "grosTravaux": 0}


T3_A_REVENDRE = {**T3, "nom": "Appartement à revendre", "fraisRevente": 0.06, "grosTravaux": 800}


def revendre(annee: int, bien: dict) -> dict:
    return {"type": "revendre", "annee": annee, "bien": bien["nom"]}


def studio_plus_tard(annee: int, loyer: int = 650, regime: str | None = None) -> list[dict]:
    return [
        acheter_plus_tard(STUDIO, annee, duree=240, taux=0.035, assurances=ASSURANCES_COUPLE["assurances"], garantie=1800, formalites=1000),
        louer(STUDIO, loyer, recuperables=500, regime=regime, annee=annee),
    ]


MENAGE_CHAINE = {**menage(personnes=2, budget=3600, epargne=80000, precaution=20000), "revenusMensuels": [3800, 3200]}


def louer_meuble(bien: dict, loyer: int, ameublement: dict, **location) -> dict:
    return {**louer(bien, loyer, **location), "meublee": ameublement}


def investir_avant_d_habiter(nom: str, studio: str | None, residence: str | None) -> dict:
    return {
        "nom": nom,
        "enveloppe": "pea",
        "evenements": [
            {**acheter(STUDIO, 20000, duree=240, taux=0.033, garantie=1800, formalites=1000), **ASSURANCES_COUPLE},
            louer_meuble(STUDIO, 750, meublee(5000, 7, 0.1), recuperables=500, regime=studio),
            acheter_plus_tard(CHARGES_LOURDES, 2030, garantie=3000, formalites=1300, assurances=ASSURANCES_COUPLE["assurances"]),
            demenager(2033, 1500, 130),
            louer(CHARGES_LOURDES, 1100, recuperables=2000, regime=residence, annee=2033),
            revenir(2039, CHARGES_LOURDES),
        ],
    }


def t2_lmp(nom: str, regime: str | None, apport: int, achat: dict | None = None, loyer: int | None = None) -> dict:
    return {
        "nom": nom,
        "enveloppe": "assurance-vie",
        "evenements": [
            {**acheter(T2_MEUBLE, apport), **(achat or {})},
            louer_meuble(T2_MEUBLE, loyer or (1950 if achat else 1900), meublee(5000, 7, 0.15), vacance=0.0, gestion=0.0, regime=regime),
        ],
    }


T3_TRAVAUX = {**T3, "nom": "T3 de 65 m²", "grosTravaux": 1625}
STUDIO_TRAVAUX = {**STUDIO, "nom": "Studio de 30 m²", "grosTravaux": 750}
STUDIO_SANS_TRAVAUX = {**STUDIO, "nom": "Studio sans gros travaux"}
ANCIEN_TRAVAUX = {"nom": "T2 ancien à ravaler", "prix": 165000, "taxeFonciere": 1000, "copropriete": 1600, "entretien": 400, "assuranceHabitation": 0, "fraisRevente": 0.06, "grosTravaux": 2700}
T2_MEUBLE_TRAVAUX = {**T2_MEUBLE, "nom": "T2 meublé de 45 m²", "grosTravaux": 1125}


T3_AILLEURS = {"nom": "T3 dans une autre ville", "prix": 210000, "taxeFonciere": 1300, "copropriete": 1000, "entretien": 800, "assuranceHabitation": 240, "fraisRevente": 0.05, "grosTravaux": 1500}
T4_TRAVAUX = {**T4, "nom": "T4 de 85 m²", "grosTravaux": 2125}


def acheter_residence_suivante(bien: dict, annee: int, assurances: list[dict] | None = None, duree: int = 240) -> dict:
    return acheter_plus_tard(bien, annee, duree=duree, garantie=3000, formalites=1300, assurances=assurances)


def garder_et_racheter(nom: str, bien: dict, suivant: dict, annee: int, apport: int, loyer: int, enveloppe: str = "pea", assurances: list[dict] | None = None, premier_pret: dict | None = None, **location) -> dict:
    return {
        "nom": nom,
        "enveloppe": enveloppe,
        "evenements": [
            {**acheter(bien, apport, assurances=assurances), **(premier_pret or {})},
            louer(bien, loyer, annee=annee, **location),
            acheter_residence_suivante(suivant, annee, assurances),
        ],
    }


def revendre_et_racheter(nom: str, bien: dict, suivant: dict, annee: int, apport: int, enveloppe: str = "pea", assurances: list[dict] | None = None) -> dict:
    return {
        "nom": nom,
        "enveloppe": enveloppe,
        "evenements": [acheter(bien, apport, assurances=assurances), revendre(annee, bien), acheter_residence_suivante(suivant, annee, assurances)],
    }


def menage_precaution(epargne: int = 50000, precaution: int = 15000, budget: int = 2000, revenu: int = 4500, utilisable: bool = True) -> dict:
    return {**menage(budget=budget, epargne=epargne, precaution=precaution), "epargnePrecautionUtilisable": utilisable, "revenusMensuels": [revenu]}


def scenario_achat(nom: str, *evenements: dict, enveloppe: str = "pea") -> dict:
    return {"nom": nom, "enveloppe": enveloppe, "evenements": list(evenements)}


GRANDE_MAISON = {**MAISON, "nom": "Grande maison", "prix": 700000}
GARANTIE_PROPOSEE = {"garantie": 650, "taux_garantie": 0.01}


def tous() -> dict[str, dict]:
    return {
        "locataire/seul-trois-enveloppes-12-ans.json": cas_simulation(
            "Personne seule, trois enveloppes sur 12 ans",
            {"anneeDepart": 2027, "menage": menage(), "logement": LOGEMENT, "hypotheses": hypotheses(12), "scenarios": trois_enveloppes()},
        ),
        "locataire/couple-plafonds-depasses.json": cas_simulation(
            "Couple, plafond du PEA et seuil de 150000€ de l'assurance vie dépassés",
            {
                "anneeDepart": 2027,
                "menage": menage(personnes=2, tranche=0.41, budget=5200, epargne=260000, precaution=60000),
                "logement": {"loyerMensuel": 1700, "chargesMensuelles": 150},
                "hypotheses": hypotheses(10, rendement=0.06),
                "scenarios": trois_enveloppes(),
            },
        ),
        "locataire/tranche-basse-bareme.json": cas_simulation(
            "Tranche marginale à 11% : l'option pour le barème l'emporte",
            {"anneeDepart": 2027, "menage": menage(tranche=0.11), "logement": LOGEMENT, "hypotheses": hypotheses(9), "scenarios": trois_enveloppes()},
        ),
        "locataire/krach.json": cas_simulation(
            "Krach de 35% la deuxième année",
            {"anneeDepart": 2028, "menage": menage(), "logement": LOGEMENT, "hypotheses": hypotheses(6, krach={1: -0.35}), "scenarios": trois_enveloppes()},
        ),
        "locataire/inflation-nulle.json": cas_simulation(
            "Inflation nulle : euros constants égaux aux euros courants",
            {"anneeDepart": 2027, "menage": menage(), "logement": LOGEMENT, "hypotheses": hypotheses(4, inflation=0.0, loyers=0.0), "scenarios": trois_enveloppes()},
        ),
        "locataire/demenagement.json": cas_simulation(
            "Déménagement dans un logement plus grand la quatrième année",
            {
                "anneeDepart": 2027,
                "menage": menage(budget=2200),
                "logement": LOGEMENT,
                "hypotheses": hypotheses(6),
                "scenarios": trois_enveloppes([{"type": "demenager", "annee": 2030, "logement": {"loyerMensuel": 1350, "chargesMensuelles": 110}}]),
            },
        ),
        "locataire/infaisable.json": cas_simulation(
            "Loyers plus rapides que le budget : infaisable",
            {
                "anneeDepart": 2027,
                "menage": menage(budget=1100),
                "logement": {"loyerMensuel": 1000, "chargesMensuelles": 60},
                "hypotheses": hypotheses(8, inflation=0.01, loyers=0.04),
                "scenarios": trois_enveloppes()[:1],
            },
        ),
        "marche/pessimiste.json": cas_marche("Profil Pessimiste sur 12 ans", {"profil": "pessimiste", "annees": 12, "evenementsMarche": []}),
        "marche/prudent.json": cas_marche("Profil Prudent sur 12 ans", {"profil": "prudent", "annees": 12, "evenementsMarche": []}),
        "marche/favorable.json": cas_marche("Profil Favorable sur 12 ans", {"profil": "favorable", "annees": 12, "evenementsMarche": []}),
        "marche/krach.json": cas_marche(
            "Profil Prudent, krach en 2030",
            {"profil": "prudent", "annees": 12, "evenementsMarche": [{"type": "krach", "annee": 2030}]},
        ),
        "marche/krach-taux-personnalises.json": cas_marche(
            "Profil Prudent, krach en 2030 à −60% en bourse et −25% dans l'immobilier : acheter en 2027 ou rester locataire",
            {
                "profil": "prudent",
                "annees": 12,
                "evenementsMarche": [{"type": "krach", "annee": 2030, "rendementPlacements": -0.6, "haussePrixImmobilier": -0.25}],
            },
            {
                "menage": menage_acheteur(),
                "biens": [T3],
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    {"nom": "Acheter et y vivre", "enveloppe": "pea", "evenements": [acheter(T3, 40000)]},
                ],
            },
        ),
        "marche/stagnation.json": cas_marche(
            "Profil Prudent, stagnation de 10 ans à partir de 2029",
            {"profil": "prudent", "annees": 12, "evenementsMarche": [{"type": "stagnation", "debut": 2029, "duree": 10}]},
        ),
        "marche/krach-puis-stagnation.json": cas_marche(
            "Profil Pessimiste, krach en 2028 puis stagnation de 5 ans",
            {"profil": "pessimiste", "annees": 12, "evenementsMarche": [{"type": "krach", "annee": 2028}, {"type": "stagnation", "debut": 2029, "duree": 5}]},
        ),
        "marche/crise-japonaise.json": cas_marche(
            "Profil Prudent, crise à la japonaise de 2028 à 2037",
            {"profil": "prudent", "annees": 13, "evenementsMarche": [{"type": "crise-japonaise", "debut": 2028}]},
        ),
        "marche/crise-japonaise-proprietaire.json": cas_marche(
            "Profil Prudent, crise à la japonaise de 2029 à 2038 : acheter en 2027 ou rester locataire",
            {"profil": "prudent", "annees": 14, "evenementsMarche": [{"type": "crise-japonaise", "debut": 2029}]},
            {
                "menage": menage_acheteur(),
                "biens": [T3],
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    {"nom": "Acheter et y vivre", "enveloppe": "pea", "evenements": [acheter(T3, 40000)]},
                ],
            },
        ),

        "achat/seul-25-ans.json": cas_simulation(
            "Personne seule : acheter sur 25 ans ou rester locataire, 26 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(26),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    {"nom": "Acheter et y vivre", "enveloppe": "pea", "evenements": [acheter(T3, 40000)]},
                ],
            },
        ),
        "achat/couple-20-ans.json": cas_simulation(
            "Couple, deux revenus et deux assurances : acheter sur 20 ans, 22 ans",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=3200, epargne=90000, precaution=20000), "revenusMensuels": [3600, 2900]},
                "logement": {"loyerMensuel": 1550, "chargesMensuelles": 120},
                "biens": [MAISON],
                "hypotheses": hypotheses_achat(22, immobilier=0.025),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    {
                        "nom": "Acheter et y vivre",
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            acheter(MAISON, 50000, duree=240, taux=0.0325, garantie=3800, formalites=1400, assurances=[{"taux": 0.0025, "quotite": 1}, {"taux": 0.0036, "quotite": 1}])
                        ],
                    },
                ],
            },
        ),
        "achat/baisse-immobilier.json": cas_simulation(
            "Baisse de 15% des prix immobiliers la deuxième année",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(6, baisse={1: -0.15}, inflation=0.03),
                "scenarios": [{"nom": "Acheter et y vivre", "enveloppe": "compte-titres", "evenements": [acheter(T3, 40000)]}],
            },
        ),
        "achat/infaisables.json": cas_simulation(
            "Achats infaisables : apport, endettement, durée, budget",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [T3, CHER, CHARGES_LOURDES],
                "hypotheses": hypotheses_achat(3),
                "scenarios": [
                    {"nom": "Apport inférieur aux frais", "enveloppe": "pea", "evenements": [acheter(T3, 10000)]},
                    {"nom": "Apport supérieur à l'épargne", "enveloppe": "pea", "evenements": [acheter(T3, 55000)]},
                    {"nom": "Endettement au-delà de 35%", "enveloppe": "pea", "evenements": [acheter(CHER, 40000)]},
                    {"nom": "Durée au-delà de 25 ans", "enveloppe": "pea", "evenements": [acheter(T3, 40000, duree=360)]},
                    {"nom": "Coût au-delà du budget", "enveloppe": "pea", "evenements": [acheter(CHARGES_LOURDES, 40000)]},
                ],
            },
        ),

        "retraite/rente-trois-enveloppes.json": cas_simulation(
            "Personne seule de 52 ans : 12 ans d'activité puis 25 ans de retraite en rente",
            {
                "anneeDepart": 2027,
                "menage": menage(),
                "logement": LOGEMENT,
                "hypotheses": hypotheses(37),
                "retraite": retraite(52, 64, 25, "rente", 1500),
                "scenarios": trois_enveloppes(),
            },
        ),
        "retraite/capital-preserve-krach.json": cas_simulation(
            "Capital préservé, krach de 40% la troisième année de retraite",
            {
                "anneeDepart": 2027,
                "menage": menage(tranche=0.11, budget=2100, epargne=80000),
                "logement": LOGEMENT,
                "hypotheses": hypotheses(30, rendement=0.055, krach={17: -0.4}),
                "retraite": retraite(48, 63, 15, "capital-preserve", 1300),
                "scenarios": trois_enveloppes(),
            },
        ),
        "retraite/proprietaire-pret-en-cours.json": cas_simulation(
            "Acheter à 40 ans sur 25 ans, retraite à 60 ans : le prêt court encore 5 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(45),
                "retraite": retraite(40, 60, 25, "rente", 1700),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    {"nom": "Acheter et y vivre", "enveloppe": "assurance-vie", "evenements": [acheter(T3, 40000)]},
                ],
            },
        ),
        "retraite/couple-assurance-vie-avant-8-ans.json": cas_simulation(
            "Couple, retraite 6 ans après l'ouverture des placements, déménagement pendant la retraite",
            {
                "anneeDepart": 2027,
                "menage": menage(personnes=2, tranche=0.41, budget=5200, epargne=260000, precaution=60000),
                "logement": {"loyerMensuel": 1700, "chargesMensuelles": 150},
                "hypotheses": hypotheses(26, rendement=0.06, inflation=0.025, loyers=0.03),
                "retraite": retraite(60, 66, 20, "rente", 3800),
                "scenarios": trois_enveloppes([{"type": "demenager", "annee": 2040, "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90}}]),
            },
        ),

        "retraite/locatif-nu.json": cas_simulation(
            "Personne seule de 45 ans, studio loué nu sur 25 ans, retraite à 60 ans : loyers nets après crédit et impôt foncier",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(40, immobilier=0.03),
                "retraite": retraite(45, 60, 25, "rente", 1600),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    locatif("Studio au régime le plus avantageux", STUDIO, 20000, 680),
                    locatif("Studio au micro-foncier", STUDIO, 20000, 680, regime="micro-foncier", enveloppe="assurance-vie"),
                    locatif("Studio au réel", STUDIO, 20000, 680, regime="reel-foncier", enveloppe="compte-titres"),
                ],
            },
        ),
        "retraite/residence-louee-sans-retour.json": cas_simulation(
            "Personne seule de 45 ans : achat en 2027 sur 25 ans, déménagement et location nue de la résidence principale en 2031, jamais de retour ; retraite en rente en 2042, prêt en cours jusqu'en 2051, bien loué jusqu'à la fin de la retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=60000), "revenusMensuels": [4500]},
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(35),
                "retraite": retraite(45, 60, 20, "rente", 1800),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": [demenager(2031, 1250, 100)]},
                    *[
                        {
                            "nom": nom,
                            "enveloppe": "assurance-vie",
                            "evenements": [acheter(T3, 40000), demenager(2031, 1250, 100), louer(T3, 950, regime=regime, annee=2031)],
                        }
                        for nom, regime in (
                            ("Acheter puis louer au régime le plus avantageux", None),
                            ("Acheter puis louer au réel", "reel-foncier"),
                        )
                    ],
                ],
            },
        ),
        "retraite/meuble-capital-preserve.json": cas_simulation(
            "Couple, deux biens portant les données du meublé achetés sur 20 ans, retraite 12 ans plus tard en capital préservé, déménagement pendant la retraite ; tous deux meublés, recettes au-delà de 23000€ et sous la pension à la retraite",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_TROIS_BIENS,
                "logement": {"loyerMensuel": 1400, "chargesMensuelles": 120},
                "biens": [T2_MEUBLE, T3_MEUBLE],
                "hypotheses": hypotheses_achat(30, immobilier=0.025),
                "retraite": retraite(55, 67, 18, "capital-preserve", 3400),
                "scenarios": [
                    meuble(
                        "Deux biens au régime le plus avantageux, meublés au LMNP réel",
                        [
                            (T2_MEUBLE, 35000, 1050, PRET_20_ANS, {"recuperables": 900}, meublee(6000, 7, 0.15)),
                            (T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2)),
                        ],
                        demenager=[{"type": "demenager", "annee": 2045, "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90}}],
                    ),
                    meuble(
                        "Deux biens meublés au micro-BIC",
                        [
                            (T2_MEUBLE, 35000, 1050, PRET_20_ANS, {"recuperables": 900}, meublee(6000, 7, 0.15)),
                            (T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2)),
                        ],
                        regime="micro-bic",
                        enveloppe="assurance-vie",
                    ),
                ],
            },
        ),

        "locatif/studio-revente-32-ans.json": cas_simulation(
            "Personne seule, studio loué nu, revente de 1 à 32 ans : avant et après 5, 22 et 30 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(32, immobilier=0.035),
                "scenarios": [
                    locatif("Studio au régime le plus avantageux", STUDIO, 20000, 680),
                    locatif("Studio au micro-foncier", STUDIO, 20000, 680, regime="micro-foncier"),
                    locatif("Studio au réel", STUDIO, 20000, 680, regime="reel-foncier", enveloppe="assurance-vie"),
                ],
            },
        ),
        "locatif/deficit-foncier.json": cas_simulation(
            "Déficit foncier imputé sur le revenu global, plafonné à 10700€, reporté puis repris à la revente",
            {
                "anneeDepart": 2027,
                "menage": {**menage(tranche=0.41, budget=3600, epargne=70000), "revenusMensuels": [6500]},
                "logement": LOGEMENT,
                "biens": [VETUSTE, TRAVAUX_LOURDS, PETIT],
                "hypotheses": hypotheses_achat(14),
                "scenarios": [
                    locatif("Appartement à rénover", VETUSTE, 25000, 720, recuperables=1200, vacance=0.0833, bail=2, relocation=900),
                    locatif("Immeuble aux gros travaux", TRAVAUX_LOURDS, 25000, 720, recuperables=1200, enveloppe="compte-titres", regime="reel-foncier"),
                    locatif("Petit appartement, déficit d'intérêts reporté", PETIT, 15000, 520, recuperables=100, regime="reel-foncier", achat={"fraisGarantie": 4000}),
                    locatif(
                        "Appartement à rénover, déménagement",
                        VETUSTE,
                        25000,
                        720,
                        recuperables=1200,
                        regime="reel-foncier",
                        demenager=[{"type": "demenager", "annee": 2031, "logement": {"loyerMensuel": 1200, "chargesMensuelles": 100}}],
                    ),
                ],
            },
        ),
        "locatif/couple-surtaxe.json": cas_simulation(
            "Couple, loyers au-delà de 15000€ dès la troisième année, hausse des prix de 8%, surtaxe par cédant, achat en 2029 sans majoration départementale",
            {
                "anneeDepart": 2029,
                "menage": {**menage(personnes=2, tranche=0.3, budget=3400, epargne=110000, precaution=20000), "revenusMensuels": [3900, 3300]},
                "logement": {"loyerMensuel": 1500, "chargesMensuelles": 120},
                "biens": [T2],
                "hypotheses": hypotheses_achat(24, immobilier=0.08, loyers=0.02),
                "scenarios": [
                    locatif("T2 au micro-foncier", T2, 60000, 1240, annee=2029, regime="micro-foncier", vacance=0.02, gestion=0.0, achat=PRET_COUPLE),
                    locatif("T2 au régime le plus avantageux", T2, 60000, 1240, annee=2029, vacance=0.02, gestion=0.0, achat=PRET_COUPLE),
                ],
            },
        ),
        "locatif/infaisables.json": cas_simulation(
            "Biens locatifs infaisables : apport, endettement malgré les loyers, durée, budget",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO, T2, VETUSTE],
                "hypotheses": hypotheses_achat(3),
                "scenarios": [
                    locatif("Apport inférieur aux frais", STUDIO, 8000, 680),
                    locatif("Apport supérieur à l'épargne", STUDIO, 55000, 680),
                    locatif("Endettement au-delà de 35% malgré les loyers", T2, 40000, 700),
                    locatif("Durée au-delà de 25 ans", STUDIO, 20000, 680, achat={"dureeMois": 360}),
                    locatif("Coût au-delà du budget", VETUSTE, 25000, 300, recuperables=0),
                ],
            },
        ),
        "locatif/bien-loue-en-cause.json": cas_simulation(
            "Budget dépassé : le bien loué est désigné quand le scénario sans lui tient le budget cette année-là, aucun bien quand le logement seul le dépasse ou quand deux biens sont loués",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, tranche=0.3, budget=1500, epargne=220000, precaution=20000), "revenusMensuels": [5000, 4800]},
                "logement": LOGEMENT,
                "biens": [STUDIO, T2_MEUBLE],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [
                    {
                        "nom": "Deux biens loués à perte",
                        "enveloppe": "pea",
                        "evenements": [{**acheter(STUDIO, 20000), **ASSURANCES_COUPLE}, louer(STUDIO, 400), {**acheter(T2_MEUBLE, 30000), **PRET_20_ANS}, louer(T2_MEUBLE, 500)],
                    },
                    {
                        "nom": "Un bien loué à perte",
                        "enveloppe": "pea",
                        "evenements": [{**acheter(STUDIO, 20000), **ASSURANCES_COUPLE}, louer(STUDIO, 400)],
                    },
                    {
                        "nom": "Loyer du ménage au-delà du budget",
                        "enveloppe": "pea",
                        "evenements": [{**acheter(STUDIO, 140000), **ASSURANCES_COUPLE}, louer(STUDIO, 1000), demenager(2029, 2500, 100)],
                    },
                ],
            },
        ),

        "lmnp/plafond-partage-trois-biens.json": cas_simulation(
            "Couple, trois biens meublés dont un meublé de tourisme : plafond de 10000€ par foyer partagé, revente de 1 à 24 ans",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_TROIS_BIENS,
                "logement": {"loyerMensuel": 1400, "chargesMensuelles": 120},
                "biens": [T2_MEUBLE, T3_MEUBLE, GITE],
                "hypotheses": hypotheses_achat(24, immobilier=0.025),
                "scenarios": [
                    meuble(
                        "Trois biens au régime le plus avantageux, meublé de tourisme loué nu",
                        [
                            (T2_MEUBLE, 35000, 1050, PRET_20_ANS, {"recuperables": 900}, meublee(6000, 7, 0.15)),
                            (T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2)),
                            (GITE, 30000, 1100, PRET_20_ANS, {"vacance": 0.25, "gestion": 0.2, "recuperables": 0}, meublee(9000, 5, 0.25, tourisme=True)),
                        ],
                    ),
                    meuble(
                        "Trois biens au micro-BIC",
                        [
                            (T2_MEUBLE, 35000, 1050, PRET_20_ANS, {"recuperables": 900}, meublee(6000, 7, 0.15)),
                            (T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2)),
                            (GITE, 30000, 1100, PRET_20_ANS, {"vacance": 0.25, "gestion": 0.2, "recuperables": 0}, meublee(9000, 5, 0.25, tourisme=True)),
                        ],
                        regime="micro-bic",
                    ),
                    meuble(
                        "Trois biens au LMNP réel",
                        [
                            (T2_MEUBLE, 35000, 1050, PRET_20_ANS, {"recuperables": 900}, meublee(6000, 7, 0.15)),
                            (T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2)),
                            (GITE, 30000, 1100, PRET_20_ANS, {"vacance": 0.25, "gestion": 0.2, "recuperables": 0}, meublee(9000, 5, 0.25, tourisme=True)),
                        ],
                        regime="lmnp-reel",
                        enveloppe="assurance-vie",
                    ),
                    meuble(
                        "T3 seul au LMNP réel",
                        [(T3_MEUBLE, 38000, 1200, PRET_20_ANS, {"recuperables": 1100}, meublee(8000, 10, 0.2))],
                        regime="lmnp-reel",
                    ),
                ],
            },
        ),
        "lmnp/studio-meuble-32-ans.json": cas_simulation(
            "Personne seule, studio meublé : déficit de la première année, amortissement perdu, revente de 1 à 32 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(32, immobilier=0.035),
                "scenarios": [
                    meuble("Studio meublé au régime le plus avantageux", [(STUDIO, 20000, 750, None, None, meublee(4000, 7, 0.1))]),
                    meuble("Studio meublé au micro-BIC", [(STUDIO, 20000, 750, None, None, meublee(4000, 7, 0.1))], regime="micro-bic"),
                    meuble("Studio meublé au LMNP réel", [(STUDIO, 20000, 750, None, None, meublee(4000, 7, 0.1))], regime="lmnp-reel", enveloppe="compte-titres"),
                    meuble(
                        "Studio meublé de tourisme au LMNP réel, déménagement",
                        [(STUDIO, 20000, 900, None, {"vacance": 0.3, "gestion": 0.2}, meublee(4000, 5, 0.1, tourisme=True))],
                        regime="lmnp-reel",
                        demenager=[{"type": "demenager", "annee": 2033, "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90}}],
                    ),
                ],
            },
        ),
        "lmnp/seuil-micro-bic.json": cas_simulation(
            "Recettes meublées au-delà de 83600€ : le micro-BIC cède au réel après deux années de dépassement ; meublé de tourisme au-delà de 5000€",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, tranche=0.45, budget=9000, epargne=400000, precaution=40000), "revenusMensuels": [12000, 11000]},
                "logement": {"loyerMensuel": 2000, "chargesMensuelles": 150},
                "biens": [T2_MEUBLE, T3_MEUBLE, CHER],
                "hypotheses": hypotheses_achat(6, loyers=0.03),
                "scenarios": [
                    meuble(
                        "Trois grands biens au micro-BIC",
                        [
                            (T2_MEUBLE, 60000, 2300, PRET_20_ANS, {"vacance": 0.0}, meublee(5000, 5, 0.1)),
                            (T3_MEUBLE, 60000, 2400, PRET_20_ANS, {"vacance": 0.0}, meublee(5000, 5, 0.1)),
                            (CHER, 80000, 2500, PRET_20_ANS, {"vacance": 0.0}, meublee(5000, 5, 0.1, tourisme=True)),
                        ],
                        regime="micro-bic",
                    ),
                ],
            },
        ),
        "lmnp/infaisables.json": cas_simulation(
            "Biens meublés infaisables : apports cumulés, endettement cumulé, mobilier",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, tranche=0.3, budget=3800, epargne=120000, precaution=20000), "revenusMensuels": [2000, 1800]},
                "logement": LOGEMENT,
                "biens": [STUDIO, T2_MEUBLE, T3_MEUBLE],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [
                    meuble("Apports cumulés au-delà de l'épargne", [(T2_MEUBLE, 60000, 1000, PRET_20_ANS, None, meublee()), (T3_MEUBLE, 45000, 1100, PRET_20_ANS, None, meublee())]),
                    meuble("Endettement cumulé au-delà de 35%", [(STUDIO, 20000, 750, ASSURANCES_COUPLE, None, meublee()), (T2_MEUBLE, 30000, 1000, PRET_20_ANS, None, meublee())]),
                    meuble("Mobilier au-delà de l'épargne", [(STUDIO, 20000, 750, ASSURANCES_COUPLE, None, meublee(85000))], regime="micro-bic"),
                ],
            },
        ),
        "lmnp/meuble-en-cause.json": cas_simulation(
            "Deux biens meublés : le mobilier et les recettes désignent le premier bien qui fait franchir la limite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, tranche=0.3, budget=1500, epargne=520000, precaution=20000), "revenusMensuels": [900, 800]},
                "logement": LOGEMENT,
                "biens": [STUDIO, T2_MEUBLE],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [
                    meuble("Mobilier du premier bien au-delà de l'épargne", [(STUDIO, 155000, 750, ASSURANCES_COUPLE, None, meublee(400000)), (T2_MEUBLE, 250000, 1000, PRET_20_ANS, None, meublee())], regime="micro-bic"),
                    meuble("Recettes du premier bien au-delà du seuil du LMP", [(T2_MEUBLE, 250000, 2600, PRET_20_ANS, None, meublee()), (STUDIO, 155000, 750, ASSURANCES_COUPLE, None, meublee())], regime="micro-bic"),
                ],
            },
        ),

        "regimes/investir-avant-d-habiter-meuble-et-nu.json": cas_simulation(
            "Couple de 50 ans, PEA : studio meublé acheté en 2027, résidence principale achetée en 2030, louée nue de 2033 à 2038, retour à la retraite en 2039 ; revenus fonciers et BIC imposés séparément",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1300, "chargesMensuelles": 110},
                "biens": [STUDIO, CHARGES_LOURDES],
                "hypotheses": hypotheses_achat(27),
                "retraite": retraite(50, 62, 15, "capital-preserve", 2400),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2033, 1500, 130), demenager(2039, 1300, 110)]},
                    investir_avant_d_habiter("Studio meublé au LMNP réel, résidence louée nue au régime le plus avantageux", "lmnp-reel", None),
                    investir_avant_d_habiter("Studio meublé au micro-BIC, résidence louée nue au réel", "micro-bic", "reel-foncier"),
                    investir_avant_d_habiter("Studio et résidence au régime le plus avantageux", None, None),
                ],
            },
        ),
        "regimes/nu-ou-meuble.json": cas_simulation(
            "Personne seule, studio portant les données du meublé sur 15 ans : la location nue au réel est retenue par défaut ; le même bien forcé en meublé",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(15),
                "scenarios": [
                    meuble("Studio au régime le plus avantageux, loué nu", [(STUDIO, 20000, 680, None, None, meublee(6000, 5, 0.1))]),
                    meuble("Studio forcé en meublé au LMNP réel", [(STUDIO, 20000, 680, None, None, meublee(6000, 5, 0.1))], regime="lmnp-reel"),
                    meuble("Studio forcé en meublé au micro-BIC", [(STUDIO, 20000, 680, None, None, meublee(6000, 5, 0.1))], regime="micro-bic", enveloppe="compte-titres"),
                ],
            },
        ),
        "regimes/statut-lmp-activite.json": cas_simulation(
            "Personne seule aux revenus de 2200€ par mois : recettes meublées au-delà de 23000€ qui dépassent en 2029 les revenus d'activité diminués de 10% (loyers +3%, inflation +2%), refus du statut de LMP ; la location nue reste possible",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1800, epargne=200000, precaution=20000), "revenusMensuels": [2200]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(8, loyers=0.03),
                "scenarios": [
                    t2_lmp("T2 meublé au micro-BIC", "micro-bic", 120000),
                    t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 120000),
                    t2_lmp("T2 au régime le plus avantageux, loué nu", None, 120000),
                ],
            },
        ),
        "regimes/statut-lmp-retraite.json": cas_simulation(
            "Couple de 55 ans : recettes meublées au-delà de 23000€, sous les revenus d'activité jusqu'en 2033 puis sous la pension de 2500€ par mois à partir de 2034 ; le statut de loueur non professionnel est gardé à la retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=4000, epargne=90000, precaution=20000), "revenusMensuels": [4000, 3500]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(17),
                "retraite": retraite(55, 62, 10, "rente", 2500),
                "scenarios": [
                    t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 40000, PRET_20_ANS),
                    t2_lmp("T2 meublé au micro-BIC", "micro-bic", 40000, PRET_20_ANS),
                    t2_lmp("T2 au régime le plus avantageux, meublé au LMNP réel", None, 40000, PRET_20_ANS),
                ],
            },
        ),
        "regimes/statut-lmp-pendant-la-retraite.json": cas_simulation(
            "Couple retraité en 2034, pension de 2310€ par mois : les loyers (+3%, inflation +2%) dépassent en 2039 la pension diminuée de l'abattement de 1000€, tous deux indexés ; refus du statut de LMP pendant la retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=4000, epargne=90000, precaution=20000), "revenusMensuels": [4000, 3500]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(17, loyers=0.03),
                "retraite": retraite(55, 62, 10, "rente", 2310),
                "scenarios": [t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 40000, PRET_20_ANS), t2_lmp("T2 au régime le plus avantageux", None, 40000, PRET_20_ANS)],
            },
        ),
        "regimes/statut-lmp-plafond-abattement-pension.json": cas_simulation(
            "Couple retraité en 2034, pension de 2075€ par mois : diminuée de l'abattement plafonné à 1000€ elle dépasse les recettes meublées, diminuée de 10% elle serait en dessous ; le statut de loueur non professionnel est gardé",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=4000, epargne=90000, precaution=20000), "revenusMensuels": [4000, 3500]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(17),
                "retraite": retraite(55, 62, 10, "rente", 2075),
                "scenarios": [t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 40000, PRET_20_ANS), t2_lmp("T2 au régime le plus avantageux", None, 40000, PRET_20_ANS)],
            },
        ),
        "regimes/statut-lmp-plancher-frais.json": cas_simulation(
            "Couple aux revenus de 2150€ et 150€ par mois : les 509€ de déduction minimale du second revenu font passer le revenu retenu sous les recettes meublées ; refus du statut de LMP",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=2200, epargne=200000, precaution=20000), "revenusMensuels": [2150, 150]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 120000, ASSURANCES_COUPLE, loyer=2005)],
            },
        ),
        "regimes/statut-lmp-revenu-nul.json": cas_simulation(
            "Couple dont une personne n'a aucun revenu : aucune déduction minimale pour elle, le revenu retenu reste au-dessus des recettes meublées",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=2200, epargne=200000, precaution=20000), "revenusMensuels": [2300, 0]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [t2_lmp("T2 meublé au LMNP réel", "lmnp-reel", 120000, ASSURANCES_COUPLE, loyer=2005)],
            },
        ),
        "regimes/statut-lmp-plafond-frais.json": cas_simulation(
            "Personne seule aux revenus de 20000€ par mois : la déduction de 10% plafonnée à 14555€ garde le revenu retenu au-dessus de 221400€ de recettes meublées",
            {
                "anneeDepart": 2027,
                "menage": {**menage(tranche=0.45, budget=9000, epargne=400000, precaution=20000), "revenusMensuels": [20000]},
                "logement": LOGEMENT,
                "biens": [T2_MEUBLE, T3_MEUBLE, CHER],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [
                    meuble(
                        "Trois biens meublés au LMNP réel",
                        [(bien, 60000, 6100, None, {"vacance": 0.0}, meublee(5000, 5, 0.1)) for bien in (T2_MEUBLE, T3_MEUBLE, CHER)],
                        regime="lmnp-reel",
                    ),
                ],
            },
        ),
        "regimes/egalite-au-dela-du-plafond-micro-foncier.json": cas_simulation(
            "Personne seule, T2 loué nu dont les recettes dépassent 15000€ chaque année : micro-foncier et réel donnent la même valeur au centime, le micro-foncier est retenu (moins de biens au réel)",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2600, epargne=80000, precaution=10000), "revenusMensuels": [6000]},
                "logement": LOGEMENT,
                "biens": [T2],
                "hypotheses": hypotheses_achat(15),
                "scenarios": [
                    locatif("T2 au régime le plus avantageux", T2, 60000, 1450),
                    locatif("T2 au réel", T2, 60000, 1450, regime="reel-foncier"),
                ],
            },
        ),
        "regimes/passage-du-micro-foncier-au-reel.json": cas_simulation(
            "Personne seule, T2 loué nu au micro-foncier : au réel l'année où l'indexation porte les recettes au-delà de 15000€, y compris pendant la retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2600, epargne=80000), "revenusMensuels": [6000]},
                "logement": LOGEMENT,
                "biens": [T2],
                "hypotheses": hypotheses_achat(12),
                "retraite": retraite(56, 64, 4, "rente", 2200),
                "scenarios": [
                    locatif("T2 au micro-foncier", T2, 60000, 1190, regime="micro-foncier"),
                    locatif("T2 au micro-foncier, plafond dépassé dès l'achat", T2, 60000, 1450, regime="micro-foncier"),
                    locatif("T2 au micro-foncier, plafond dépassé pendant la retraite", T2, 60000, 1140, regime="micro-foncier"),
                ],
            },
        ),
        "regimes/egalite-infaisable.json": cas_simulation(
            "Personne seule : studio forcé au réel, T2 portant les données du meublé ; loué nu le budget ne suffit pas, loué meublé le mobilier dépasse l'épargne ; la raison retenue est celle du meublé au micro-BIC (moins de biens au réel)",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1500, epargne=60000, precaution=10000), "revenusMensuels": [6000]},
                "logement": LOGEMENT,
                "biens": [STUDIO, T2_MEUBLE],
                "hypotheses": hypotheses_achat(15),
                "scenarios": [
                    {
                        "nom": "Studio au réel, T2 au régime le plus avantageux",
                        "enveloppe": "pea",
                        "evenements": [
                            acheter(STUDIO, 20000),
                            louer(STUDIO, 650, regime="reel-foncier"),
                            acheter(T2_MEUBLE, 28000),
                            louer_meuble(T2_MEUBLE, 900, meublee(5000, 7, 0.15)),
                        ],
                    },
                ],
            },
        ),
        "regimes/rente-reel-par-le-reste-a-vivre.json": cas_simulation(
            "Personne seule de 45 ans, T2 loué nu sur 25 ans, retraite en rente à 60 ans : même patrimoine final aux deux régimes, le réel est retenu pour son reste à vivre plus élevé",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2600, epargne=80000, precaution=10000), "revenusMensuels": [5200]},
                "logement": LOGEMENT,
                "biens": [T2],
                "hypotheses": hypotheses_achat(35),
                "retraite": retraite(45, 60, 20, "rente", 1800),
                "scenarios": [
                    locatif("T2 au régime le plus avantageux", T2, 60000, 1150, enveloppe="assurance-vie"),
                    locatif("T2 au micro-foncier", T2, 60000, 1150, enveloppe="assurance-vie", regime="micro-foncier"),
                    locatif("T2 au réel", T2, 60000, 1150, enveloppe="assurance-vie", regime="reel-foncier"),
                ],
            },
        ),

        "demenagement/louer-puis-acheter-emprunt.json": cas_simulation(
            "Personne seule, assurance vie : louer quatre ans puis acheter en 2031 avec un emprunt",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2000), "revenusMensuels": [4200]},
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(12),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    {"nom": "Louer puis acheter", "enveloppe": "assurance-vie", "evenements": [acheter_plus_tard(T3, 2031)]},
                ],
            },
        ),
        "demenagement/louer-puis-acheter-comptant.json": cas_simulation(
            "Grosse épargne en PEA : achat comptant en 2030, PEA rouvert avec un plafond de nouveau disponible",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2200, epargne=270000, precaution=20000), "revenusMensuels": [5000]},
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(12),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    {"nom": "Louer puis acheter comptant", "enveloppe": "pea", "evenements": [acheter_plus_tard(T3, 2030)]},
                ],
            },
        ),
        "demenagement/louer-puis-acheter-infaisable.json": cas_simulation(
            "Achats différés infaisables : épargne inférieure aux frais, endettement au-delà de 35%",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1900, epargne=12000), "revenusMensuels": [4000]},
                "logement": LOGEMENT,
                "biens": [T3, CHER],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    {"nom": "Épargne inférieure aux frais", "enveloppe": "assurance-vie", "evenements": [acheter_plus_tard(T3, 2028)]},
                    {"nom": "Endettement au-delà de 35%", "enveloppe": "assurance-vie", "evenements": [acheter_plus_tard(CHER, 2032)]},
                ],
            },
        ),
        "demenagement/acheter-puis-louer.json": cas_simulation(
            "Acheter en 2027, déménager et louer nu la résidence principale en 2031, revente de 1 à 15 ans",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=60000), "revenusMensuels": [4500]},
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(15),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2031, 1250, 100)]},
                    *[
                        {
                            "nom": nom,
                            "enveloppe": "pea",
                            "evenements": [acheter(T3, 40000), demenager(2031, 1250, 100), louer(T3, 950, regime=regime, annee=2031)],
                        }
                        for nom, regime in (
                            ("Acheter puis louer au régime le plus avantageux", None),
                            ("Acheter puis louer au micro-foncier", "micro-foncier"),
                            ("Acheter puis louer au réel", "reel-foncier"),
                        )
                    ],
                ],
            },
        ),
        "demenagement/retour-dans-la-residence.json": cas_simulation(
            "Déficit imputé sur le revenu global de 2029 à 2033, retour en 2034 : imputations de 2031 à 2033 réintégrées, plus-value exonérée ensuite, déficits en stock perdus au bout de dix ans",
            {
                "anneeDepart": 2027,
                "menage": {**menage(tranche=0.41, budget=3800, epargne=60000, precaution=15000), "revenusMensuels": [6500]},
                "logement": LOGEMENT,
                "biens": [ANCIEN],
                "hypotheses": hypotheses_achat(20),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "compte-titres", "evenements": [demenager(2029, 1100, 90), demenager(2034, 950, 80)]},
                    {
                        "nom": "Acheter puis louer au réel, puis revenir",
                        "enveloppe": "compte-titres",
                        "evenements": [
                            acheter(ANCIEN, 35000),
                            demenager(2029, 1100, 90),
                            louer(ANCIEN, 800, recuperables=1500, regime="reel-foncier", annee=2029),
                            revenir(2034, ANCIEN),
                        ],
                    },
                ],
            },
        ),
        "demenagement/demenagement-retraite.json": cas_simulation(
            "Couple de 45 ans, assurance vie : déménagement en 2034, retour au logement de départ à la retraite en 2044, 20 ans de retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=3600, epargne=70000, precaution=20000), "revenusMensuels": [3800, 3200]},
                "logement": {"loyerMensuel": 1300, "chargesMensuelles": 110},
                "biens": [T4],
                "hypotheses": hypotheses_achat(37),
                "retraite": retraite(45, 62, 20, "rente", 2600),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": [demenager(2034, 1500, 130), demenager(2044, 1300, 110)]},
                    {
                        "nom": "Acheter, louer mon logement, puis y revenir",
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            {**acheter(T4, 50000, garantie=3000, formalites=1300), **ASSURANCES_COUPLE},
                            demenager(2034, 1500, 130),
                            louer(T4, 1100, recuperables=900, annee=2034),
                            revenir(2044, T4),
                        ],
                    },
                    {
                        "nom": "Louer puis acheter",
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            acheter_plus_tard(T4, 2030, garantie=3000, formalites=1300, assurances=ASSURANCES_COUPLE["assurances"]),
                            demenager(2034, 1500, 130),
                            louer(T4, 1100, recuperables=900, annee=2034),
                            revenir(2044, T4),
                        ],
                    },
                ],
            },
        ),

        "demenagement/retour-a-la-retraite.json": cas_simulation(
            "Déficit imputé chaque année de location au réel, retour l'année de la retraite en 2037 : imputations de 2034 à 2036 réintégrées pendant la retraite",
            {
                "anneeDepart": 2027,
                "menage": {**menage(tranche=0.41, budget=3800, epargne=60000, precaution=15000), "revenusMensuels": [6500]},
                "logement": LOGEMENT,
                "biens": [ANCIEN],
                "hypotheses": hypotheses_achat(25),
                "retraite": retraite(50, 60, 15, "rente", 2200),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": [demenager(2031, 1100, 90), demenager(2037, 950, 80)]},
                    {
                        "nom": "Acheter, louer mon logement au réel, puis y revenir",
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            acheter(ANCIEN, 35000),
                            demenager(2031, 1100, 90),
                            louer(ANCIEN, 800, recuperables=1500, regime="reel-foncier", annee=2031),
                            revenir(2037, ANCIEN),
                        ],
                    },
                ],
            },
        ),

        "chaines/investir-avant-d-habiter.json": cas_simulation(
            "Couple, PEA : studio loué nu en 2027, résidence principale achetée en 2030 avec le prêt du studio en cours, louée de 2033 à 2035 avec déficit, retour en 2036 sans réintégration tant que le studio reste loué",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1300, "chargesMensuelles": 110},
                "biens": [STUDIO, CHARGES_LOURDES],
                "hypotheses": hypotheses_achat(12),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2033, 1500, 130), demenager(2036, 1300, 110)]},
                    *[
                        {
                            "nom": nom,
                            "enveloppe": "pea",
                            "evenements": [
                                {**acheter(STUDIO, 20000, duree=240, taux=0.033, garantie=1800, formalites=1000), **ASSURANCES_COUPLE},
                                louer(STUDIO, 650, recuperables=500, regime=regime),
                                acheter_plus_tard(CHARGES_LOURDES, 2030, garantie=3000, formalites=1300, assurances=ASSURANCES_COUPLE["assurances"]),
                                demenager(2033, 1500, 130),
                                louer(CHARGES_LOURDES, 1100, recuperables=2000, regime=regime, annee=2033),
                                revenir(2036, CHARGES_LOURDES),
                            ],
                        }
                        for nom, regime in (
                            ("Investir avant d'habiter au régime le plus avantageux", None),
                            ("Investir avant d'habiter au réel", "reel-foncier"),
                            ("Investir avant d'habiter au micro-foncier", "micro-foncier"),
                        )
                    ],
                ],
            },
        ),
        "chaines/residence-puis-locatif.json": cas_simulation(
            "Couple : résidence principale en 2027, studio acheté et loué nu en 2031 (droits de mutation de 4,50%) ou en 2028 (majorés à 5%)",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3, STUDIO],
                "hypotheses": hypotheses_achat(12),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    {"nom": "Résidence principale puis studio en 2031", "enveloppe": "assurance-vie", "evenements": [{**acheter(T3, 40000), **ASSURANCES_COUPLE}, *studio_plus_tard(2031)]},
                    {"nom": "Résidence principale puis studio en 2028", "enveloppe": "compte-titres", "evenements": [{**acheter(T3, 40000), **ASSURANCES_COUPLE}, *studio_plus_tard(2028)]},
                ],
            },
        ),
        "chaines/residence-puis-locatif-retraite.json": cas_simulation(
            "Couple de 50 ans, PEA : résidence principale en 2027, studio loué nu en 2031, retraite en 2039 avec les deux prêts en cours",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3, STUDIO],
                "hypotheses": hypotheses_achat(27),
                "retraite": retraite(50, 62, 15, "capital-preserve", 2400),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    {"nom": "Résidence principale puis locatif", "enveloppe": "pea", "evenements": [{**acheter(T3, 40000), **ASSURANCES_COUPLE}, *studio_plus_tard(2031)]},
                ],
            },
        ),
        "chaines/revendre-et-racheter-plus-grand.json": cas_simulation(
            "Couple, krach des placements en 2030 : résidence principale en 2027, revente et rachat d'un T4 en 2032, ou en 2028 avec droits de mutation majorés",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3, T4],
                "hypotheses": hypotheses_achat(12, krach={3: -0.4268}),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "compte-titres", "evenements": []},
                    *[
                        {
                            "nom": nom,
                            "enveloppe": "compte-titres",
                            "evenements": [
                                {**acheter(T3, 40000), **ASSURANCES_COUPLE},
                                revendre(annee, T3),
                                acheter_plus_tard(T4, annee, garantie=3000, formalites=1300, assurances=ASSURANCES_COUPLE["assurances"]),
                            ],
                        }
                        for nom, annee in (("Revendre en 2032 et racheter plus grand", 2032), ("Revendre en 2028 et racheter plus grand", 2028))
                    ],
                ],
            },
        ),
        "chaines/revendre-comptant.json": cas_simulation(
            "Grosse épargne en assurance vie : résidence principale en 2027, revente en 2031 et rachat comptant d'un T4",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, tranche=0.41, budget=4500, epargne=250000, precaution=30000), "revenusMensuels": [5200, 4300]},
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3, T4],
                "hypotheses": hypotheses_achat(10),
                "scenarios": [
                    {
                        "nom": "Revendre et racheter comptant",
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            {**acheter(T3, 150000), **ASSURANCES_COUPLE},
                            revendre(2031, T3),
                            acheter_plus_tard(T4, 2031, garantie=3000, formalites=1300, assurances=ASSURANCES_COUPLE["assurances"]),
                        ],
                    },
                ],
            },
        ),
        "chaines/revendre-puis-louer-retraite.json": cas_simulation(
            "Personne seule de 50 ans : résidence principale en 2027, revente en 2036 avec le prêt en cours, location d'un autre logement et produit net placé, retraite de 2041 à 2052",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=70000, precaution=12000), "revenusMensuels": [4600]},
                "logement": LOGEMENT,
                "biens": [T3_A_REVENDRE],
                "hypotheses": hypotheses_achat(26, immobilier=0.05, baisse={3: -0.04, 8: 0.035}, loyers=0.017),
                "retraite": retraite(50, 64, 12, "rente", 1900),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2036, 1150, 120)]},
                    *[
                        {"nom": nom, "enveloppe": enveloppe, "evenements": [acheter(T3_A_REVENDRE, 45000, duree=240), revendre(2036, T3_A_REVENDRE), demenager(2036, 1150, 120)]}
                        for nom, enveloppe in (
                            ("Acheter puis redevenir locataire en PEA", "pea"),
                            ("Acheter puis redevenir locataire en assurance vie", "assurance-vie"),
                            ("Acheter puis redevenir locataire en compte-titres", "compte-titres"),
                        )
                    ],
                ],
            },
        ),
        "chaines/revendre-puis-louer-capital-preserve.json": cas_simulation(
            "Couple de 48 ans : résidence principale occupée de 2027 à 2032, revente en 2033 avant 8 ans d'ancienneté, location, capital préservé à la retraite de 2038 à 2049",
            {
                "anneeDepart": 2027,
                "menage": {**MENAGE_CHAINE, "trancheMarginale": 0.11},
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3_A_REVENDRE],
                "hypotheses": hypotheses_achat(23, immobilier=0.03, loyers=0.022, krach={13: 0.01}),
                "retraite": retraite(48, 59, 12, "capital-preserve", 2700),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": [demenager(2033, 900, 100)]},
                    *[
                        {
                            "nom": f"Acheter puis redevenir locataire en {libelle}",
                            "enveloppe": enveloppe,
                            "evenements": [{**acheter(T3_A_REVENDRE, 50000), **ASSURANCES_COUPLE}, revendre(2033, T3_A_REVENDRE), demenager(2033, 900, 100)],
                        }
                        for libelle, enveloppe in (("assurance vie", "assurance-vie"), ("PEA", "pea"))
                    ],
                ],
            },
        ),
        "chaines/vente-inferieure-au-pret.json": cas_simulation(
            "Prix en baisse de 2027 à 2029, revente en 2030 puis location : placements liquidés insuffisants pour solder le prêt, à cause de l'impôt pour le deuxième scénario, et tout juste suffisants",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1700, epargne=43450), "revenusMensuels": [4600]},
                "logement": LOGEMENT,
                "biens": [T3_A_REVENDRE],
                "hypotheses": hypotheses_achat(8, baisse={0: -0.05, 1: -0.04, 2: -0.02}),
                "scenarios": [
                    {"nom": nom, "enveloppe": "pea", "evenements": [acheter(T3_A_REVENDRE, 25000, garantie=garantie), revendre(2030, T3_A_REVENDRE), demenager(2030, 1050, 90)]}
                    for nom, garantie in (("Placements insuffisants", 6000), ("Placements insuffisants à cause de l'impôt", 2700), ("Placements tout juste suffisants", 2300))
                ],
            },
        ),
        "chaines/vente-completee-par-les-placements.json": cas_simulation(
            "Prix en baisse de 2027 à 2031, revente en 2033 puis location : prêt soldé par la liquidation des placements, reste replacé dans une enveloppe neuve, retraite de 2039 à 2046",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=200000), "revenusMensuels": [4600]},
                "logement": LOGEMENT,
                "biens": [T3_A_REVENDRE],
                "hypotheses": hypotheses_achat(20, baisse={0: -0.08, 1: -0.05, 2: -0.04, 3: -0.02, 4: -0.01, 5: 0}),
                "retraite": retraite(50, 62, 8, "rente", 1900),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2033, 1050, 90)]},
                    *[
                        {"nom": nom, "enveloppe": enveloppe, "evenements": [acheter(T3_A_REVENDRE, apport), revendre(2033, T3_A_REVENDRE), demenager(2033, 1050, 90)]}
                        for nom, enveloppe, apport in (
                            ("Prêt soldé en PEA", "pea", 30000),
                            ("Prêt soldé en assurance vie", "assurance-vie", 30000),
                            ("Prêt soldé en compte-titres", "compte-titres", 30000),
                            ("Vente à peine inférieure au prêt", "pea", 41450),
                            ("Vente à peine supérieure au prêt", "pea", 41600),
                        )
                    ],
                ],
            },
        ),
        "locatif/depart-et-retour-a-la-retraite.json": cas_simulation(
            "Couple de 50 ans, locataire : départ en 2033, retour au logement équivalent de départ à la retraite en 2039 ; sans bien, avec un studio loué nu à côté, avec le même studio loué meublé",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [STUDIO_TRAVAUX],
                "hypotheses": hypotheses_achat(27),
                "retraite": retraite(50, 62, 15, "rente", 2400),
                "scenarios": [
                    {"nom": nom, "enveloppe": "pea", "evenements": [*evenements, demenager(2033, 1500, 130), demenager(2039, 1100, 90)]}
                    for nom, evenements in (
                        ("Rester locataire", []),
                        ("Locataire + studio loué nu", [{**acheter(STUDIO_TRAVAUX, 30000, garantie=1800), **PRET_COUPLE}, louer(STUDIO_TRAVAUX, 650, recuperables=500)]),
                        ("Locataire + studio loué meublé", [{**acheter(STUDIO_TRAVAUX, 30000, garantie=1800), **PRET_COUPLE}, louer_meuble(STUDIO_TRAVAUX, 750, meublee(5000, 7, 0.1, cfe=300), recuperables=500, regime="lmnp-reel")]),
                    )
                ],
            },
        ),
        "chaines/garder-et-racheter.json": cas_simulation(
            "Couple, PEA : résidence principale en 2027, mise en location nue et achat d'un autre logement la même année, en 2032 ou en 2028 avec droits de mutation majorés ; déficit foncier, premier prêt soldé avant le second achat, revente de 1 à 26 ans",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3_TRAVAUX, ANCIEN, PETIT, T3_AILLEURS, T4_TRAVAUX],
                "hypotheses": hypotheses_achat(26, immobilier=0.035),
                "scenarios": [
                    *[
                        garder_et_racheter(nom, T3_TRAVAUX, suivant, annee, 40000, 950, assurances=ASSURANCES_COUPLE["assurances"], regime=regime)
                        for nom, suivant, annee, regime in (
                            ("Garder et racheter en 2032 au régime le plus avantageux", T4_TRAVAUX, 2032, None),
                            ("Garder et racheter en 2032 au micro-foncier", T4_TRAVAUX, 2032, "micro-foncier"),
                            ("Garder et racheter en 2032 au réel", T4_TRAVAUX, 2032, "reel-foncier"),
                            ("Garder et racheter en 2028", T3_AILLEURS, 2028, None),
                        )
                    ],
                    garder_et_racheter("Garder un logement en déficit foncier", ANCIEN, T4_TRAVAUX, 2032, 40000, 850, assurances=ASSURANCES_COUPLE["assurances"], recuperables=1200, regime="reel-foncier"),
                    garder_et_racheter("Premier prêt soldé avant le second achat", PETIT, T4_TRAVAUX, 2032, 45000, 450, enveloppe="assurance-vie", assurances=ASSURANCES_COUPLE["assurances"], recuperables=200, premier_pret={"dureeMois": 60}),
                ],
            },
        ),
        "chaines/garder-et-racheter-infaisables.json": cas_simulation(
            "Garder son logement en location et en acheter un autre la même année : écarté par les deux prêts alors que la revente passe, faisable ou écarté selon le loyer retenu à 70%, apport insuffisant, budget dépassé",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=60000), "revenusMensuels": [4900]},
                "logement": LOGEMENT,
                "biens": [T3, T3_AILLEURS, T4_TRAVAUX],
                "hypotheses": hypotheses_achat(10),
                "scenarios": [
                    garder_et_racheter("Deux prêts au-delà de 35%", T3, T4_TRAVAUX, 2032, 40000, 950),
                    revendre_et_racheter("Un seul prêt après la revente", T3, T4_TRAVAUX, 2032, 40000),
                    garder_et_racheter("Loyer à peine insuffisant", T3, T3_AILLEURS, 2032, 40000, 980),
                    garder_et_racheter("Loyer à peine suffisant", T3, T3_AILLEURS, 2032, 40000, 990),
                    garder_et_racheter("Épargne inférieure aux frais du second achat", T3, T4_TRAVAUX, 2028, 48000, 950),
                    garder_et_racheter("Budget dépassé par le logement gardé", T3, T3_AILLEURS, 2032, 40000, 1500, vacance=0.95),
                ],
            },
        ),
        "chaines/depart-definitif-retraite.json": cas_simulation(
            "Personne seule de 45 ans, PEA : départ définitif en 2033, retraite en rente en 2043 avec les deux prêts en cours ; rester locataire, revendre et racheter ailleurs, ou garder et louer son logement et acheter ailleurs",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2600, epargne=70000), "revenusMensuels": [5600]},
                "logement": LOGEMENT,
                "biens": [T3_TRAVAUX, T3_AILLEURS],
                "hypotheses": hypotheses_achat(36),
                "retraite": retraite(45, 61, 20, "rente", 2100),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": [demenager(2033, 880, 85)]},
                    revendre_et_racheter("Revendre et racheter ailleurs", T3_TRAVAUX, T3_AILLEURS, 2033, 45000),
                    garder_et_racheter("Garder et louer son logement, acheter ailleurs", T3_TRAVAUX, T3_AILLEURS, 2033, 45000, 950),
                    garder_et_racheter("Garder et louer son logement au micro-foncier, acheter ailleurs", T3_TRAVAUX, T3_AILLEURS, 2033, 45000, 950, regime="micro-foncier"),
                ],
            },
        ),
        "chaines/plus-grand-retraite.json": cas_simulation(
            "Couple de 48 ans, assurance vie : logement plus grand en 2034, retraite en capital préservé en 2042 ; rester locataire, revendre et racheter plus grand, ou garder et louer son logement et acheter plus grand",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1000, "chargesMensuelles": 90},
                "biens": [T3_TRAVAUX, T4_TRAVAUX],
                "hypotheses": hypotheses_achat(33),
                "retraite": retraite(48, 63, 18, "capital-preserve", 3100),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": [demenager(2034, 1350, 120)]},
                    revendre_et_racheter("Revendre et racheter plus grand", T3_TRAVAUX, T4_TRAVAUX, 2034, 40000, "assurance-vie", ASSURANCES_COUPLE["assurances"]),
                    garder_et_racheter("Garder et louer son logement, acheter plus grand", T3_TRAVAUX, T4_TRAVAUX, 2034, 40000, 950, "assurance-vie", ASSURANCES_COUPLE["assurances"]),
                ],
            },
        ),
        "chaines/infaisables.json": cas_simulation(
            "Scénarios chaînés infaisables : second prêt au-delà de 35% à cause du premier, produit de revente insuffisant après une baisse des prix",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1900, epargne=30000, precaution=5000), "revenusMensuels": [4000]},
                "logement": LOGEMENT,
                "biens": [T3, STUDIO, T4],
                "hypotheses": hypotheses_achat(8, baisse={0: -0.093, 1: -0.093}),
                "scenarios": [
                    {
                        "nom": "Second prêt au-delà de 35%",
                        "enveloppe": "assurance-vie",
                        "evenements": [acheter(T3, 25000), acheter_plus_tard(STUDIO, 2030, duree=240, taux=0.035), louer(STUDIO, 650, annee=2030)],
                    },
                    {
                        "nom": "Produit de revente insuffisant",
                        "enveloppe": "assurance-vie",
                        "evenements": [acheter(T3, 25000), revendre(2029, T3), acheter_plus_tard(T4, 2029)],
                    },
                ],
            },
        ),

        "travaux/residence-principale-retraite.json": cas_simulation(
            "Personne seule de 45 ans : résidence principale de 65 m² aux gros travaux de 1625€ par an, achetée en 2027 ou en 2030, retraite à 60 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [T3_TRAVAUX],
                "hypotheses": hypotheses_achat(30),
                "retraite": retraite(45, 60, 15, "rente", 1700),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    {"nom": "Acheter et y vivre", "enveloppe": "assurance-vie", "evenements": [acheter(T3_TRAVAUX, 40000)]},
                    {"nom": "Louer puis acheter en 2030", "enveloppe": "assurance-vie", "evenements": [acheter_plus_tard(T3_TRAVAUX, 2030)]},
                ],
            },
        ),
        "travaux/nu-reel-deficit.json": cas_simulation(
            "Personne seule, T2 ancien loué nu aux gros travaux de 2700€ par an : déficit foncier imputé sur le revenu global, retraite à 55 ans",
            {
                "anneeDepart": 2027,
                "menage": {**menage(tranche=0.41, budget=2600, epargne=60000), "revenusMensuels": [5000]},
                "logement": LOGEMENT,
                "biens": [ANCIEN_TRAVAUX],
                "hypotheses": hypotheses_achat(30),
                "retraite": retraite(40, 55, 15, "capital-preserve", 1600),
                "scenarios": [
                    locatif("T2 ancien au réel", ANCIEN_TRAVAUX, 25000, 760, regime="reel-foncier"),
                    locatif("T2 ancien au régime le plus avantageux", ANCIEN_TRAVAUX, 25000, 760, enveloppe="compte-titres"),
                ],
            },
        ),
        "travaux/micro-foncier.json": cas_simulation(
            "Personne seule, studio loué nu au micro-foncier, avec ou sans gros travaux : même impôt foncier, gros travaux payés sur les placements",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO_TRAVAUX, STUDIO_SANS_TRAVAUX],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    locatif("Studio de 30 m² au micro-foncier", STUDIO_TRAVAUX, 20000, 680, regime="micro-foncier"),
                    locatif("Studio sans gros travaux au micro-foncier", STUDIO_SANS_TRAVAUX, 20000, 680, regime="micro-foncier"),
                ],
            },
        ),
        "travaux/lmnp-reel-tranches.json": cas_simulation(
            "Personne seule, studio meublé aux gros travaux de 750€ par an immobilisés par tranches, amortis à 2,5% ou 1,5% (meublé de tourisme) dans le plafond ; revente de 1 à 25 ans",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO_TRAVAUX],
                "hypotheses": hypotheses_achat(25, immobilier=0.03),
                "scenarios": [
                    meuble("Studio meublé au LMNP réel", [(STUDIO_TRAVAUX, 20000, 750, None, None, meublee(4000, 7, 0.1))], regime="lmnp-reel"),
                    meuble("Studio meublé de tourisme au LMNP réel", [(STUDIO_TRAVAUX, 20000, 900, None, {"vacance": 0.3, "gestion": 0.2}, meublee(4000, 5, 0.1, tourisme=True))], regime="lmnp-reel", enveloppe="compte-titres"),
                    meuble("Studio meublé au micro-BIC", [(STUDIO_TRAVAUX, 20000, 750, None, None, meublee(4000, 7, 0.1))], regime="micro-bic", enveloppe="assurance-vie"),
                ],
            },
        ),
        "travaux/nu-et-meuble.json": cas_simulation(
            "Couple de 50 ans : studio loué nu et T2 meublé, tous deux aux gros travaux, revenus fonciers et BIC imposés séparément ; retraite en 2039, gros travaux retranchés des loyers nets",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_TROIS_BIENS,
                "logement": {"loyerMensuel": 1400, "chargesMensuelles": 120},
                "biens": [STUDIO_TRAVAUX, T2_MEUBLE_TRAVAUX],
                "hypotheses": hypotheses_achat(27),
                "retraite": retraite(50, 62, 15, "rente", 3400),
                "scenarios": [
                    {
                        "nom": nom,
                        "enveloppe": "pea",
                        "evenements": [
                            {**acheter(STUDIO_TRAVAUX, 20000), **PRET_20_ANS},
                            louer(STUDIO_TRAVAUX, 680, regime=foncier),
                            {**acheter(T2_MEUBLE_TRAVAUX, 35000), **PRET_20_ANS},
                            louer_meuble(T2_MEUBLE_TRAVAUX, 1050, meublee(6000, 7, 0.15), recuperables=900, regime=bic),
                        ],
                    }
                    for nom, foncier, bic in (
                        ("Studio nu au réel, T2 meublé au LMNP réel", "reel-foncier", "lmnp-reel"),
                        ("Studio nu au micro-foncier, T2 meublé au micro-BIC", "micro-foncier", "micro-bic"),
                        ("Studio et T2 au régime le plus avantageux", None, None),
                    )
                ],
            },
        ),

        "cfe/seuil-de-5000-euros.json": cas_simulation(
            "Personne seule, studio meublé, cotisation foncière de 170€ : recettes sous 5000€ jusqu'en 2028 et au-dessus en 2029 par indexation, cotisation due à partir de 2031 (recettes de l'avant-dernière année) ; jamais due sous le seuil ; due dès 2028 au-dessus",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [PETIT],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    meuble(f"{nom}, {libelle}", [(PETIT, 20000, loyer, None, {"recuperables": 300}, meublee(3000, 7, 0.1, cfe=170))], regime=regime)
                    for nom, loyer in (("Seuil dépassé en 2029", 397), ("Toujours sous le seuil", 300), ("Toujours au-dessus du seuil", 500))
                    for libelle, regime in (("LMNP réel", "lmnp-reel"), ("micro-BIC", "micro-bic"))
                ],
            },
        ),
        "cfe/recettes-egales-au-seuil.json": cas_simulation(
            "Recettes meublées de 5000€ exactement chaque année, sans inflation : la cotisation foncière n'est jamais due",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [PETIT],
                "hypotheses": hypotheses_achat(4, inflation=0.0, loyers=0.0),
                "scenarios": [
                    meuble("Petit appartement au micro-BIC", [(PETIT, 20000, 400, None, {"recuperables": 200, "vacance": 0.0}, meublee(3000, 7, 0.1, cfe=170))], regime="micro-bic"),
                ],
            },
        ),
        "cfe/reel-et-micro-bic-retraite.json": cas_simulation(
            "Couple de 55 ans, studio meublé dont le résultat réel est imposable, cotisation foncière de 325€ : nulle l'année de création, indexée sur les prix, déduite au réel et non au micro-BIC, retranchée des loyers nets à la retraite, comptée dans les impôts payés",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=3600, epargne=80000, precaution=20000), "revenusMensuels": [3800, 3200]},
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(16),
                "retraite": retraite(55, 62, 9, "rente", 2400),
                "scenarios": [
                    meuble("Studio meublé au LMNP réel", [(STUDIO, 40000, 1100, PRET_20_ANS, None, meublee(4000, 7, 0.1, cfe=325))], regime="lmnp-reel"),
                    meuble("Studio meublé au micro-BIC", [(STUDIO, 40000, 1100, PRET_20_ANS, None, meublee(4000, 7, 0.1, cfe=325))], regime="micro-bic", enveloppe="assurance-vie"),
                ],
            },
        ),
        "cfe/regime-par-defaut.json": cas_simulation(
            "Personne seule, studio portant les données du meublé sur 20 ans : sans cotisation foncière le LMNP réel est retenu par défaut, avec 325€ par an la location nue au réel l'emporte",
            {
                "anneeDepart": 2027,
                "menage": menage_acheteur(),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(20),
                "scenarios": [
                    meuble("Studio au régime le plus avantageux, cotisation foncière nulle", [(STUDIO, 20000, 700, None, None, meublee(4000, 7, 0.1))]),
                    meuble("Studio au régime le plus avantageux, cotisation foncière de 325€", [(STUDIO, 20000, 700, None, None, meublee(4000, 7, 0.1, cfe=325))]),
                    meuble("Studio meublé au LMNP réel, cotisation foncière de 325€", [(STUDIO, 20000, 700, None, None, meublee(4000, 7, 0.1, cfe=325))], regime="lmnp-reel"),
                ],
            },
        ),
        "cfe/plusieurs-meubles.json": cas_simulation(
            "Couple, deux meublés : loués à l'année, seule la cotisation du bien aux plus fortes recettes est due ; un meublé de tourisme doit la sienne en plus de celle du bien principal ; les recettes des deux biens s'additionnent pour le seuil de 5000€",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_TROIS_BIENS,
                "logement": {"loyerMensuel": 1400, "chargesMensuelles": 120},
                "biens": [STUDIO, T2_MEUBLE, PETIT],
                "hypotheses": hypotheses_achat(6),
                "scenarios": [
                    meuble(
                        "Studio et T2 loués à l'année",
                        [(STUDIO, 20000, 700, PRET_20_ANS, None, meublee(cfe=400)), (T2_MEUBLE, 35000, 1050, PRET_20_ANS, None, meublee(cfe=310))],
                        regime="lmnp-reel",
                    ),
                    meuble(
                        "Studio de tourisme, T2 loué à l'année et principal",
                        [(STUDIO, 20000, 700, PRET_20_ANS, None, meublee(cfe=400, tourisme=True)), (T2_MEUBLE, 35000, 1050, PRET_20_ANS, None, meublee(cfe=310))],
                        regime="lmnp-reel",
                    ),
                    meuble(
                        "T2 de tourisme et principal, studio loué à l'année",
                        [(STUDIO, 20000, 700, PRET_20_ANS, None, meublee(cfe=400)), (T2_MEUBLE, 35000, 1050, PRET_20_ANS, None, meublee(cfe=310, tourisme=True))],
                        regime="micro-bic",
                    ),
                    meuble(
                        "Deux biens chacun sous 5000€ de recettes",
                        [(PETIT, 20000, 300, PRET_20_ANS, {"recuperables": 300}, meublee(cfe=170)), (STUDIO, 20000, 310, PRET_20_ANS, None, meublee(cfe=325))],
                        regime="micro-bic",
                    ),
                ],
            },
        ),

        "precaution/option-desactivee.json": cas_simulation(
            "Option désactivée : l'épargne de précaution reste sur les livrets, un apport au-delà de l'épargne disponible est refusé",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(utilisable=False),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [
                    scenario_achat("Apport de 35000€", acheter(T3, 35000)),
                    scenario_achat("Apport de 41000€", acheter(T3, 41000)),
                    scenario_achat("Achat différé", acheter_plus_tard(T3, 2029)),
                ],
            },
        ),
        "precaution/apport-tout-juste-suffisant.json": cas_simulation(
            "Option activée, apport de 35000€ égal à l'épargne disponible : rien n'est prélevé sur l'épargne de précaution",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(4),
                "scenarios": [scenario_achat("Rester locataire"), scenario_achat("Acheter et y vivre", acheter(T3, 35000))],
            },
        ),
        "precaution/manque-partiel.json": cas_simulation(
            "Apport de 41000€ pour 35000€ d'épargne disponible : 6000€ prélevés, reconstitués avant tout placement, dans les trois enveloppes",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(10),
                "scenarios": [scenario_achat(f"Acheter en {enveloppe}", acheter(T3, 41000), enveloppe=enveloppe) for enveloppe in ("pea", "assurance-vie", "compte-titres")],
            },
        ),
        "precaution/manque-superieur.json": cas_simulation(
            "Manque supérieur à l'épargne de précaution : le montant à corriger est ce qui manque une fois l'épargne de précaution comptée, au départ, pour le mobilier et pour un achat différé",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=16000, precaution=9000, budget=1100),
                "logement": LOGEMENT,
                "biens": [T3, T4, STUDIO],
                "hypotheses": hypotheses_achat(6),
                "scenarios": [
                    scenario_achat("Apport de 24000€", acheter(T3, 24000)),
                    meuble("Studio meublé, mobilier au-delà de l'épargne", [(STUDIO, 15500, 700, None, None, meublee(4000))], regime="micro-bic"),
                    scenario_achat("Louer puis acheter en 2028", acheter_plus_tard(T4, 2028)),
                ],
            },
        ),
        "precaution/achat-differe.json": cas_simulation(
            "Achat en 2029 : seuls les frais de notaire et de garantie que l'épargne ne couvre pas sont prélevés, puis reconstitués ; en 2031 l'épargne suffit et rien n'est prélevé",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=16000, precaution=12000, budget=1600),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(12),
                "retraite": retraite(55, 64, 3, "rente", 1700),
                "scenarios": [
                    scenario_achat("Louer puis acheter en 2029", acheter_plus_tard(T3, 2029), enveloppe="assurance-vie"),
                    scenario_achat("Louer puis acheter en 2031", acheter_plus_tard(T3, 2031), enveloppe="assurance-vie"),
                ],
            },
        ),
        "precaution/bien-locatif.json": cas_simulation(
            "Bien locatif : l'épargne de précaution complète l'apport d'un studio nu, l'apport et le mobilier d'un studio meublé ; au régime le plus avantageux, seul le régime retenu décide du mobilier à payer",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=30000, precaution=12000, budget=1500),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    locatif("Studio nu", STUDIO, 23000, 650),
                    meuble("Studio meublé", [(STUDIO, 20000, 750, None, None, meublee(5000))], regime="lmnp-reel"),
                    meuble("Studio au régime le plus avantageux", [(STUDIO, 16000, 750, None, None, meublee(5000))]),
                ],
            },
        ),
        "precaution/bien-locatif-differe.json": cas_simulation(
            "Achat locatif en 2028 : frais non couverts par l'épargne prélevés sur l'épargne de précaution",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=16000, precaution=12000, budget=1700),
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [{"nom": "Studio en 2028", "enveloppe": "pea", "evenements": [acheter_plus_tard(STUDIO, 2028, duree=240, garantie=1800, formalites=1000), louer(STUDIO, 650, annee=2028)]}],
            },
        ),
        "precaution/deux-achats-rapproches.json": cas_simulation(
            "Résidence principale en 2027 puis studio loué en 2028, avant la fin de la reconstitution : les deux prélèvements se reconstituent dans l'ordre des achats ; deux studios achetés la même année",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=60000, precaution=30000, budget=1900, revenu=6500),
                "logement": LOGEMENT,
                "biens": [T3, STUDIO, PETIT],
                "hypotheses": hypotheses_achat(9),
                "scenarios": [
                    {"nom": "Résidence principale puis locatif", "enveloppe": "pea", "evenements": [acheter(T3, 42000), acheter_plus_tard(STUDIO, 2028, garantie=1800, formalites=1000), louer(STUDIO, 650, annee=2028)]},
                    {"nom": "Deux biens loués au départ", "enveloppe": "pea", "evenements": [acheter(STUDIO, 25000), louer(STUDIO, 650), acheter(PETIT, 14000), louer(PETIT, 420, recuperables=200)]},
                ],
            },
        ),
        "precaution/revente-avant-reconstitution.json": cas_simulation(
            "Revente en 2029 avant la fin de la reconstitution : le produit net reconstitue l'épargne de précaution avant d'être placé ; s'il finance un rachat, il sert d'abord d'apport",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=60000, precaution=30000, budget=1650, revenu=6500),
                "logement": LOGEMENT,
                "biens": [T3, T3_AILLEURS],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    scenario_achat("Revendre puis louer", acheter(T3, 55000), revendre(2029, T3), demenager(2029, 900, 80)),
                    revendre_et_racheter("Revendre et racheter", T3, T3_AILLEURS, 2029, 55000),
                ],
            },
        ),
        "precaution/reconstitution-impossible.json": cas_simulation(
            "Le budget ne laisse presque rien après l'achat : l'épargne de précaution n'est pas reconstituée à la retraite, le scénario reste faisable et rien n'est placé ; un budget trop court pour le logement reste refusé",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=60000, precaution=30000, budget=1310),
                "logement": LOGEMENT,
                "biens": [T3, CHARGES_LOURDES],
                "hypotheses": hypotheses_achat(9),
                "retraite": retraite(58, 64, 3, "capital-preserve", 1600),
                "scenarios": [
                    scenario_achat("Acheter et y vivre", acheter(T3, 55000), enveloppe="assurance-vie"),
                    scenario_achat("Acheter un bien aux charges lourdes", acheter(CHARGES_LOURDES, 55000), enveloppe="assurance-vie"),
                ],
            },
        ),

        "retraite/deficit-couvert-capital-preserve.json": cas_simulation(
            "Capital préservé, pension inférieure au loyer, krach de 40% la troisième année de retraite : le retrait du mode ne suffit pas, les placements complètent chaque année",
            {
                "anneeDepart": 2027,
                "menage": menage(budget=2300, epargne=90000),
                "logement": LOGEMENT,
                "hypotheses": hypotheses(20, rendement=0.055, krach={10: -0.4}),
                "retraite": retraite(56, 64, 12, "capital-preserve", 700),
                "scenarios": trois_enveloppes(),
            },
        ),
        "retraite/deficit-couvert-rente.json": cas_simulation(
            "Rente, loyers deux fois plus rapides que l'inflation : la rente couvre le loyer au début de la retraite, puis un déficit pris sur les placements réduit celle des années suivantes, livrets entamés la dernière année",
            {
                "anneeDepart": 2027,
                "menage": menage(budget=1900, epargne=70000, precaution=30000),
                "logement": LOGEMENT,
                "hypotheses": hypotheses(23, loyers=0.04),
                "retraite": retraite(54, 64, 13, "rente", 300),
                "scenarios": trois_enveloppes(),
            },
        ),
        "retraite/deficit-entame-les-livrets.json": cas_simulation(
            "Placements épuisés par le déficit la dernière année de retraite et livrets entamés sans que l'épargne de précaution soit déclarée utilisable ; le propriétaire sans prêt n'a pas de déficit",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1200, epargne=110000, precaution=34000), "revenusMensuels": [2600]},
                "logement": LOGEMENT,
                "biens": [PETIT],
                "hypotheses": hypotheses_achat(12),
                "retraite": retraite(58, 64, 6, "capital-preserve", 100),
                "scenarios": [
                    *trois_enveloppes([demenager(2033, 1700, 100)]),
                    scenario_achat("Acheter et y vivre", acheter(PETIT, 60000, duree=60), enveloppe="assurance-vie"),
                ],
            },
        ),
        "retraite/deficit-non-finance.json": cas_simulation(
            "Pension trop faible : placements et livrets épuisés avant la fin de la retraite pour un locataire, un propriétaire dont le prêt court, un achat différé et un bien locatif",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=1900, epargne=45000), "revenusMensuels": [4500]},
                "logement": LOGEMENT,
                "biens": [T3, STUDIO],
                "hypotheses": hypotheses_achat(26),
                "retraite": retraite(58, 64, 20, "rente", 300),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    scenario_achat("Acheter et y vivre", acheter(T3, 25000), enveloppe="assurance-vie"),
                    scenario_achat("Louer puis acheter", acheter_plus_tard(T3, 2030, **GARANTIE_PROPOSEE), enveloppe="compte-titres"),
                    locatif("Locataire et studio loué nu", STUDIO, 20000, 650, enveloppe="assurance-vie"),
                ],
            },
        ),
        **{
            f"retraite/deficit-temporaire-{mode}.json": cas_simulation(
                nom,
                {
                    "anneeDepart": 2027,
                    "menage": {**menage(budget=1800, epargne=60000, precaution=15000), "revenusMensuels": [4500]},
                    "logement": LOGEMENT,
                    "biens": [T3],
                    "hypotheses": hypotheses_achat(30),
                    "retraite": retraite(47, 62, 15, mode, 450),
                    "scenarios": [
                        scenario_achat(f"Acheter et y vivre en {libelle}", acheter(T3, 40000, duree=228), enveloppe=enveloppe)
                        for libelle, enveloppe in (("PEA", "pea"), ("assurance vie", "assurance-vie"), ("compte-titres", "compte-titres"))
                    ],
                },
            )
            for mode, nom in (
                ("rente", "Prêt en cours les quatre premières années d'une retraite en rente : déficit temporaire, puis excédent dépensé"),
                ("capital-preserve", "Prêt en cours les quatre premières années d'une retraite en capital préservé : déficit temporaire, capital ensuite préservé à son niveau réduit"),
            )
        },
        "retraite/deficit-loyers-nets-negatifs.json": cas_simulation(
            "Studio loué dont le prêt court pendant la retraite : loyers nets négatifs, déficit pris sur les placements au régime le plus avantageux comme au réel",
            {
                "anneeDepart": 2027,
                "menage": {**menage(budget=2300, epargne=70000), "revenusMensuels": [4500]},
                "logement": LOGEMENT,
                "biens": [STUDIO],
                "hypotheses": hypotheses_achat(24),
                "retraite": retraite(54, 64, 14, "capital-preserve", 1000),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "assurance-vie", "evenements": []},
                    locatif("Studio au régime le plus avantageux", STUDIO, 20000, 560, enveloppe="assurance-vie", achat={"dureeMois": 180}),
                    locatif("Studio au réel", STUDIO, 20000, 560, enveloppe="pea", regime="reel-foncier", achat={"dureeMois": 180}),
                ],
            },
        ),
        "chaines/garantie-du-second-emprunt.json": cas_simulation(
            "Règle de garantie de 650€ + 1% appliquée au second emprunt : bien plus grand que le premier, bien plus petit, puis second achat au comptant",
            {
                "anneeDepart": 2027,
                "menage": {**menage(personnes=2, budget=3600, epargne=290000, precaution=20000), "revenusMensuels": [4800, 4200]},
                "logement": {"loyerMensuel": 1100, "chargesMensuelles": 90},
                "biens": [T3, GRANDE_MAISON, MAISON, PETIT],
                "hypotheses": hypotheses_achat(10),
                "scenarios": [
                    {
                        "nom": nom,
                        "enveloppe": "assurance-vie",
                        "evenements": [
                            acheter(T3, apport, garantie=garantie, assurances=ASSURANCES_COUPLE["assurances"]),
                            revendre(2031, T3),
                            acheter_plus_tard(suivant, 2031, duree=240, assurances=ASSURANCES_COUPLE["assurances"], **GARANTIE_PROPOSEE),
                        ],
                    }
                    for nom, apport, garantie, suivant in (
                        ("Petit emprunt puis grand emprunt", 240000, 700, GRANDE_MAISON),
                        ("Grand emprunt puis petit emprunt", 40000, 2750, MAISON),
                        ("Grand emprunt puis achat comptant", 40000, 2750, PETIT),
                    )
                ],
            },
        ),
        "demenagement/garantie-de-l-emprunt-differe.json": cas_simulation(
            "Règle de garantie de 650€ + 1% pour un premier achat différé : emprunt inférieur au prix, puis emprunt égal au prix grâce à l'épargne de précaution",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=27000, precaution=15000, budget=1600, revenu=5000),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(8),
                "scenarios": [
                    scenario_achat(f"Louer puis acheter en {annee}", acheter_plus_tard(T3, annee, **GARANTIE_PROPOSEE))
                    for annee in (2031, 2028)
                ],
            },
        ),
        "chaines/investir-avant-d-habiter-retraite.json": cas_simulation(
            "Couple de 48 ans, PEA, sans déménagement : studio loué en 2027, résidence principale achetée en 2030 et habitée jusqu'à la fin de la retraite, prêt de la résidence en cours au départ à la retraite en 2042",
            {
                "anneeDepart": 2027,
                "menage": MENAGE_CHAINE,
                "logement": {"loyerMensuel": 1300, "chargesMensuelles": 110},
                "biens": [STUDIO, T3],
                "hypotheses": hypotheses_achat(35),
                "retraite": retraite(48, 63, 20, "rente", 2600),
                "scenarios": [
                    {"nom": "Rester locataire", "enveloppe": "pea", "evenements": []},
                    *[
                        {
                            "nom": nom,
                            "enveloppe": "pea",
                            "evenements": [
                                {**acheter(STUDIO, 20000, duree=240, taux=0.033, garantie=1800, formalites=1000), **ASSURANCES_COUPLE},
                                location,
                                acheter_plus_tard(T3, 2030, assurances=ASSURANCES_COUPLE["assurances"], **GARANTIE_PROPOSEE),
                            ],
                        }
                        for nom, location in (
                            ("Investir avant d'habiter au régime le plus avantageux", louer_meuble(STUDIO, 700, meublee(5000, 7, 0.1), recuperables=500)),
                            ("Investir avant d'habiter au réel foncier", louer(STUDIO, 650, recuperables=500, regime="reel-foncier")),
                        )
                    ],
                ],
            },
        ),
        "precaution/deficit-a-la-retraite.json": cas_simulation(
            "Épargne de précaution prélevée pour l'apport et non reconstituée à la retraite : le déficit prend le solde des livrets, sans changer le montant prélevé pour l'achat",
            {
                "anneeDepart": 2027,
                "menage": menage_precaution(epargne=60000, precaution=34000, budget=1330),
                "logement": LOGEMENT,
                "biens": [T3],
                "hypotheses": hypotheses_achat(9),
                "retraite": retraite(58, 64, 3, "rente", 1000),
                "scenarios": [scenario_achat("Acheter et y vivre", acheter(T3, 55000), enveloppe="assurance-vie")],
            },
        ),

        "pret/mensualite-25-ans.json": cas_mensualite("Mensualité de 200000€ sur 25 ans à 3.5%", "200000", "0.035", 300),
        "pret/mensualite-taux-nul.json": cas_mensualite("Mensualité de 150000€ sur 20 ans à 0%", "150000", "0", 240),
        "pret/mensualite-courte.json": cas_mensualite("Mensualité de 87350€ sur 7 ans à 4.15%", "87350", "0.0415", 84),
    }
