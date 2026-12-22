# Primo Invest

Simulateur qui compare, pour un primo-accédant en France, les façons d'utiliser son épargne et son budget mensuel : acheter sa résidence principale, investir en locatif, placer en bourse, ou les combiner dans le temps.

## Langage

### Comparaison

**Scénario** :
Une suite de décisions patrimoniales (acheter, louer, investir, placer) appliquée au même ménage sur le même horizon.
_À éviter_ : stratégie, cas, option

**Logement équivalent** :
Le logement que le ménage occupe, identique dans tous les scénarios à une date donnée, qu'il en soit locataire ou propriétaire.
_À éviter_ : logement comparable

**Budget mensuel** :
Le montant que le ménage consacre chaque mois au logement et à l'épargne, identique dans tous les scénarios ; ce qui n'est pas dépensé pour le logement est placé.
_À éviter_ : capacité d'épargne, enveloppe mensuelle

**Horizon** :
L'année à laquelle les scénarios sont comparés.
_À éviter_ : durée, échéance

**Rester locataire** :
Le scénario où le ménage ne devient jamais propriétaire et place tout son surplus.
_À éviter_ : référence, scénario de référence, scénario bourse

**Épargne de précaution** :
La part de l'épargne que le ménage garde sur ses livrets pour les imprévus. Elle n'est ni placée ni comptée dans l'épargne disponible pour un achat ; le ménage peut choisir qu'elle complète un apport insuffisant, du seul montant manquant.
_À éviter_ : matelas, réserve, fonds d'urgence

**Reconstitution** :
Le retour sur les livrets de l'épargne de précaution prélevée pour un achat, avant tout nouveau placement.
_À éviter_ : remboursement, recharge

**Patrimoine liquide** :
La part du patrimoine net liquidable disponible sans vendre de bien immobilier.
_À éviter_ : épargne, cash

**Patrimoine net liquidable** :
Ce que le ménage détiendrait à l'horizon s'il vendait tout, après frais de revente, capital restant dû et impôts.
_À éviter_ : patrimoine net, patrimoine final, richesse

**Euros constants** :
Un montant ramené au pouvoir d'achat d'aujourd'hui en retirant l'inflation.
_À éviter_ : euros d'aujourd'hui, euros réels

**Euros courants** :
Un montant exprimé en euros de l'année où il est perçu ou détenu.
_À éviter_ : euros futurs, nominal

**Pension** :
Le montant net mensuel des retraites obligatoires que le ménage estime percevoir, identique dans tous les scénarios.
_À éviter_ : retraite, rente

**Revenu du patrimoine** :
Le revenu mensuel que le patrimoine verse pendant la retraite, soit en rente qui l'épuise sur la durée de la retraite, soit en préservant le capital.
_À éviter_ : revenu de retraite, rente

**Coût du logement** :
Ce que le ménage paie chaque mois pour se loger : loyer et charges s'il est locataire, taxe foncière, copropriété, entretien, gros travaux et assurance s'il est propriétaire.
_À éviter_ : charges de logement

**Reste à vivre à la retraite** :
La pension plus le revenu du patrimoine et les loyers nets, moins le coût du logement, par mois en euros constants. Il vaut zéro une année de déficit, une fois le manque pris sur l'épargne.
_À éviter_ : revenu de retraite, revenu disponible

**Déficit à la retraite** :
Ce qui manque une année de retraite quand la pension, le revenu du patrimoine et les loyers nets ne paient pas le logement. Il est pris sur les placements, puis sur les livrets ; s'ils ne suffisent pas, le scénario est écarté.
_À éviter_ : reste à vivre négatif, découvert, déficit seul (réservé au déficit foncier)

### Saisie

**Saisie** :
Les réponses du ménage sur sa situation, ses biens et le marché ; incomplète ou invalide, elle ne donne aucun résultat.
_À éviter_ : formulaire, données, profil utilisateur

**Parcours guidé** :
La suite de questions, une ou deux par écran, qui remplit l'essentiel de la saisie ; il s'ouvre au premier lancement et peut être repris depuis la Saisie.
_À éviter_ : assistant, tutoriel, questionnaire

**Étape** :
Un groupe d'écrans du parcours guidé sur un même sujet, dont le nom est affiché avec l'avancement : Vous, Budget, Logement, Locatif, Retraite.
_À éviter_ : section, page, phase

**Logement à acquérir** :
Le logement que le ménage veut acheter pour l'habiter, décrit dans la Saisie. Il devient la résidence principale dans les scénarios qui l'achètent ; dans les autres, le ménage loue le même : c'est le logement équivalent jusqu'au premier projet.
_À éviter_ : logement actuel, résidence

**Projet** :
Un déménagement que le ménage prévoit et date dans la Saisie : un départ ou un logement plus grand. Chacun est facultatif et indépendant de l'autre ; sans projet prévu, rien n'est calculé pour lui. Un projet est « incomplet » tant qu'une de ses réponses manque ou est refusée : les résultats sont alors calculés sans lui, et le disent. Le parcours guidé demande les deux projets par une seule question, dont chaque réponse est une « raison » de quitter le logement.
_À éviter_ : étape de vie, objectif

**Départ** :
Le projet de partir vivre ailleurs, à tout âge, dans un logement décrit par sa ville et sa surface. Ce logement s'appelle « Logement après le départ » ; selon le scénario, le ménage l'achète ou le loue. L'arrêt du travail se dit toujours « départ à la retraite ».
_À éviter_ : logement à la retraite, expatriation, mutation

**Logement plus grand** :
Le projet de prendre un logement plus grand ou plus cher que le logement à acquérir, dans la même ville ; un logement ni plus grand ni plus cher est refusé. Selon le scénario, le ménage l'achète ou le loue.
_À éviter_ : logement à la retraite, logement suivant, montée en gamme

**Ville type** :
Une grande ville, ou la moyenne nationale, dont le prix, le loyer et la taxe foncière au m², taxe d'ordures ménagères comprise, servent à proposer des valeurs.
_À éviter_ : ville de référence, marché

**Valeur proposée** :
Une valeur affichée en gris tant que le ménage n'a pas saisi la sienne, qui s'affiche en blanc ; elle est utilisée dans le calcul, modifiable et rétablissable.
_À éviter_ : préremplissage

**Valeur par défaut** :
La valeur d'une hypothèse de marché dans une saisie neuve : profil Prudent, paramètres avancés d'origine, aucun événement de marché. Contrairement à une valeur proposée, elle est écrite dans la saisie et ne dépend d'aucune autre réponse. Les deux taux du krach ont aussi la leur, écrite quand on choisit cet événement.
_À éviter_ : valeur proposée pour une hypothèse de marché

**Hypothèse non valide** :
Une réponse acceptée par la saisie mais avec laquelle un scénario ne peut pas être calculé (budget, apport, prix, loyer ou durée du prêt) ; les autres scénarios gardent leurs résultats.
_À éviter_ : scénario impossible, refus, erreur

**Signalement** :
La pastille rouge et la raison posées dans la Saisie sur la réponse à corriger d'une hypothèse non valide.
_À éviter_ : alerte, avertissement

**Lien de partage** :
Une adresse qui contient toute la saisie ; quiconque la reçoit peut la lire.
_À éviter_ : lien public, export

### Scénarios et événements

**Événement** :
Une décision datée qui change la situation patrimoniale du ménage : acheter, déménager, mettre en location, revendre.
_À éviter_ : action, étape, transaction

**Modèle de scénario** :
Une suite d'événements prête à l'emploi, proposée à l'utilisateur pour construire un scénario.
_À éviter_ : template, preset

**Groupe de scénarios** :
Des scénarios comparables entre eux, parce que le ménage y occupe un logement équivalent à chaque date. Un seul est affiché à la fois et deux groupes ne se comparent pas : « Je reste », toujours proposé, « Je pars, je reviens à la retraite » et « Je pars pour de bon », proposés si un départ est prévu, et « Plus-value », proposé si un logement plus grand est prévu. L'onglet Scénarios donne aux deux premiers un titre plus explicite et rappelle leur nom.
_À éviter_ : catégorie, famille, onglet

**Acheter et y vivre** :
Le scénario où le ménage achète son logement dès maintenant et le garde toute sa vie, sans revente ni rachat.
_À éviter_ : acheter la résidence principale

**Acheter, louer mon logement, puis y revenir** :
Le scénario où le ménage achète son logement, le met en location pendant son départ et y revient à la retraite.
_À éviter_ : acheter puis louer

**Acheter, revendre, racheter là-bas** :
Le scénario où le ménage revend son logement l'année du départ et en achète un autre là-bas, où il vit jusqu'à la fin de la retraite.
_À éviter_ : acheter puis revendre

**Acheter, garder et louer mon logement, acheter là-bas** :
Le scénario où le ménage met son logement en location l'année du départ et en achète un autre là-bas, où il vit jusqu'à la fin de la retraite. Le premier devient le logement gardé.
_À éviter_ : garder et racheter dans l'interface

**Acheter, revendre, racheter plus grand** :
Le scénario où le ménage revend son logement l'année où il en achète un plus grand, et y vit jusqu'à la fin de la retraite.
_À éviter_ : revendre pour monter en gamme

**Acheter, garder et louer mon logement, acheter plus grand** :
Le scénario où le ménage met son logement en location l'année où il en achète un plus grand, et y vit jusqu'à la fin de la retraite. Le premier devient le logement gardé.
_À éviter_ : garder et racheter dans l'interface

**Produit net de la revente** :
Ce qui reste d'une revente après les frais, le prêt remboursé et ses indemnités ; négatif si la vente ne rembourse pas le prêt. Il sert d'apport au logement suivant, avec les placements vendus.
_À éviter_ : plus-value, gain de la vente

**Retour** :
Le déménagement qui ramène le ménage, l'année de la retraite, dans son logement ou dans un logement loué équivalent.
_À éviter_ : réinstallation, second déménagement

**Ménage** :
La ou les personnes (une ou deux) qui achètent et empruntent ensemble, occupent la résidence principale et partagent le budget mensuel ; le champ « Acheteurs » de la Saisie les compte.
_À éviter_ : foyer, utilisateur, emprunteur

**Résidence principale** :
Le bien que le ménage achète pour l'habiter, même s'il le met en location plus tard ; au premier achat, c'est le logement à acquérir.
_À éviter_ : RP dans l'interface, logement

**Logement gardé** :
La résidence principale que le ménage met en location l'année où il en achète une autre pour l'habiter. Le logement gardé est imposé comme un bien loué, revente comprise ; le second logement devient la résidence occupée.
_À éviter_ : bien locatif, ancienne résidence

**Bien locatif** :
Un bien acheté pour être loué dès l'achat, nommé par l'utilisateur ; trois au plus.
_À éviter_ : investissement, ville

**Événement de marché** :
Une trajectoire de marché défavorable imposée (krach, stagnation, crise à la japonaise) pour voir comment chaque scénario y résiste.
_À éviter_ : stress test, scénario de marché, événement seul

**Taux imposé** :
Le taux qu'un événement de marché applique pendant ses années, à la place du taux saisi ; ceux du krach sont modifiables.
_À éviter_ : choc, taux remplaçant

**Profil** :
Un jeu d'hypothèses de marché tout fait (rendement des placements, hausse des prix immobiliers, hausse des loyers, inflation) : Pessimiste, Prudent ou Favorable ; « Personnalisé » dès qu'un de ces taux ou un paramètre avancé est modifié. Le profil choisi est enregistré dans la saisie : « Rétablir » y revient. Changer de profil garde les paramètres avancés et l'événement de marché.
_À éviter_ : scénario de marché, preset, jeu d'hypothèses
