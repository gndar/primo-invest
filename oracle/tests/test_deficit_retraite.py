import unittest
from decimal import Decimal

from oracle.locataire import au_centime
from oracle.simulation import simuler

D = Decimal
STABLE = {"rendementPlacements": D(0), "inflation": D(0), "hausseLoyers": D(0), "haussePrixImmobilier": D(0), "tauxLivret": D(0)}
MAISON = {"nom": "Maison", "prix": D(100000), "taxeFonciere": D(18000), "copropriete": D(0), "entretien": D(0), "assuranceHabitation": D(0), "fraisRevente": D(0), "grosTravaux": D(0)}


def vivre(place: int, precaution: int, mode: str = "capital-preserve", duree: int = 2, pension: int = 1000, loyer: int = 1500, evenements: list[dict] | None = None, taux: dict[int, dict] | None = None, enveloppe: str = "compte-titres", budget: int | None = None, **menage) -> dict:
    entree = {
        "anneeDepart": 2027,
        "menage": {"personnes": 1, "trancheMarginale": D("0.3"), "budgetMensuel": D(budget or loyer), "epargne": D(place + precaution), "epargnePrecaution": D(precaution), "revenusMensuels": [D(5000)], **menage},
        "logement": {"loyerMensuel": D(loyer), "chargesMensuelles": D(0)},
        "biens": [MAISON],
        "hypotheses": [{**STABLE, **(taux or {}).get(i, {})} for i in range(5 + duree)],
        "retraite": {"age": 60, "ageDepart": 65, "duree": duree, "mode": mode, "pensionMensuelle": D(pension)},
        "scenarios": [{"nom": "Essai", "enveloppe": enveloppe, "evenements": evenements or []}],
    }
    return simuler(entree)[0]


def demenager(annee: int, loyer: int) -> dict:
    return {"type": "demenager", "annee": annee, "logement": {"loyerMensuel": D(loyer), "chargesMensuelles": D(0)}}


class DeficitALaRetraite(unittest.TestCase):
    def capital(self, resultat: dict) -> list[Decimal]:
        return [au_centime(p["capital"]["courants"]) for p in resultat["retraite"]["trajectoire"]]

    def deficits(self, resultat: dict) -> list[tuple]:
        return [tuple(au_centime(p["deficitRetraite"][champ]) for champ in ("retrait", "impots", "livrets")) for p in resultat["retraite"]["trajectoire"]]

    def restes(self, resultat: dict) -> list[Decimal]:
        return [au_centime(p["resteAVivre"]) for p in resultat["retraite"]["trajectoire"]]

    def test_deficit_couvert_par_les_placements(self):
        r = vivre(place=120000, precaution=10000)
        self.assertEqual(self.deficits(r), [(6000, 0, 0), (6000, 0, 0)])
        self.assertEqual(self.capital(r), [124000, 118000])
        self.assertEqual(self.restes(r), [0, 0])
        self.assertEqual([p["retrait"] for p in r["retraite"]["trajectoire"]], [0, 0])
        moyenne = r["retraite"]["resteAVivre"]
        self.assertEqual((au_centime(moyenne["prelevementDeficitRetraite"]), au_centime(moyenne["total"])), (500, 0))

    def test_deficit_entame_les_livrets_apres_les_placements_sans_interets_sur_la_somme_prelevee(self):
        r = vivre(place=4000, precaution=10000, taux={5: {"tauxLivret": D("0.024")}})
        self.assertEqual(self.deficits(r), [(4000, 0, 2000), (0, 0, 6000)])
        self.assertEqual(self.capital(r), [8192, 2192])

    def test_deficit_non_finance_rend_infaisable_l_annee_ou_l_epargne_manque(self):
        r = vivre(place=4000, precaution=5000)
        self.assertEqual(r["raison"], {"code": "deficit-retraite-non-finance", "annee": 2033, "bien": None, "montant": D(250)})

    def test_montant_du_deficit_non_finance_en_euros_de_l_annee_de_depart(self):
        r = vivre(place=0, precaution=0, taux={0: {"inflation": D(1), "hausseLoyers": D(1)}})
        self.assertEqual((r["raison"]["annee"], r["raison"]["montant"]), (2032, 500))

    def test_epargne_tout_juste_suffisante(self):
        r = vivre(place=4000, precaution=8000)
        self.assertEqual(self.capital(r), [6000, 0])

    def test_impot_du_retrait_supplementaire_finance_par_le_retrait(self):
        r = vivre(place=60000, precaution=0, taux={0: {"rendementPlacements": D(1)}})
        self.assertEqual(self.deficits(r)[0], (D("7117.44"), D("1117.44"), 0))

    def test_abattement_annuel_de_l_assurance_vie_partage_avec_le_retrait_du_mode(self):
        r = vivre(place=120000, precaution=0, mode="rente", duree=20, evenements=[demenager(2035, 2000), demenager(2036, 1500)], taux={0: {"rendementPlacements": D(1)}}, enveloppe="assurance-vie")
        point = r["retraite"]["trajectoire"][3]
        self.assertEqual((au_centime(point["retrait"]), au_centime(point["impots"])), (12000, 1137))
        self.assertEqual((au_centime(point["deficitRetraite"]["retrait"]), au_centime(point["deficitRetraite"]["impots"])), (D("1297.20"), D("160.20")))

    def test_deficit_temporaire_baisse_la_rente_des_annees_suivantes(self):
        r = vivre(place=120000, precaution=10000, mode="rente", duree=3, loyer=500, evenements=[demenager(2032, 5500), demenager(2033, 500)])
        self.assertEqual([au_centime(p["retrait"]) for p in r["retraite"]["trajectoire"]], [40000, 33000, 33000])
        self.assertEqual(self.deficits(r), [(14000, 0, 0), (0, 0, 0), (0, 0, 0)])
        self.assertEqual(self.restes(r), [0, 3250, 3250])
        self.assertEqual(self.capital(r), [76000, 43000, 10000])

    def test_capital_preserve_du_capital_restant_apres_deficit(self):
        r = vivre(place=100000, precaution=0, loyer=1500, pension=1000, evenements=[demenager(2033, 500)], taux={5: {"rendementPlacements": D(0)}, 6: {"rendementPlacements": D("0.25")}})
        self.assertEqual([au_centime(p["retrait"]) for p in r["retraite"]["trajectoire"]], [0, 18800])
        self.assertEqual(self.capital(r)[0], 94000)

    def test_krach_le_prelevement_precede_la_baisse(self):
        r = vivre(place=100000, precaution=0, duree=1, taux={5: {"rendementPlacements": D("-0.4")}})
        self.assertEqual(self.capital(r), [56400])

    def test_exces_des_annees_suivantes_depense_sans_reconstituer_les_livrets(self):
        r = vivre(place=0, precaution=10000, evenements=[demenager(2033, 500)])
        self.assertEqual(self.capital(r), [4000, 4000])
        self.assertEqual(self.restes(r), [0, 500])

    def test_sans_deficit_aucun_prelevement(self):
        r = vivre(place=0, precaution=0, pension=1500)
        self.assertEqual(self.deficits(r), [(0, 0, 0), (0, 0, 0)])

    def test_deficit_apres_un_prelevement_pour_achat_non_reconstitue(self):
        achat = {"type": "acheter", "annee": 2027, "bien": "Maison", "apport": D(45000), "fraisGarantie": D(0), "fraisFormalites": D("657.85"), "tauxAnnuel": D(0), "dureeMois": 60, "assurances": [{"taux": D(0), "quotite": D(1)}]}
        r = vivre(place=40000, precaution=20000, evenements=[achat], budget=2550, epargnePrecautionUtilisable=True)
        precaution = r["faits"]["biens"][0]["epargnePrecaution"]
        self.assertEqual((precaution["montantPreleve"], precaution["moisReconstitution"]), (5000, None))
        self.assertEqual(self.deficits(r), [(0, 0, 6000), (0, 0, 6000)])
        self.assertEqual(self.capital(r), [9000, 3000])


if __name__ == "__main__":
    unittest.main()
