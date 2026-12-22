# Année d'achat des modèles chaînés choisie hors du moteur

« Investir avant d'habiter » et « Résidence principale puis locatif » achètent un bien la première année où le scénario est faisable. Cette année est choisie par les modèles de scénario (`app/src/saisie/modeles.ts`), pas par le moteur : ils essaient chaque année candidate dans l'ordre et retiennent la première dont la suite est faisable selon `simuler`.

Le choix reste vérifié :

- aucun montant n'est calculé hors du moteur : la recherche ne fait qu'appeler `simuler` et lire `faisable` ; le scénario retenu est ensuite simulé par le moteur comme n'importe quelle suite d'événements datés ;
- le moteur reproduit l'oracle sur des suites datées (`oracle/cas/chaines/`), dont la faisabilité et la raison d'infaisabilité de chaque année ;
- un test vérifie sur une saisie complète que l'année précédant l'année retenue est infaisable (`app/test/scenarios.test.ts`), donc que la règle « première année faisable » est tenue.

Le moteur reste ainsi une fonction d'une suite d'événements (ADR 0005), sans recherche ni boucle de décision.

## Options écartées

- **Événement « acheter dès que possible » dans le moteur** : le moteur déciderait de la suite qu'il joue, l'oracle devrait reproduire la même recherche, et une suite ne serait plus lisible avant simulation.
