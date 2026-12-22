import unittest
from decimal import Decimal

from oracle.locataire import SaisieInvalide, au_centime
from oracle.simulation import simuler
from tests.test_epargne_precaution import APPARTEMENT, FORMALITES_POUR_8000_EUROS_DE_FRAIS, MAISON, acheter, louer, scenario

D = Decimal
REGLE = {"partFixe": D(500), "taux": D("0.01")}
EPARGNE_PLACEE_AVANT_2028 = 3600


def acheter_en_2028(bien: dict = MAISON, **autres) -> dict:
    return {**acheter(bien, annee=2028, duree=250), "regleGarantie": REGLE, **autres}


def disposer_de(montant: int, *evenements: dict, **autres) -> dict:
    return scenario(list(evenements) or [acheter_en_2028()], epargne=10000 + montant - EPARGNE_PLACEE_AVANT_2028, budget=800, **autres)


class GarantieDUnAchatDiffere(unittest.TestCase):
    def achat(self, resultat: dict, rang: int = 0) -> tuple:
        faits = resultat["faits"]["biens"][rang]["achat"]
        return tuple(au_centime(faits[champ]) for champ in ("fraisGarantie", "apport", "emprunt"))

    def test_regle_appliquee_a_l_emprunt_garantie_comprise(self):
        self.assertEqual(self.achat(disposer_de(29300)), (1300, 29300, 80000))

    def test_garantie_suit_le_petit_emprunt(self):
        self.assertEqual(self.achat(disposer_de(98600)), (600, 98600, 10000))

    def test_achat_comptant_sans_garantie(self):
        self.assertEqual(self.achat(disposer_de(108000)), (0, 108000, 0))

    def test_apport_minimal_couvre_les_frais_d_un_emprunt_egal_au_prix(self):
        self.assertEqual(self.achat(disposer_de(9500)), (1500, 9500, 100000))

    def test_manque_mesure_avec_la_garantie_d_un_emprunt_egal_au_prix(self):
        r = disposer_de(9400, utilisable=False)
        self.assertEqual((r["raison"]["code"], au_centime(r["raison"]["montant"])), ("apport-inferieur-aux-frais", 100))

    def test_epargne_de_precaution_complete_l_apport_minimal(self):
        r = disposer_de(9400)
        self.assertEqual(self.achat(r), (1500, 9500, 100000))
        self.assertEqual(r["faits"]["biens"][0]["epargnePrecaution"]["montantPreleve"], 100)

    def test_part_fixe_indexee_sur_l_inflation_et_taux_constant(self):
        r = disposer_de(29300, inflation=D("0.1"))
        notaire = au_centime(r["faits"]["biens"][0]["achat"]["fraisNotaire"])
        self.assertEqual(notaire, D("8065.79"))
        self.assertEqual(au_centime(r["faits"]["biens"][0]["achat"]["fraisGarantie"]), D("1351.17"))

    def test_second_achat_ignore_la_garantie_du_premier(self):
        for garantie_du_premier in (0, 900):
            premier = {**acheter(apport=108000 + garantie_du_premier), "fraisGarantie": D(garantie_du_premier)}
            second = [acheter_en_2028(APPARTEMENT), louer(APPARTEMENT, 500, annee=2028, regime="micro-foncier")]
            r = scenario([premier, *second], epargne=10000 + 108000 + garantie_du_premier + 19700, budget=800)
            self.assertEqual(self.achat(r, 1), (D("1305.17"), 29300, D("80517.02")))

    def test_montant_refuse_pour_un_achat_differe_et_regle_refusee_au_depart(self):
        sans_regle = acheter_en_2028()
        del sans_regle["regleGarantie"]
        en_trop = {**acheter_en_2028(), "fraisGarantie": D(900)}
        depart = {**acheter(apport=45000), "regleGarantie": REGLE}
        for evenements in ([sans_regle], [en_trop], [depart], [acheter_en_2028(regleGarantie={"partFixe": D(0), "taux": D(1)})], [acheter_en_2028(regleGarantie={"partFixe": D(-1), "taux": D(0)})]):
            with self.subTest(evenements=evenements), self.assertRaises(SaisieInvalide):
                disposer_de(50000, *evenements)
            with self.subTest(evenements=evenements, chaine=True), self.assertRaises(SaisieInvalide):
                disposer_de(200000, *evenements, louer(MAISON, 500, annee=evenements[0]["annee"]))


if __name__ == "__main__":
    unittest.main()
