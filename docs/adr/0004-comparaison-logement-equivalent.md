# Comparer à logement équivalent et budget égal

Tous les scénarios logent le ménage dans un logement équivalent à chaque date et dépensent le même budget mensuel ; ce qui n'est pas dépensé pour se loger est placé. Un déménagement est un événement explicite, appliqué à tous les scénarios d'un même groupe ; deux groupes ne se comparent pas (ADR 0029). Le simulateur d'origine comparait à budget égal seulement : le scénario « rester locataire » changeait de logement quand l'acheteur gardait le sien, ce qui faussait le classement.

## Règle appliquée par le moteur

Le moteur refuse un ensemble de scénarios où, une même année, les ménages n'occupent pas un logement équivalent. Chaque année, il déduit des événements le logement occupé : un logement loué (loyer et charges) ou un bien. Deux occupations sont équivalentes si c'est le même bien, ou si leurs logements équivalents ont même loyer et mêmes charges. Un bien occupé déclare son logement équivalent (`logementEquivalent`) ; sans lui, il ne peut être comparé à un logement loué et la saisie est refusée, l'année et les deux occupations nommées dans l'erreur.

Un groupe ne contient que des modèles dont les suites gardent l'équivalence : une revente suivie d'un rachat garde le bien racheté jusqu'à la fin de la retraite et ne peut suivre un retour au logement de départ. Un logement gardé en location suit la même règle que la revente suivie d'un rachat : l'achat déplace le ménage, sans événement « déménager », et les locataires déménagent la même année vers un logement équivalent au second. La mise en location et l'achat ont lieu la même année : séparés, ils laisseraient le ménage sans logement ou avec deux, et le moteur les refuse. Une revente suivie d'une location ne rompt jamais l'équivalence : le ménage loue le même logement que les autres locataires.

Les cas de l'oracle vérifient le calcul de chaque scénario, simulé seul : un cas peut réunir des scénarios sans rapport, comme plusieurs causes d'infaisabilité.
