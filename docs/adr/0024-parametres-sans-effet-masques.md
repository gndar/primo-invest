# Paramètres sans effet : masqués par une règle unique, valeur conservée

Un paramètre que les choix en cours rendent sans effet, quelle que soit la valeur saisie, n'est pas affiché. La règle est dans `app/src/saisie/effet.ts` (`aUnEffet`). `champsDe` et `champsMarcheDe` l'appliquent. La Saisie, la feuille Hypothèses de marché, le contrôle de la saisie, le calcul et les tests partent de ces deux listes, auxquelles `champsKrachDe` ajoute les deux taux du krach quand cet événement est choisi.

| Paramètre | Affiché si |
| --- | --- |
| Ménage : second revenu | deux personnes |
| Logement à acquérir : charges récupérables, assurance du bailleur, frais à chaque locataire, durée d'un bail | un départ ou un logement plus grand est prévu |
| Départ : tous sauf « Départ prévu » | un départ est prévu |
| Logement plus grand : tous sauf « Logement plus grand prévu » | un logement plus grand est prévu |
| Bien locatif : cotisation foncière, part du terrain | son régime est automatique, micro-BIC ou LMNP réel |
| Marché : vacance locative, gestion locative | un bien locatif est saisi, ou un départ ou un logement plus grand est prévu |
| Marché : mobilier d'un meublé | un bien locatif au moins a un régime automatique, micro-BIC ou LMNP réel |

## Comment la liste a été établie

La règle a été désactivée, puis chaque paramètre a été modifié en croisant le nombre de personnes, le déménagement, les régimes fiscaux, l'enveloppe, le mode de la retraite et les événements de marché, chaque fois avec trois jeux de montants et dix valeurs par paramètre. Le résultat comparé est celui des scénarios, sans les paramètres que la chronologie recopie. La liste mesurée est exactement celle du tableau ; enveloppe, mode et événements n'y ajoutent rien.

`app/test/effet.test.ts` refait la mesure à chaque vérification, dans les deux sens : un paramètre masqué ne change aucun résultat, un paramètre affiché peut en changer un. Un paramètre ajouté sans sa condition fait donc échouer le test. Une exception y est écrite pour les paramètres qui attendent leur groupe de scénarios, prévu pour plus tard (ADR 0029). Ils restent affichés sans changer les résultats : tous ceux du logement plus grand, le prix et les charges de propriétaire du logement après le départ, et, quand seul un logement plus grand est prévu, ceux de la mise en location du logement à acquérir. La liste est exacte : le test échoue dès qu'un groupe en utilise un, et l'exception est alors à retirer.

## Conséquences

- **Rien n'est effacé.** Une valeur masquée reste dans la saisie, le stockage et le lien partagé. Invalide, elle ne bloque pas le calcul.
- **Une valeur refusée ne réapparaît pas.** Quand une modification fait réapparaître un champ, une valeur acceptée revient avec lui ; une valeur refusée est remplacée par la valeur proposée, la valeur par défaut pour le marché, ou redemandée s'il n'y en a pas. Sinon un choix fait dans un onglet retirerait les résultats à cause d'un champ d'un autre onglet. La règle est dans `app/src/saisie/modification.ts` (`modifier`), par où passe toute modification faite dans l'interface.
- **Le calcul ne peut pas lire une valeur masquée.** Il lit les seuls paramètres affichés et échoue si l'un manque : une condition fausse se voit au lieu de donner un résultat faux.
- **Une valeur masquée ne compte dans aucun état visible.** Elle ne fait pas passer en « Personnalisé », n'entre pas dans le nombre de paramètres avancés modifiés et ne fait pas apparaître « Rétablir », qui ne dépend que des valeurs affichées et de l'événement de marché. Changer de profil ou rétablir ne la remplace pas, sauf si le rétablissement fait réapparaître le champ (ADR 0019). Un taux bloqué par un événement n'est pas masqué : il compte.

## Restent affichés

- **Ce qui dépend d'un nombre saisi.** La part du terrain d'un micro-BIC ne sert qu'après deux années au-delà du plafond, le taux du prêt ne sert pas si l'apport paie tout, l'attente avant un achat différé ne sert pas si la retraite est trop proche. Masquer ces champs les ferait apparaître et disparaître pendant la frappe.
- **Un taux remplacé par un événement de marché.** `portee` dit quelles années l'événement remplace. S'il couvre toute la période simulée, le taux reste affiché, bloqué avec la raison : l'utilisateur vient de choisir l'événement et doit voir ce qu'il change. « Sans effet » désigne seulement un paramètre que masque `aUnEffet`, qui ne traite pas les taux remplacés par un événement : `portee` les signale par `remplacePartout`. `champsMarcheUtiles` applique les deux règles, ajoute les taux du krach et donne la seule liste que lisent le contrôle et le calcul.
- **Le champ vers lequel renvoie un scénario non proposé** (`app/src/saisie/cibles.ts`), quand sa raison apparaît. Un test le vérifie.
