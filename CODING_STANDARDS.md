# Coding standards

## Règles d'or
- Aucun texte descriptif dans le code : le code fait foi. Le pourquoi d'un choix va dans un ADR (`docs/adr/`).
- Dépôt fait pour être repris par d'autres : propre, bien structuré, lisible sans explication.
- Un concept porte un seul nom, celui de `GLOSSARY.md`, dans l'interface, les types, les champs, l'oracle, les tests et la documentation. Quand le terme change, tout est renommé dans la même pull request, format de la saisie compris : on augmente sa version et on convertit l'ancienne (ADR 0020). Un ancien nom ne survit que dans cette conversion et ses tests.
- Modules profonds : une interface petite qui cache beaucoup de comportement (https://www.aihero.dev/skills-codebase-design).
- La documentation ne cite aucun ticket ni aucune pull request : un fork n'y a pas accès. Écrire « prévu pour plus tard ». `npm run docs:verifier` le refuse, sauf dans les fichiers de méthode (`docs/agents/`, `CLAUDE.md`, ce fichier).
- Aucune donnée personnelle dans le dépôt (villes choisies, revenus, apports, prix).
- Aucun calcul publié sans vérification indépendante (ADR 0008).
- Typographie : pas d'espace entre un nombre et `%` ou `€` (`5%`, `75k€`). Espace fine insécable (U+202F) avant `:`, `;`, `!`, `?`.
- Libellés sans virgule superflue : « Reste à vivre en 2059 en euros constants », pas « Reste à vivre en 2059, euros constants ».

## Tests
- Un bon test vérifie un comportement observable par l'interface publique d'un module, jamais un détail interne. La valeur attendue vient d'une source indépendante : l'oracle, un exemple chiffré, la spec. Jamais recalculée comme le code la calcule.
- `npm run verify` est la seule porte : documentation, typecheck, lint, tests et cas de l'oracle, Vitest, build, Playwright. Elle tourne en CI à chaque pull request et sur `main`, sauf si ce contenu a déjà été vérifié : le site testé est alors repris (ADR 0025). La CI y ajoute une recherche de secrets dans l'historique (ADR 0034).
- Un test Playwright tourne à 390px. S'il vérifie une mise en page (alignement, débordement, capture), ajouter `@largeurs` à son titre : il tourne aussi à 768 et 1440px (ADR 0025).
- Déterminisme : le moteur (`app/src/moteur/`) ne lit ni l'horloge ni le hasard ; une date ou une graine est une entrée. Fuseau, langue et graine de fast-check sont fixés par la configuration de Vitest (ADR 0013).

### Ajouter un cas d'oracle
1. Écrire le calcul dans `oracle/oracle/` à partir de la note de recherche, sans lire le code TypeScript.
2. Déclarer le cas dans `oracle/oracle/cas.py` : chemin du fichier, `nom`, `fonction`, `entree`, `attendu` (montants en chaîne au centime).
3. Si la règle est nouvelle, écrire dans `oracle/tests/` un exemple calculé à la main (`npm run oracle:tester`).
4. `npm run oracle`, puis commiter les fichiers de `oracle/cas/`.
5. Si `fonction` est nouvelle, l'associer au moteur dans `app/test/oracle/harnais.ts`. Le moteur doit reproduire chaque champ attendu au centime.

### Ajouter un invariant
Dans `app/test/invariants.test.ts`, une propriété fast-check sur l'interface publique du moteur, toujours avec `await fc.assert(...)` : fast-check 5 est asynchrone et un `assert` sans `await` ne fait jamais échouer le test.

### Ajouter une capture
1. Dans `app/e2e/captures.spec.ts`, ouvrir l'écran avec l'horloge figée des fixtures, attendre `document.fonts.ready`, puis `expect(page).toHaveScreenshot(...)`. Avec `@largeurs` dans son titre, la capture est prise à 390, 768 et 1440px.
2. Pousser la branche, puis `npm run captures:maj` ; relire les images de `app/e2e/__screenshots__/` avant de les commiter. Les captures ne sont comparées qu'en CI (ADR 0012).

## Pull requests
- Une pull request qui change l'application change aussi `version` dans `app/package.json`, depuis `app/` : `npm version <numéro> --no-git-tag-version`. Correction : dernier chiffre. Nouveauté ou règle de calcul modifiée : deuxième chiffre (ADR 0035).
- Toute pull request, création comme description, passe par le skill `/pr`.
- Chaque ticket traité par une pull request y est lié par `Closes #n` dans sa description, pour être fermé à la fusion.
