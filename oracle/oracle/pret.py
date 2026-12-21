from decimal import Decimal, localcontext

DOUZE = Decimal(12)


def mensualite(capital: Decimal, taux_annuel: Decimal, duree_mois: int) -> Decimal:
    if duree_mois <= 0:
        raise ValueError(f"durée de {duree_mois} mois : doit être positive")
    if capital < 0 or taux_annuel < 0:
        raise ValueError("capital et taux doivent être positifs ou nuls")
    with localcontext() as ctx:
        ctx.prec = 50
        if taux_annuel == 0:
            return capital / duree_mois
        taux_mensuel = taux_annuel / DOUZE
        return capital * taux_mensuel / (1 - (1 + taux_mensuel) ** -duree_mois)
