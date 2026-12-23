# Version affichée et publiée

Un signalement doit désigner le code exact. Le bas de chaque onglet affiche donc `Version 0.1.0-beta (80c597d)` : le numéro vient de `app/package.json`, l'identifiant est celui du commit construit par la CI. L'identifiant suffit si quelqu'un oublie de changer le numéro.

La CI le donne au build par `VITE_REVISION`. Un build lancé ailleurs n'affiche que le numéro : il peut contenir des modifications non commitées.

Dans une pull request, GitHub fait vérifier un commit de fusion temporaire, et `main` reprend le site ainsi construit (ADR 0025). L'identifiant retenu est donc celui du dernier commit de la branche, s'il a exactement le même contenu. Sinon, c'est celui du commit vérifié. Quand un changement ne touche que des fichiers exclus de l'empreinte, le site garde l'identifiant précédent : son contenu n'a pas changé.

Après une mise en production contrôlée, le job `version` crée la version GitHub `v<numéro>` si elle n'existe pas. Un numéro avec un suffixe, comme `-beta`, donne une préversion. Une version existante n'est jamais modifiée.

Les captures de référence masquent le bas de page, sans retirer sa place : sinon, chaque changement de numéro ou de commit demanderait de les refaire (ADR 0012). Un test Playwright vérifie son texte.

## Options écartées

- **Refuser en CI une application modifiée sans nouveau numéro** : deux pull requests ouvertes en même temps se gêneraient.
- **Numéro seul** : un oubli donnerait le même numéro à deux applications différentes.
