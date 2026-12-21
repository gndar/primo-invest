# Revenus retenus pour le statut de loueur professionnel : les montants saisis, sans reconstituer l'impôt

Le foyer devient loueur en meublé professionnel quand ses recettes meublées dépassent 23 000€ et ses autres revenus d'activité, pensions comprises, nets de l'abattement de 10% (`docs/research/lmnp.md` A.4). Le simulateur ne modélise pas ce statut et refuse le scénario.

Les saisies ne sont pas les montants déclarés : le revenu est net avant impôt, la pension est après impôt. Le test part de ces montants tels quels, puis applique l'abattement légal avec son plancher et ses plafonds (`docs/research/lmnp.md` B.8).

C'est la convention la plus prudente. La pension après impôt est inférieure à la pension déclarée : le revenu retenu est sous-estimé, donc le simulateur peut refuser à tort un scénario proche de la limite, mais n'accepte pas pour cette raison un ménage qui serait professionnel.

L'abattement sur les pensions est plafonné à 1 000€ par foyer, règle votée dans la loi de finances pour 2027 (art. 7) et contestée devant le Conseil constitutionnel. L'ADR 0007 impose les dernières règles votées. En cas de censure, le plafond redevient 4 439€.

## Options écartées

- **Reconstituer la pension avant impôt avec la tranche marginale** : la tranche saisie est celle de l'activité et s'appliquerait à tort à toute la pension ; le revenu serait surestimé et un professionnel pourrait être accepté.
- **Demander aussi la pension avant impôt** : exact, mais une question de plus pour tous les ménages alors que seuls ceux qui ont plus de 23 000€ de recettes meublées sont concernés. À reprendre si des refus à tort sont constatés.
- **Compter la pension pour zéro** : l'ancienne règle, contraire à la doctrine, refusait tout meublé dépassant 23 000€ de recettes à la retraite.
