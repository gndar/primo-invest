import unittest
from decimal import Decimal

from oracle.locataire import SaisieInvalide, au_centime
from oracle.simulation import simuler

D = Decimal
MAISON = {"nom": "Maison", "prix": D(100000), "taxeFonciere": D(0), "copropriete": D(0), "entretien": D(0), "assuranceHabitation": D(0), "fraisRevente": D(0), "grosTravaux": D(0)}
APPARTEMENT = {**MAISON, "nom": "Appartement"}
FORMALITES_POUR_8000_EUROS_DE_FRAIS = D("657.85")


def acheter(bien: dict = MAISON, annee: int = 2027, apport: int | None = None, duree: int = 210) -> dict:
    evenement = {"type": "acheter", "annee": annee, "bien": bien["nom"], "fraisFormalites": FORMALITES_POUR_8000_EUROS_DE_FRAIS, "tauxAnnuel": D(0), "dureeMois": duree, "assurances": [{"taux": D(0), "quotite": D(1)}]}
    if apport is None:
        return {**evenement, "regleGarantie": {"partFixe": D(0), "taux": D(0)}}
    return {**evenement, "apport": D(apport), "fraisGarantie": D(0)}


def louer(bien: dict, loyer: int, **autres) -> dict:
    return {"type": "mettre-en-location", "annee": 2027, "bien": bien["nom"], "loyerMensuel": D(loyer), "chargesRecuperables": D(0), "vacance": D(0), "gestion": D(0), "assuranceProprietaire": D(0), "rotation": {"annees": 3, "frais": D(0)}, **autres}


def scenario(evenements: list[dict], epargne: int, budget: int, precaution: int = 10000, annees: int = 2, utilisable: bool | None = True, retraite: dict | None = None, inflation: Decimal = D(0)) -> dict:
    menage = {"personnes": 1, "trancheMarginale": D("0.3"), "budgetMensuel": D(budget), "epargne": D(epargne), "epargnePrecaution": D(precaution), "revenusMensuels": [D(5000)]}
    if utilisable is not None:
        menage["epargnePrecautionUtilisable"] = utilisable
    taux = {"rendementPlacements": D(0), "inflation": inflation, "hausseLoyers": D(0), "haussePrixImmobilier": D(0), "tauxLivret": D("0.024")}
    entree = {"anneeDepart": 2027, "menage": menage, "logement": {"loyerMensuel": D(500), "chargesMensuelles": D(0)}, "biens": [MAISON, APPARTEMENT], "hypotheses": [taux] * annees, "scenarios": [{"nom": "Essai", "enveloppe": "compte-titres", "evenements": evenements}]}
    if retraite:
        entree["retraite"] = retraite
    return simuler(entree)[0]


class EpargnePrecautionUtilisable(unittest.TestCase):
    def prelevements(self, resultat: dict) -> list[tuple]:
        return [(b["epargnePrecaution"]["montantPreleve"], b["epargnePrecaution"]["moisReconstitution"]) for b in resultat["faits"]["biens"]]

    def test_achat_au_depart_preleve_le_manque_et_le_reconstitue_avant_de_placer(self):
        r = scenario([acheter(apport=45000)], epargne=50000, budget=800)
        self.assertEqual(self.prelevements(r), [(5000, 10)])
        premiere = r["trajectoire"][0]
        self.assertEqual(premiere["reconstitution"], 5000)
        self.assertEqual(premiere["versements"], 1000)
        self.assertEqual(au_centime(premiere["courants"]["liquide"]), D("11190.00"))

    def test_option_absente_ou_desactivee_garde_la_raison_et_la_forme_du_resultat(self):
        for utilisable in (None, False):
            r = scenario([acheter(apport=45000)], epargne=50000, budget=800, utilisable=utilisable)
            self.assertEqual((r["raison"]["code"], r["raison"]["montant"]), ("apport-superieur-a-l-epargne", 5000))
            r = scenario([acheter(apport=40000)], epargne=50000, budget=800, utilisable=utilisable)
            self.assertNotIn("reconstitution", r["trajectoire"][0])
            self.assertNotIn("epargnePrecaution", r["faits"]["biens"][0])

    def test_apport_tout_juste_suffisant_ne_preleve_rien(self):
        r = scenario([acheter(apport=40000)], epargne=50000, budget=800)
        self.assertEqual(self.prelevements(r), [(0, 0)])

    def test_manque_superieur_a_l_epargne_de_precaution(self):
        r = scenario([acheter(apport=45000)], epargne=38000, budget=800)
        self.assertEqual((r["raison"]["code"], r["raison"]["montant"]), ("apport-superieur-a-l-epargne", 7000))

    def test_achat_differe_preleve_seulement_les_frais_non_couverts(self):
        r = scenario([acheter(annee=2028, duree=250)], epargne=13000, budget=800)
        self.assertEqual(self.prelevements(r), [(1400, 4)])
        achat = r["faits"]["biens"][0]
        self.assertEqual((au_centime(achat["achat"]["apport"]), au_centime(achat["achat"]["emprunt"])), (8000, 100000))
        self.assertEqual(au_centime(r["trajectoire"][1]["versements"]), 3400)
        self.assertEqual(au_centime(r["trajectoire"][1]["reconstitution"]), 1400)

    def test_achat_differe_dont_le_manque_depasse_l_epargne_de_precaution(self):
        r = scenario([acheter(annee=2028, duree=250)], epargne=1000, precaution=1000, budget=800)
        self.assertEqual((r["raison"]["code"], au_centime(r["raison"]["montant"])), ("apport-inferieur-aux-frais", 3376))

    def test_deux_achats_rapproches_se_reconstituent_dans_l_ordre(self):
        r = scenario([acheter(apport=45000), acheter(APPARTEMENT, annee=2028, duree=250), louer(APPARTEMENT, 500, annee=2028, regime="micro-foncier")], epargne=53000, precaution=20000, budget=800, annees=4)
        self.assertEqual(self.prelevements(r), [(12000, 22), (D("8511.85"), 29)])
        self.assertEqual([au_centime(p["reconstitution"]) for p in r["trajectoire"]], [6000, 7200, D("5303.28"), D("2008.57")])

    def test_mobilier_complete_comme_un_apport(self):
        meublee = {"mobilier": D(4000), "dureeMobilier": 7, "partTerrain": D("0.1"), "tourisme": False, "cfe": D(0)}
        r = scenario([acheter(apport=40000), louer(MAISON, 500, meublee=meublee, regime="micro-bic")], epargne=50000, budget=1300)
        self.assertEqual(self.prelevements(r), [(4000, 5)])

    def test_reconstitution_inachevee_reste_faisable_et_s_arrete_a_la_retraite(self):
        retraite = {"age": 60, "ageDepart": 62, "duree": 2, "mode": "rente", "pensionMensuelle": D(1500)}
        r = scenario([acheter(apport=45000)], epargne=50000, budget=310, annees=4, retraite=retraite)
        self.assertEqual(self.prelevements(r), [(5000, None)])
        self.assertEqual([p["reconstitution"] for p in r["trajectoire"]], [120, 120, 0, 0])
        self.assertEqual([p["retrait"] for p in r["retraite"]["trajectoire"]], [0, 0])

    def test_produit_d_une_revente_reconstitue_avant_d_etre_place(self):
        demenager = {"type": "demenager", "annee": 2028, "logement": {"loyerMensuel": D(500), "chargesMensuelles": D(0)}}
        r = scenario([acheter(apport=45000), {"type": "revendre", "annee": 2028, "bien": "Maison"}, demenager], epargne=50000, budget=510)
        self.assertEqual(self.prelevements(r), [(5000, 12)])
        self.assertEqual(r["trajectoire"][1]["versements"], 120)
        self.assertEqual(r["trajectoire"][1]["reconstitution"], 0)

    def test_option_non_booleenne_refusee(self):
        with self.assertRaises(SaisieInvalide):
            scenario([acheter(apport=40000)], epargne=50000, budget=800, utilisable="oui")


if __name__ == "__main__":
    unittest.main()
