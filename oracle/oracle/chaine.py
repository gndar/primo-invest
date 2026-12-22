from decimal import Decimal
from itertools import product

from oracle.achat import DOUZE, DUREE_MAX_MOIS, EchecFinancement, apport_differe, endettement_excessif, endettement_refuse, frais_notaire, indemnites, infaisable, taux_endettement_de, valider_garantie
from oracle.demenagement import ANS_PEA_AVANT_RETRAITE, annee_retraite
from oracle.locataire import Placements, SaisieInvalide, UN, ZERO, au_centime, impot_liquidation, produit
from oracle.locatif import FORFAIT_LOCAL, PONDERATION_LOYERS, REGIMES, Foncier, frais_notaire_locatif, impot_plus_value
from oracle.meuble import MAX_BIENS, REGIMES_MEUBLES, SEUIL_LMP, Amortissement, Bic, Cfe, StatutLmp, pension_retenue, salaires_retenus, valider_meublee
from oracle.precaution import EpargnePrecaution
from oracle.pret import mensualite
from oracle.retraite import DeficitRetraiteNonFinance, annees_activite, vivre_retraite

TYPES = ("acheter", "mettre-en-location", "demenager", "revendre")
RANG_REGIME = {"micro-foncier": 0, "reel-foncier": 1, "micro-bic": 2, "lmnp-reel": 3}
REGIMES_REELS = ("reel-foncier", "lmnp-reel")


def est_chaine(scenario: dict) -> bool:
    types = [e["type"] for e in scenario["evenements"]]
    return "mettre-en-location" in types or "revendre" in types or types.count("acheter") > 1


def valider_location(location: dict, bien: dict) -> None:
    if not ZERO <= location["vacance"] < UN or not ZERO <= location["gestion"] < UN:
        raise SaisieInvalide("vacance ou gestion hors de [0, 1[")
    if not ZERO <= location["chargesRecuperables"] <= bien["copropriete"]:
        raise SaisieInvalide("charges récupérables hors de [0, copropriété]")
    if location["rotation"]["annees"] < 1:
        raise SaisieInvalide("durée de bail inférieure à un an")
    if location.get("regime") not in (None, *REGIMES, *REGIMES_MEUBLES):
        raise SaisieInvalide("régime inconnu")
    if location.get("regime") in REGIMES_MEUBLES and "meublee" not in location:
        raise SaisieInvalide("régime meublé sans les données du meublé")


def valider_chaine(entree: dict, scenario: dict) -> dict:
    depart = entree["anneeDepart"]
    fin = depart + len(entree["hypotheses"])
    retraite = annee_retraite(entree)
    evenements = scenario["evenements"]
    for e in evenements:
        if e["type"] not in TYPES:
            raise SaisieInvalide(f"événement inconnu : {e['type']}")
        if not depart <= e["annee"] < fin:
            raise SaisieInvalide(f"événement hors de la période : {e['annee']}")
    menage = entree["menage"]
    if len(menage.get("revenusMensuels", [])) != menage["personnes"]:
        raise SaisieInvalide("un revenu par personne du ménage")
    if any("haussePrixImmobilier" not in h for h in entree["hypotheses"]):
        raise SaisieInvalide("hausse des prix immobiliers manquante")
    biens = {b["nom"]: b for b in entree.get("biens", [])}

    achats = [e for e in evenements if e["type"] == "acheter"]
    if not achats:
        raise SaisieInvalide("aucun achat")
    annees_achat: dict[str, int] = {}
    for achat in achats:
        if achat["bien"] not in biens:
            raise SaisieInvalide(f"bien inconnu : {achat['bien']}")
        if achat["bien"] in annees_achat:
            raise SaisieInvalide("bien acheté deux fois")
        annees_achat[achat["bien"]] = achat["annee"]
        differe = achat["annee"] > depart
        if differe and "apport" in achat:
            raise SaisieInvalide("apport saisi pour un achat différé")
        if not differe and "apport" not in achat:
            raise SaisieInvalide("apport manquant pour un achat l'année de départ")
        valider_garantie(achat, differe)
        if retraite is not None and achat["annee"] >= retraite:
            raise SaisieInvalide("achat pendant la retraite")
        if len(achat["assurances"]) != menage["personnes"]:
            raise SaisieInvalide("une assurance emprunteur par personne du ménage")
        for assurance in achat["assurances"]:
            if not ZERO <= assurance["quotite"] <= UN:
                raise SaisieInvalide("quotité hors de [0, 1]")
    differes = sorted(a["annee"] for a in achats if a["annee"] > depart)
    if len(set(differes)) != len(differes):
        raise SaisieInvalide("deux achats différés la même année")

    locations: dict[str, dict] = {}
    for e in evenements:
        if e["type"] != "mettre-en-location":
            continue
        nom = e["bien"]
        if nom not in annees_achat:
            raise SaisieInvalide("mise en location d'un bien non acheté")
        if nom in locations:
            raise SaisieInvalide("une seule mise en location par bien")
        if e["annee"] < annees_achat[nom]:
            raise SaisieInvalide("mise en location avant l'achat")
        if "meublee" in e:
            if annees_achat[nom] != depart or e["annee"] != depart:
                raise SaisieInvalide("location meublée d'un autre bien qu'un bien acheté et loué l'année de départ")
            valider_meublee(e["meublee"])
        valider_location(e, biens[nom])
        locations[nom] = e
    forces = {l["regime"] for l in locations.values() if "regime" in l}
    if len(forces & set(REGIMES)) > 1 or len(forces & set(REGIMES_MEUBLES)) > 1:
        raise SaisieInvalide("deux régimes forcés différents dans la même catégorie")
    residences = {nom for nom, annee in annees_achat.items() if nom not in locations or locations[nom]["annee"] != annee}
    if len(annees_achat) - len(residences) > MAX_BIENS:
        raise SaisieInvalide("plus de trois biens locatifs")

    retours: dict[str, int] = {}
    demenagements: list[dict] = []
    reventes: dict[str, int] = {}
    for e in evenements:
        if e["type"] == "demenager" and "bien" in e:
            if e["bien"] not in annees_achat:
                raise SaisieInvalide("retour vers un bien non acheté")
            if e["bien"] in retours:
                raise SaisieInvalide("un seul retour par bien")
            retours[e["bien"]] = e["annee"]
        elif e["type"] == "demenager":
            demenagements.append(e)
        elif e["type"] == "revendre":
            nom = e["bien"]
            if nom not in annees_achat:
                raise SaisieInvalide("revente d'un bien non acheté")
            if nom in reventes:
                raise SaisieInvalide("bien déjà revendu")
            if e["annee"] <= annees_achat[nom]:
                raise SaisieInvalide("revente l'année de l'achat ou avant")
            if retraite is not None and e["annee"] >= retraite:
                raise SaisieInvalide("revente pendant la retraite")
            reventes[nom] = e["annee"]
    for e in evenements:
        nom = e.get("bien")
        if e["type"] != "revendre" and nom in reventes and e["annee"] >= reventes[nom]:
            raise SaisieInvalide("événement concernant un bien revendu après sa revente")
    annees_demenagement = [e["annee"] for e in demenagements] + list(retours.values())
    if len(set(annees_demenagement)) != len(annees_demenagement):
        raise SaisieInvalide("deux déménagements la même année")
    if any(y in differes for y in annees_demenagement):
        raise SaisieInvalide("déménagement l'année d'un achat différé")

    def loue(nom: str, y: int) -> bool:
        if nom not in locations or locations[nom]["annee"] > y:
            return False
        return (nom not in retours or y < retours[nom]) and (nom not in reventes or y < reventes[nom])

    occupe = None
    logement = entree["logement"]
    occupants: dict[int, str | None] = {}
    logements: dict[int, dict] = {}
    quittes: dict[int, str] = {}
    for y in range(depart, fin):
        for nom, r in reventes.items():
            if r != y:
                continue
            if loue(nom, y - 1):
                raise SaisieInvalide("revente d'un bien loué l'année précédente")
            rachat = any(a["annee"] == y and a["bien"] in residences and a["bien"] != nom for a in achats)
            if not rachat and not any(e["annee"] == y for e in demenagements):
                raise SaisieInvalide("revente non suivie d'un achat de résidence ou d'un déménagement la même année")
            if not rachat and any(a["annee"] > y and a["bien"] in residences for a in achats):
                raise SaisieInvalide("achat de résidence des années après une revente")
            if not rachat and retraite is not None and scenario["enveloppe"] == "pea" and retraite - y < ANS_PEA_AVANT_RETRAITE:
                raise SaisieInvalide("revente suivie d'une location moins de 5 ans avant la retraite en PEA")
            if occupe == nom:
                occupe = None
        for achat in achats:
            if achat["annee"] == y and achat["bien"] in residences:
                if occupe is not None:
                    if occupe not in locations or locations[occupe]["annee"] != y:
                        raise SaisieInvalide("achat de résidence pendant que le ménage occupe un autre bien ni revendu ni mis en location la même année")
                    quittes[y] = occupe
                occupe = achat["bien"]
        for nom, r in retours.items():
            if r != y:
                continue
            if not loue(nom, y - 1):
                raise SaisieInvalide("retour vers un bien qui n'est pas loué")
            if occupe is not None:
                raise SaisieInvalide("retour pendant que le ménage occupe un autre bien")
            occupe = nom
        for e in demenagements:
            if e["annee"] != y:
                continue
            if occupe is not None:
                if occupe not in locations or locations[occupe]["annee"] != y:
                    raise SaisieInvalide("propriétaire occupant qui déménage sans mettre sa résidence principale en location")
                quittes[y] = occupe
            occupe = None
            logement = e["logement"]
        occupants[y] = occupe
        logements[y] = logement
    for nom in residences:
        if nom not in locations:
            continue
        if quittes.get(locations[nom]["annee"]) != nom:
            raise SaisieInvalide("mise en location de la résidence principale sans déménagement ni achat d'une autre résidence la même année")
        if retraite is not None and locations[nom]["annee"] >= retraite:
            raise SaisieInvalide("mise en location de la résidence principale pendant la retraite")
        if retraite is not None and nom in retours and retours[nom] > retraite:
            raise SaisieInvalide("retour pendant la retraite")
    if retraite is not None and differes and scenario["enveloppe"] == "pea" and retraite - differes[-1] < ANS_PEA_AVANT_RETRAITE:
        raise SaisieInvalide("achat différé qui rouvre le PEA moins de 5 ans avant la retraite")

    ordre = [a for a in achats if a["annee"] == depart] + sorted((a for a in achats if a["annee"] > depart), key=lambda a: a["annee"])
    plan = []
    for achat in ordre:
        nom = achat["bien"]
        precedente = any(a["bien"] in residences and a["annee"] < achat["annee"] for a in achats)
        plan.append(
            {
                "achat": achat,
                "bien": biens[nom],
                "location": locations.get(nom),
                "residence": nom in residences,
                "majoree": nom in residences and precedente,
                "retour": retours.get(nom),
                "revente": reventes.get(nom),
            }
        )
    return {"biens": plan, "occupants": occupants, "logements": logements, "loue": bool(locations)}


def categories(location: dict) -> list[str]:
    regime = location.get("regime")
    if regime in REGIMES_MEUBLES:
        return ["meublee"]
    if regime in REGIMES or "meublee" not in location:
        return ["nue"]
    return ["nue", "meublee"]


def combinaisons(plan: dict) -> list[dict]:
    loues = [ligne for ligne in plan["biens"] if ligne["location"]]
    forces = {ligne["location"]["regime"] for ligne in loues if "regime" in ligne["location"]}
    fonciers = [r for r in REGIMES if r in forces] or list(REGIMES)
    bics = [r for r in REGIMES_MEUBLES if r in forces] or list(REGIMES_MEUBLES)
    resultat = []
    for choix in product(*(categories(ligne["location"]) for ligne in loues)):
        par_bien = {ligne["bien"]["nom"]: c for ligne, c in zip(loues, choix)}
        for foncier in fonciers if "nue" in choix else [None]:
            for bic in bics if "meublee" in choix else [None]:
                resultat.append({"categories": par_bien, "foncier": foncier, "bic": bic})
    return resultat


class Detenu:
    def __init__(self, ligne: dict, depart: int, categorie: str | None):
        self.categorie = categorie
        self.amortissement: Amortissement | None = None
        self.achat = ligne["achat"]
        self.bien = ligne["bien"]
        self.location = ligne["location"]
        self.residence = ligne["residence"]
        self.majoree = ligne["majoree"]
        self.retour = ligne["retour"]
        self.revente = ligne["revente"]
        self.nom = self.bien["nom"]
        self.annee = self.achat["annee"]
        self.rang = self.annee - depart
        self.mise_en_location = self.location["annee"] if self.location else None
        self.prix = self.bien["prix"]
        self.notaire = ZERO
        self.garantie = ZERO
        self.taux = self.achat["tauxAnnuel"]
        self.duree = 0
        self.m = ZERO
        self.assurance = ZERO
        self.crd = ZERO
        self.echeances = 0
        self.interets = ZERO
        self.assurance_annee = ZERO
        self.prelevement = ZERO
        self.faits: dict | None = None
        self.faits_location: dict | None = None
        self.faits_revente: dict | None = None
        self.origine_apport: dict | None = None

    def detenu(self, annee: int) -> bool:
        return self.annee <= annee and (self.revente is None or annee < self.revente)

    def loue(self, annee: int) -> bool:
        return (
            self.mise_en_location is not None
            and self.mise_en_location <= annee
            and (self.retour is None or annee < self.retour)
            and (self.revente is None or annee < self.revente)
        )

    def frais_notaire(self, prix: Decimal, formalites: Decimal) -> Decimal:
        if self.residence and not self.majoree:
            return frais_notaire(prix, formalites)
        return frais_notaire_locatif(prix, formalites, self.annee)

    def financer(self, prix: Decimal, indice: Decimal, disponible: Decimal, mobilisable: Decimal, charges: Decimal, revenus: Decimal) -> EchecFinancement | None:
        achat = self.achat
        notaire = self.frais_notaire(prix, achat["fraisFormalites"] * indice)
        garantie = achat.get("fraisGarantie", ZERO)
        prelevement = ZERO
        if "apport" in achat:
            apport = achat["apport"]
            if apport > prix + notaire + garantie:
                raise SaisieInvalide("apport supérieur au coût de l'achat")
            prelevement = max(ZERO, apport - disponible)
            if prelevement > mobilisable:
                return EchecFinancement("apport-superieur-a-l-epargne", {"montant": (prelevement - mobilisable) / indice})
            if apport < notaire + garantie:
                return EchecFinancement("apport-inferieur-aux-frais", {"montant": (notaire + garantie - apport) / indice})
        else:
            differe = apport_differe(achat["regleGarantie"], prix, notaire, indice, disponible, mobilisable)
            if isinstance(differe, EchecFinancement):
                return differe
            apport, garantie, prelevement = differe.apport, differe.garantie, differe.prelevement
        emprunt = prix + notaire + garantie - apport
        duree = achat["dureeMois"]
        if emprunt > 0:
            if duree > DUREE_MAX_MOIS:
                return EchecFinancement("duree-hcsf", {})
            m = mensualite(emprunt, self.taux, duree)
            assurance = emprunt * sum((a["taux"] * a["quotite"] for a in achat["assurances"]), ZERO) / DOUZE
            taux_endettement = taux_endettement_de(charges + m + assurance, revenus)
            if endettement_refuse(taux_endettement):
                return endettement_excessif(taux_endettement)
        else:
            duree, m, assurance, taux_endettement = 0, ZERO, ZERO, ZERO
        self.prelevement = prelevement
        self.prix, self.notaire, self.garantie = prix, notaire, garantie
        self.duree, self.m, self.assurance, self.crd = duree, m, assurance, emprunt
        self.faits = {
            "prix": prix,
            "fraisNotaire": notaire,
            "fraisGarantie": garantie,
            "apport": apport,
            "emprunt": emprunt,
            "mensualite": m,
            "assuranceMensuelle": assurance,
            "tauxEndettement": taux_endettement,
        }
        return None

    def meubler(self) -> Decimal:
        if self.categorie != "meublee":
            return ZERO
        self.amortissement = Amortissement(self.location["meublee"], self.prix, self.notaire)
        return self.amortissement.mobilier

    def deduits(self) -> Decimal:
        return self.amortissement.deduits_locaux if self.amortissement else ZERO

    def echeance_restante(self) -> bool:
        return self.echeances < self.duree

    def payer_mois(self) -> Decimal:
        if self.echeances >= self.duree:
            return ZERO
        self.interets += self.crd * self.taux / DOUZE
        self.assurance_annee += self.assurance
        self.echeances += 1
        self.crd = ZERO if self.echeances == self.duree else self.crd * (UN + self.taux / DOUZE) - self.m
        return self.m + self.assurance

    def valeur(self, hypotheses: list[dict], i: int) -> Decimal:
        return self.prix * produit([x["haussePrixImmobilier"] for x in hypotheses[self.rang : i + 1]])

    def gros_travaux(self, annee: int, hypotheses: list[dict], depart: int) -> Decimal:
        if not self.detenu(annee):
            return ZERO
        return self.bien["grosTravaux"] * produit([x["inflation"] for x in hypotheses[: annee - depart]])

    def charges_occupant(self) -> Decimal:
        b = self.bien
        return b["taxeFonciere"] + b["copropriete"] + b["entretien"] + b["assuranceHabitation"]

    def flux(self, annee: int, inflation_passee: Decimal, loyers_passes: Decimal) -> tuple[Decimal, Decimal, Decimal, Decimal, Decimal]:
        location, bien = self.location, self.bien
        vacance = location["vacance"]
        encaisse = location["loyerMensuel"] * loyers_passes * (UN - vacance)
        recuperees = location["chargesRecuperables"] * inflation_passee * (UN - vacance) / DOUZE
        gestion = location["gestion"] * encaisse
        charges = (bien["taxeFonciere"] + bien["copropriete"] + bien["entretien"] + location["assuranceProprietaire"]) * inflation_passee
        rotation = location["rotation"]
        relocation = rotation["frais"] * inflation_passee if (annee - self.mise_en_location + 1) % rotation["annees"] == 0 else ZERO
        return encaisse, recuperees, gestion, charges, relocation


def simuler_chaine(entree: dict, scenario: dict) -> dict:
    plan = valider_chaine(entree, scenario)
    resultats = sorted(((simplicite(plan, c), simuler_combinaison(entree, scenario, plan, c)) for c in combinaisons(plan)), key=lambda paire: paire[0])
    faisables = [r for _, r in resultats if r["faisable"]]
    if not faisables:
        return resultats[0][1]
    return max(faisables, key=valeur)


def simplicite(plan: dict, combinaison: dict) -> tuple:
    regimes = [combinaison["foncier"] if combinaison["categories"][ligne["bien"]["nom"]] == "nue" else combinaison["bic"] for ligne in plan["biens"] if ligne["location"]]
    reels = sum(1 for r in regimes if r in REGIMES_REELS)
    meubles = sum(1 for r in regimes if r in REGIMES_MEUBLES)
    return reels, meubles, tuple(RANG_REGIME[r] for r in regimes)


def valeur(resultat: dict) -> Decimal:
    retraite = resultat["retraite"]
    revenus = sum((DOUZE * p["resteAVivre"] for p in retraite["trajectoire"]), ZERO) if retraite else ZERO
    return au_centime(resultat["trajectoire"][-1]["constants"]["netLiquidable"] + revenus)


def simuler_combinaison(entree: dict, scenario: dict, plan: dict, combinaison: dict) -> dict:
    try:
        return simuler_regime(entree, scenario, plan, combinaison)
    except StatutLmp as statut:
        return infaisable(scenario["nom"], "statut-lmp", statut.annee, statut.bien)
    except DeficitRetraiteNonFinance as deficit:
        return infaisable(scenario["nom"], "deficit-retraite-non-finance", deficit.annee, None, montant=deficit.montant)


def simuler_regime(entree: dict, scenario: dict, plan: dict, combinaison: dict) -> dict:
    nom = scenario["nom"]
    depart = entree["anneeDepart"]
    menage = entree["menage"]
    hypotheses = entree["hypotheses"]
    tranche = menage["trancheMarginale"]
    personnes = menage["personnes"]
    revenus_saisis = sum(menage["revenusMensuels"], ZERO)
    detenus = [Detenu(ligne, depart, combinaison["categories"].get(ligne["bien"]["nom"])) for ligne in plan["biens"]]
    par_nom = {d.nom: d for d in detenus}
    foncier_foyer = Foncier(combinaison["foncier"], tranche) if combinaison["foncier"] else None
    bic_foyer = Bic(combinaison["bic"], tranche) if combinaison["bic"] else None
    cfe_foyer = Cfe({d.nom: d.location["meublee"] for d in detenus if d.categorie == "meublee"})

    placements = Placements(scenario["enveloppe"], personnes)
    precaution = EpargnePrecaution(menage)
    disponible = menage["epargne"] - precaution.solde
    charges_credit = ZERO
    loyers_hcsf = ZERO
    for d in detenus:
        if d.annee != depart:
            continue
        if d.loue(depart):
            loyers_hcsf += d.location["loyerMensuel"]
        echec = d.financer(d.prix, UN, disponible, precaution.mobilisable, charges_credit, revenus_saisis + PONDERATION_LOYERS * loyers_hcsf)
        if echec:
            return infaisable(nom, echec.code, depart, d.nom, **echec.ecart)
        precaution.prelever(d.nom, d.prelevement, 0)
        disponible += d.prelevement - d.faits["apport"]
        charges_credit += d.m + d.assurance
    for d in detenus:
        if d.annee != depart:
            continue
        mobilier = d.meubler()
        manque = max(ZERO, mobilier - disponible)
        if manque > precaution.mobilisable:
            return infaisable(nom, "apport-superieur-a-l-epargne", depart, d.nom, montant=manque - precaution.mobilisable)
        precaution.prelever(d.nom, manque, 0)
        disponible += manque - mobilier
    capital_depart = disponible
    placements.verser(capital_depart, depart)
    ouverture = 0
    impot_precedent = ZERO
    trajectoire = []

    def flux_annee(annee: int, i: int) -> dict[str, tuple]:
        inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
        loyers_passes = produit([x["hausseLoyers"] for x in hypotheses[:i]])
        return {d.nom: d.flux(annee, inflation_passee, loyers_passes) for d in detenus if d.loue(annee)}

    def cotisation_fonciere(annee: int, i: int, flux: dict[str, tuple]) -> Decimal:
        return cfe_foyer.due(annee, [n for n in flux if par_nom[n].categorie == "meublee"]) * produit([x["inflation"] for x in hypotheses[:i]])

    def imposer(annee: int, flux: dict[str, tuple], autres_revenus: Decimal, cfe: Decimal) -> tuple[Decimal, Decimal]:
        nonlocal impot_precedent
        foncier = bic = ZERO
        nus = {n: f for n, f in flux.items() if par_nom[n].categorie == "nue"}
        if foncier_foyer and nus:
            recettes = frais_emprunt = autres = ZERO
            for nom_bien, (encaisse, recuperees, gestion, charges, relocation) in nus.items():
                d = par_nom[nom_bien]
                recettes += DOUZE * encaisse
                frais_emprunt += d.interets + d.assurance_annee + (d.garantie if d.annee == annee and d.mise_en_location == annee else ZERO)
                charges_bien = charges - DOUZE * recuperees + DOUZE * gestion + relocation
                autres += charges_bien + FORFAIT_LOCAL + d.gros_travaux(annee, hypotheses, depart)
                if d.faits_location is None:
                    d.faits_location = {"regime": foncier_foyer.regime, "loyersAnnuels": DOUZE * encaisse, "chargesAnnuelles": charges_bien}
            foncier = foncier_foyer.imposer(annee, recettes, frais_emprunt, autres)
        elif foncier_foyer:
            foncier = foncier_foyer.sans_location(annee, any(d.retour == annee for d in detenus))
        if bic_foyer:
            lignes = []
            encaissees = {}
            for nom_bien, (encaisse, recuperees, gestion, charges, relocation) in flux.items():
                d = par_nom[nom_bien]
                if d.categorie != "meublee":
                    continue
                d.amortissement.immobiliser(annee, d.gros_travaux(annee, hypotheses, depart))
                garantie = d.garantie if d.annee == annee and d.mise_en_location == annee else ZERO
                encaissees[nom_bien] = DOUZE * (encaisse + recuperees)
                lignes.append((d.amortissement, DOUZE * (encaisse + recuperees), d.interets + d.assurance_annee + garantie + charges + DOUZE * gestion + relocation))
                if d.faits_location is None:
                    d.faits_location = {"regime": bic_foyer.regime, "loyersAnnuels": DOUZE * encaisse, "chargesAnnuelles": charges - DOUZE * recuperees + DOUZE * gestion + relocation}
            recettes = ZERO
            for nom_bien, (_, r, _) in zip(encaissees, lignes):
                recettes += r
                if recettes > SEUIL_LMP and recettes > autres_revenus:
                    raise StatutLmp(annee, nom_bien)
            cfe_foyer.encaisser(annee, {n: encaissees.get(n, ZERO) for n in cfe_foyer.meubles})
            bic = bic_foyer.imposer(annee, lignes, cfe)
        impot_precedent = foncier + bic
        return foncier, bic

    def patrimoine_immobilier(annee: int, i: int) -> tuple[Decimal, Decimal]:
        impot_revente = ZERO
        immobilier = ZERO
        for d in detenus:
            if not d.detenu(annee):
                continue
            cession = d.valeur(hypotheses, i) * (UN - d.bien["fraisRevente"])
            impot = ZERO
            if d.loue(annee):
                impot = impot_plus_value(d.prix, d.notaire, cession, annee - d.annee + 1, personnes, d.deduits())
            impot_revente += impot
            immobilier += cession - d.crd - indemnites(d.crd, d.taux) - impot
        if foncier_foyer and any(d.loue(annee) and d.categorie == "nue" for d in detenus):
            reprise = foncier_foyer.reprise(annee)
            impot_revente += reprise
            immobilier -= reprise
        return impot_revente, immobilier

    def fiscalite(foncier: Decimal, bic: Decimal, impot_revente: Decimal, cfe: Decimal) -> dict:
        resultat: dict = {"impotRevente": impot_revente}
        if foncier_foyer:
            resultat["nue"] = {"regime": foncier_foyer.applique, "impotRevenusFonciers": foncier, "deficitReportable": foncier_foyer.deficit}
        if bic_foyer:
            resultat["meublee"] = {
                "regime": bic_foyer.applique,
                "impotBic": bic,
                "cfe": cfe,
                "deficitReportable": bic_foyer.deficit,
                "amortissementsDeduits": sum((d.deduits() for d in detenus), ZERO),
                "amortissementsPerdus": bic_foyer.perdus,
            }
        return resultat

    for i, h in enumerate(hypotheses[: annees_activite(entree)]):
        annee = depart + i
        inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
        loyers_passes = produit([x["hausseLoyers"] for x in hypotheses[:i]])
        impot_placements_vendus = ZERO
        if i > 0:
            produit_revente = ZERO
            for d in detenus:
                if d.revente == annee:
                    valeur_vente = d.valeur(hypotheses, i - 1)
                    frais_vente = valeur_vente * d.bien["fraisRevente"]
                    penalites = indemnites(d.crd, d.taux)
                    net_vendeur = valeur_vente - frais_vente - d.crd - penalites
                    d.faits_revente = {"annee": annee, "prix": valeur_vente, "frais": frais_vente, "capitalRembourse": d.crd, "indemnites": penalites, "produitNet": net_vendeur}
                    produit_revente += net_vendeur
            achetes = [d for d in detenus if d.annee == annee]
            if achetes:
                nouveau = achetes[0]
                prix = nouveau.bien["prix"] * produit([x["haussePrixImmobilier"] for x in hypotheses[:i]])
                impot_placements_vendus = impot_liquidation(placements, i - ouverture, tranche)
                liquidation = placements.valeur - impot_placements_vendus
                epargne = liquidation + produit_revente
                charges_credit = sum((d.m + d.assurance for d in detenus if d is not nouveau and d.detenu(annee) and d.echeance_restante()), ZERO)
                loyers_hcsf = sum((d.location["loyerMensuel"] for d in detenus if d.loue(annee)), ZERO) * loyers_passes
                revenus = revenus_saisis * inflation_passee + PONDERATION_LOYERS * loyers_hcsf
                echec = nouveau.financer(prix, inflation_passee, epargne, precaution.mobilisable, charges_credit, revenus)
                if echec:
                    return infaisable(nom, echec.code, annee, nouveau.nom, **echec.ecart)
                plafond = placements.annee_plafond
                placements = Placements(scenario["enveloppe"], personnes)
                placements.annee_plafond = plafond
                reste = epargne + nouveau.prelevement - nouveau.faits["apport"]
                precaution.placer_capital(placements, reste, annee, i)
                precaution.prelever(nouveau.nom, nouveau.prelevement, i)
                nouveau.origine_apport = {"placementsVendus": liquidation, "produitRevente": produit_revente, "replace": reste}
                ouverture = i
            elif produit_revente < 0:
                impot_placements_vendus = impot_liquidation(placements, i - ouverture, tranche)
                reste = placements.valeur - impot_placements_vendus + produit_revente
                if reste < 0:
                    vendu = next(d for d in detenus if d.revente == annee)
                    return infaisable(nom, "vente-inferieure-au-pret", annee, vendu.nom, montant=-reste / inflation_passee)
                plafond = placements.annee_plafond
                placements = Placements(scenario["enveloppe"], personnes)
                placements.annee_plafond = plafond
                precaution.placer_capital(placements, reste, annee, i)
                ouverture = i
            else:
                precaution.placer_capital(placements, produit_revente, annee, i)

        occupe = plan["occupants"][annee]
        budget = menage["budgetMensuel"] * inflation_passee
        if occupe is not None:
            cout_occupation = par_nom[occupe].charges_occupant() * inflation_passee / DOUZE
        else:
            logement = plan["logements"][annee]
            cout_occupation = logement["loyerMensuel"] * loyers_passes + logement["chargesMensuelles"] * inflation_passee
        flux = flux_annee(annee, i)
        cfe = cotisation_fonciere(annee, i, flux)
        gros_travaux = sum((d.gros_travaux(annee, hypotheses, depart) for d in detenus), ZERO)
        flux_location = sum((e + r - g - c / DOUZE - rl / DOUZE for e, r, g, c, rl in flux.values()), ZERO)
        for d in detenus:
            d.interets = ZERO
            d.assurance_annee = ZERO
        facteur = (UN + h["rendementPlacements"]) ** (UN / 12)
        verse = reconstitution = ZERO
        for mois in range(1, 13):
            credit = sum((d.payer_mois() for d in detenus if d.detenu(annee)), ZERO)
            versement = budget - cout_occupation - credit + flux_location - impot_precedent / DOUZE - gros_travaux / DOUZE - cfe / DOUZE
            if versement < 0:
                return infaisable(nom, "cout-logement-superieur-au-budget", annee, None, montant=-versement / inflation_passee)
            reconstitue = precaution.placer_versement(placements, versement, annee, i, mois)
            placements.croitre(facteur)
            verse += versement - reconstitue
            reconstitution += reconstitue
        precaution.capitaliser(h["tauxLivret"])

        foncier, bic = imposer(annee, flux, salaires_retenus([DOUZE * r for r in menage["revenusMensuels"]]) * inflation_passee, cfe)
        impot_revente, immobilier = patrimoine_immobilier(annee, i)
        impots_placements = impot_liquidation(placements, i - ouverture + 1, tranche)
        liquide = placements.valeur - impots_placements - foncier - bic + precaution.solde
        net = liquide + immobilier
        deflateur = produit([x["inflation"] for x in hypotheses[: i + 1]])
        point = {
            "annee": annee,
            "versements": verse + (capital_depart if i == 0 else ZERO),
            "versementsMensuels": verse,
            "reconstitution": reconstitution,
            "grosTravaux": gros_travaux,
            "impots": impots_placements + foncier + bic + impot_revente,
            "impotsAnnee": impot_placements_vendus + foncier + bic + cfe,
            "courants": {"liquide": liquide, "immobilier": immobilier, "netLiquidable": net},
            "constants": {"liquide": liquide / deflateur, "immobilier": immobilier / deflateur, "netLiquidable": net / deflateur},
        }
        if plan["loue"]:
            point["location"] = fiscalite(foncier, bic, impot_revente, cfe)
        trajectoire.append(point)

    retraite = None
    if "retraite" in entree:
        immobilier_retraite: dict[int, Decimal] = {}

        def cout_logement(i: int) -> Decimal:
            annee = depart + i
            inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
            occupe = plan["occupants"][annee]
            if occupe is None:
                logement = plan["logements"][annee]
                loyers_passes = produit([x["hausseLoyers"] for x in hypotheses[:i]])
                return DOUZE * (logement["loyerMensuel"] * loyers_passes + logement["chargesMensuelles"] * inflation_passee)
            d = par_nom[occupe]
            credits = ZERO
            for _ in range(12):
                credits += d.payer_mois()
            return d.charges_occupant() * inflation_passee + credits + d.gros_travaux(annee, hypotheses, depart)

        def louer_retraite(i: int) -> dict:
            annee = depart + i
            occupe = plan["occupants"][annee]
            du = impot_precedent
            flux = flux_annee(annee, i)
            cfe = cotisation_fonciere(annee, i, flux)
            autres_biens = [d for d in detenus if d.detenu(annee) and d.nom != occupe]
            for d in autres_biens:
                d.interets = ZERO
                d.assurance_annee = ZERO
            credits = ZERO
            for _ in range(12):
                credits += sum((d.payer_mois() for d in autres_biens), ZERO)
            travaux = sum((d.gros_travaux(annee, hypotheses, depart) for d in autres_biens), ZERO)
            loyers = sum((DOUZE * (e + r - g) - c - rl for e, r, g, c, rl in flux.values()), ZERO) - credits - du - travaux - cfe
            inflation_passee = produit([x["inflation"] for x in hypotheses[:i]])
            foncier, bic = imposer(annee, flux, pension_retenue(DOUZE * entree["retraite"]["pensionMensuelle"]) * inflation_passee, cfe)
            impot_revente, immobilier_retraite[i] = patrimoine_immobilier(annee, i)
            resultat = {"loyers": loyers, "impot": foncier + bic, "cfe": cfe, "impotRevente": impot_revente}
            if plan["loue"]:
                resultat["fiscalite"] = fiscalite(foncier, bic, impot_revente, cfe)
            return resultat

        retraite, patrimoine = vivre_retraite(entree, placements, precaution.solde, cout_logement, lambda i: immobilier_retraite[i], louer_retraite, ouverture, lambda i: sum((d.gros_travaux(depart + i, hypotheses, depart) for d in detenus), ZERO))
        trajectoire.extend(patrimoine)

    faits = {"anneePlafondPea": placements.annee_plafond, "biens": [{"bien": d.nom, "achat": d.faits, "epargnePrecaution": precaution.faits(d.nom), "location": d.faits_location, "revente": d.faits_revente, "origineApport": d.origine_apport, "grosTravaux": d.gros_travaux(d.annee, hypotheses, depart)} for d in detenus]}
    return {"nom": nom, "faisable": True, "retraite": retraite, "trajectoire": trajectoire, "faits": faits}
