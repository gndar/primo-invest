# React, TypeScript et la charte de sports-data

Front en React + TypeScript strict + Vite, CSS Modules et tokens, Recharts, thème sombre uniquement : la charte et les composants de sports-data sont copiés, pas partagés, pour qu'aucun changement ne touche l'autre dépôt. Le moteur de calcul est un module TypeScript pur, sans dépendance à l'UI.

## Options écartées

- **Rust / WebAssembly** : aucun gain de performance utile (une simulation complète prend moins d'une milliseconde en JS), bundle plus lourd, pas de bibliothèque de graphiques mature.
- **Svelte / Solid** : plus légers, mais il faudrait réécrire la charte pour un gain modeste à cette taille d'application.
