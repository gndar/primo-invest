# Groupes de scénarios : comparer des vies semblables

Un déménagement prévu changeait le sens des scénarios : « acheter sa résidence principale » voulait alors dire revendre et racheter ailleurs. Les scénarios sont rangés en groupes, un seul affiché à la fois. Dans un groupe, tous les scénarios occupent un logement équivalent à chaque date (ADR 0004). Les groupes ne se comparent pas entre eux.

- **Un groupe est une donnée.** `app/src/saisie/groupes.ts` liste les groupes dans l'ordre d'affichage : un nom, le projet qui le rend possible (`null` pour « Je reste »), le retour ou non à la retraite, et ses modèles de scénario. Les déménagements du locataire se déduisent du projet et du retour, une seule fois pour tout le groupe. Un modèle qui a besoin d'un projet ne peut pas être rangé dans « Je reste » : le type le refuse.
- **Un groupe possible est toujours calculé.** `calculer` rend une simulation par groupe possible. Chaque groupe est simulé à part : le moteur y vérifie l'équivalence des logements, et la refuserait entre deux groupes. Changer de groupe ne recalcule rien.
- **« Je reste » ne dépend d'aucun projet.** Il est toujours proposé et ses montants sont les mêmes avec ou sans départ prévu.
- **Le retour n'est pas une question.** « Je pars, je reviens à la retraite » se calcule dès qu'un départ est prévu : le retour a lieu l'année de la retraite.
- **Un seul choix pour la Synthèse et la Retraite.** Si le groupe choisi n'est plus possible, « Je reste » s'affiche. Le choix n'est ni conservé ni partagé : c'est une façon de lire les résultats, pas une réponse du ménage. Les courbes choisies sont retenues par groupe.
- **Une liste déroulante du système.** Les noms de groupe sont trop longs pour des boutons à 320px. Avec un seul groupe, son nom s'affiche sans liste.
- **« Acheter puis redevenir locataire » n'est plus proposé.** Le moteur garde ce calcul et l'oracle ses cas.
