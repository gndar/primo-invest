# Règles
- Respecter `CODING_STANDARDS.md`.
- Aucune modification hors de ce dépôt.
- Les valeurs d'exemple (tests, captures, démonstration) sont fictives : ne pas redemander (ADR 0010).

# Structure
- `app/` : application web (npm, configurations, `src/`, `test/`, `e2e/`, `tooling/`). Lancer les commandes npm depuis `app/`.
- `oracle/` : oracle Python indépendant et cas de référence (`oracle/cas/`).
- `docs/` : ADR, notes de recherche, documentation des agents (dont `docs/agents/agent-browser.md`).

# Objectif
Publier un repo pour simuler des schémas d'investissements pour un primo-investisseur. Le simulateur doit être mobile-first, il basculera dans un format desktop plus tard. Le repo Github a vocation à devenir public.

# Sous-agents
Tu agis en tant qu'orchestrateur pour déployer et faire évoluer l'app. Ta fenêtre de contexte est précieuse. Pour toutes tes tâches, utilise autant de sous-agents que nécessaire, définis-les si besoin. Privilégie les agents à coordonner à une action directe pour pouvoir effectuer de longues sessions avec un contexte limité.

## Agent skills

### Issue tracker

Les tâches sont suivies dans GitHub Issues (gndar/primo-invest), via le CLI `gh`. Voir `docs/agents/issue-tracker.md`.

### Triage labels

Les cinq labels par défaut (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). Voir `docs/agents/triage-labels.md`.

### Domain docs

Un seul contexte : `GLOSSARY.md` et `docs/adr/` à la racine. Voir `docs/agents/domain.md`.
