# Ne pas revérifier un contenu déjà vérifié

La vérification durait dix minutes, dont près de huit pour Playwright, et tournait deux fois sur le même contenu : `main` exige une pull request à jour, donc la fusion produit exactement les fichiers déjà testés.

`verify` nomme le site produit d'après l'empreinte des fichiers de la révision (`app/tooling/site-verifie.ts`). Si un site de ce nom existe déjà, il est repris et publié sans relancer les tests. Il n'est déposé qu'après une vérification réussie. S'il manque ou a expiré (30 jours), tout est vérifié. Si GitHub ne répond pas, le job échoue.

L'identifiant de commit affiché dans l'application est celui de la révision vérifiée, pas toujours de la dernière (ADR 0035).

Relancer à la main toute une exécution refait les tests : le site qu'elle avait déposé n'est plus disponible.

Seuls les fichiers que ni le build ni les tests ne lisent sont exclus de l'empreinte : `docs/adr/`, `docs/agents/`, `CLAUDE.md`, `CODING_STANDARDS.md`, `GLOSSARY.md` et `LICENSE`. Les modifier seuls ne relance donc aucun test ; seules la recherche de renvois au suivi des tâches dans la documentation (`npm run docs:verifier`) et la recherche de secrets (ADR 0034), immédiates, tournent à chaque fois. `docs/research/` compte : `sources.test.ts` le lit. Un nouveau fichier compte par défaut.

Un site produit par un fork ou par Dependabot n'est jamais repris : du code non relu pourrait déposer un site sous le nom d'un autre contenu.

Les tests Playwright tournent à 390px. Seuls ceux dont le titre porte `@largeurs` (captures, alignements, débordements) tournent aussi à 768 et 1440px : le CSS n'a qu'une règle propre à une largeur. Sous 360px, le texte des sélecteurs passe de 14 à 12px, sinon l'en-tête de la Synthèse déborde là où la police s'affiche un peu plus large. Les tests d'en-tête vérifient donc aussi 320px. Le format desktop devra revoir ce choix.

## Options écartées

- **Choisir les tests selon les fichiers modifiés** : les pull requests touchent souvent le moteur, la saisie et la persistance ensemble. Le gain est faible et une régression peut passer.
- **Filtre `paths` du workflow** : le contrôle obligatoire `verify` resterait en attente et bloquerait la fusion.
- **Aucun test sur `main`** : un commit poussé sans pull request serait publié sans vérification.
