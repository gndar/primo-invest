# Persistance et partage : un seul format versionné, refusé dès qu'il diffère

La saisie est conservée dans le stockage local à chaque modification, et partagée par un lien `/#simulation=…`. Les deux portent le même contenu, `{ version, saisie }` en JSON ; le lien le compresse en gzip puis l'écrit en base64url. Le navigateur fournit la compression, sans bibliothèque.

- **Ce qui est partagé.** Tout l'objet `Saisie`, et rien d'autre : ménage, logements, biens, hypothèses de marché, événement de marché, mode et durée de la retraite. Ces réglages y sont déjà et changent les résultats. L'horizon, l'unité (euros constants ou courants) et les courbes choisies sont des réglages de lecture : ils ne sont ni conservés ni partagés. L'unité est commune à la Synthèse et à la Retraite. Elle ne change pas le reste à vivre ni son classement, toujours en euros constants : une moyenne en euros courants mélangerait des années de pouvoir d'achat différent. L'année de départ reste celle de l'appareil : un lien ouvert une autre année est recalculé à partir de cette année-là, et un événement de marché devenu passé est refusé par `verifier`.
- **Pas de seconde liste de champs.** Le contenu lu est comparé à `SAISIE_VIDE`, qui sert de modèle : mêmes champs, mêmes types. Tout champ que l'on tape, hypothèses de marché comprises, accepte un nombre, un texte ou `null`. Un champ ajouté à la saisie entre donc dans le format sans autre geste.
- **Refuser.** Version inconnue, champ manquant ou inconnu, mauvais type, contenu de plus de 64Ko une fois décompressé, lien tronqué ou modifié (somme de contrôle gzip) : rien n'est lu, la raison est affichée. L'écriture passe par le même contrôle, pour ne jamais produire un contenu que la lecture refuserait. Une saisie incomplète ou invalide au sens de `verifier` n'est pas un contenu corrompu : elle se conserve et se partage telle quelle.
- **Ne rien effacer sans accord.** Une saisie conservée illisible reste en place jusqu'à ce que l'utilisateur demande de l'effacer. Un lien ne remplace une saisie présente et différente qu'après accord ; une saisie vide, même conservée, est remplacée sans demander. Le fragment est retiré de l'adresse une fois la décision prise. Si l'écriture échoue, un message reste affiché.
- **Plusieurs fenêtres.** Une fenêtre reprend la saisie changée dans une autre, pour ne pas l'écraser avec la sienne. Si l'autre l'a effacée, elle garde la sienne à l'écran et prévient qu'elle n'est plus conservée, jusqu'à la modification suivante.

## Changer le modèle de la saisie

`app/test/fixtures/partage/` garde un lien figé par version, qui remplit chaque champ. Ajouter, retirer ou renommer un champ fait échouer leur lecture. Si la version courante a été publiée, augmenter `VERSION`, convertir le contenu précédent dans `lire` (un champ ajouté vaut `null`, « non répondu ») et figer un lien de la nouvelle version à côté des autres. Si elle ne l'a pas été, régénérer son lien.

La version 2 renomme `stressTests` en `evenementsMarche`, pour que le code emploie le terme du glossaire, et ajoute la crise à la japonaise.

La version 3 ajoute au krach ses deux taux, bourse et immobilier. Un krach des versions 1 et 2 reçoit −45% et −10%, et non `null` : la valeur était imposée, pas laissée sans réponse, et `null` retirerait les résultats d'une saisie jusque-là complète. Ces taux remplacent −42,68% et −9,3% : les résultats d'un ancien lien qui contient un krach changent donc légèrement. Un krach d'une ancienne version qui porte déjà des taux est refusé.

La version 4 ajoute le profil choisi, l'un des trois noms ; un profil absent ou inconnu est refusé. Pour les versions précédentes, il est déduit des quatre taux que les profils distinguent : le profil qui en partage le plus, Prudent si plusieurs sont à égalité. Cette déduction n'existe que dans la conversion et ne change aucune autre valeur.

La version 5 renomme `residence` en `logementAAcquerir` et `suivante` en `logementALaRetraite`, les termes du glossaire pour les deux logements décrits dans la Saisie. Renommer ne change aucune valeur. Un contenu d'une version précédente qui porte déjà l'un des nouveaux noms est refusé.

Elle ajoute aussi la réponse à « Déménagement prévu ». Pour les versions précédentes, elle est déduite des valeurs : « Oui » si une ville ou une surface saisie pour la retraite diffère de celle du logement à acquérir, sinon `null`. « Non » n'est jamais déduit : la question n'avait pas été posée, le parcours la posera, et le calcul reste sans déménagement. Un contenu d'une version précédente qui porte déjà cette réponse est refusé.

Elle distingue enfin « pas encore répondu » de « Non » pour les biens locatifs : `locatifs` accepte `null`. C'est la seule valeur convertie : une liste vide d'une version précédente devient `null`, jamais « Non », car la question n'avait pas été posée. Une liste qui contient des biens est gardée telle quelle et vaut « Oui ». Un contenu d'une version précédente dont la liste vaut déjà `null` est refusé.

La version 6 remplace `logementALaRetraite` par deux projets, `depart` et `logementPlusGrand`, chacun avec sa réponse (`prevu`), sa date et ses montants. L'ancien logement va en entier dans un seul projet : « Départ » si sa ville est saisie et diffère de celle du logement à acquérir, « Logement plus grand » sinon, même plus petit et moins cher : ses valeurs sont gardées et la Saisie le refuse (ADR 0019). Si ni la ville ni la surface n'étaient saisies, rien ne dit lequel des deux était prévu : les valeurs vont dans « Départ », dont la ville est alors demandée. La réponse suit les valeurs. L'autre projet reste sans réponse, sauf si l'ancienne était « Non » : la question portait sur tout changement de logement, « Non » vaut donc pour les deux. La seule valeur abandonnée est la ville d'un logement plus grand, identique à celle du logement à acquérir. Elle renomme aussi l'âge de départ à la retraite du ménage, `depart`, en `departALaRetraite`, pour ne pas le confondre avec le projet « Départ ». Sa valeur est gardée. Un contenu d'une version précédente qui porte déjà l'un des nouveaux noms est refusé.

La version 7 ajoute au ménage la réponse à « Utiliser l'épargne de précaution si l'apport ne suffit pas » (ADR 0030). Pour les versions précédentes, elle vaut `null` : la question n'avait pas été posée, l'option reste désactivée et aucun résultat ne change. Un contenu d'une version précédente qui porte déjà cette réponse est refusé.

Chaque conversion mène à la version suivante et `lire` les enchaîne : une nouvelle version n'en ajoute qu'une.

## Options écartées

- **Base64 sans compression** : lien environ deux fois et demie plus long, plus exposé à être coupé par certaines messageries.
- **Compléter un champ absent par `null` sans changer de version** : un lien abîmé passerait pour une saisie incomplète.
- **Ouvrir un lien sans l'enregistrer, à côté de sa propre saisie** : demande de gérer deux saisies, à rouvrir si le besoin apparaît.
