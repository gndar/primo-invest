# Épargne de précaution utilisable pour un apport insuffisant

Le simulateur écartait un achat dès que l'apport dépassait l'épargne diminuée de l'épargne de précaution, parfois pour quelques milliers d'euros. Le ménage peut désormais choisir d'utiliser cette épargne. L'option est désactivée par défaut : la règle stricte reste celle de tout ménage qui n'a rien choisi.

Le principe est de prélever le moins possible et de rendre d'abord :

- seul le montant manquant est prélevé : l'apport saisi ou le mobilier au départ, les frais de notaire et de garantie pour un achat différé ;
- le montant prélevé revient sur les livrets avant tout nouveau placement ;
- une reconstitution inachevée à la retraite n'écarte pas le scénario : le résultat le dit.

L'option avance souvent l'année d'un achat, car il attend moins l'épargne nécessaire. Elle réduit aussi souvent le patrimoine final : l'emprunt est plus élevé et la reconstitution passe avant les placements. La Saisie le dit sous la question.

Règles complètes : `docs/research/acheter-residence-principale.md` B.14.

Dans la Saisie, la réponse suit l'épargne de précaution. Le parcours guidé ne la demande pas : la règle stricte convient à qui ne la connaît pas, et une raison d'écarter l'achat mène à la Saisie. Son texte d'aide suit pourtant la règle choisie. Le détail d'un scénario ne parle de prélèvement que s'il y en a un.

Sans l'option, l'apport proposé ne compte jamais l'épargne de précaution. Avec elle, il couvre au moins les frais d'achat, dans la limite de l'épargne totale : sinon l'option resterait sans effet sur un achat au départ, écarté faute de couvrir ses frais. Il ne va pas au-delà, pour prélever le moins possible. Un apport saisi n'est jamais modifié. En régime « Automatique », le mobilier n'est gardé hors de l'apport proposé que si l'achat reste finançable : le garder toujours refusait un bien que la location nue finance.

## Options écartées

- **Réduire l'emprunt pour passer sous 35% d'endettement** : viderait l'épargne de précaution pour un achat que le ménage peut à peine payer.
- **Indexer la cible sur l'inflation** : l'épargne de précaution laissée sur les livrets ne l'est pas non plus.
- **Écarter un scénario dont la reconstitution n'aboutit pas** : le calcul reste juste et le patrimoine liquide montre déjà le manque ; un refus dépendrait surtout de la durée simulée.
- **Reconstituer en gardant une partie des placements** : demanderait une répartition que rien ne fixe.
