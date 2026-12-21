# Cotisation foncière des locations meublées : saisie par bien, due une fois par ménage

Un loueur en meublé doit la cotisation foncière des entreprises (CFE), un bailleur nu non (`docs/research/lmnp.md` A.5). L'ignorer avantageait le meublé dans le choix du régime par défaut.

Le montant dépend de la commune et ne se calcule pas depuis les autres saisies. Le ménage le saisit pour chaque bien meublé (`meublee.cfe`), comme s'il était son seul meublé. Le champ est obligatoire : son absence est refusée, jamais lue comme 0. Le formulaire propose une estimation datée par ville (`docs/research/valeurs-proposees.md` B.12).

Le moteur décide quand et combien de fois la cotisation est due :

- rien l'année de création, ni quand les recettes de l'avant-dernière année ne dépassent pas 5 000€ pour l'ensemble des meublés ;
- pour des biens loués à l'année, une seule cotisation, celle du bien aux plus fortes recettes, que les biens soient ou non dans la même commune : le locataire dispose du logement, seule la cotisation minimum du principal établissement reste due ;
- chaque meublé de tourisme paie la sienne : il reste sous le contrôle du loueur.

Elle suit les prix, comme la base minimum que la loi revalorise chaque année sur l'inflation. Elle est déductible au réel seulement et compte dans les impôts payés.

## Options écartées

- **Additionner les cotisations de tous les biens** : plus simple, mais ferait payer deux ou trois fois la cotisation minimum.
- **Un seul montant pour le ménage** : la cotisation change avec le bien principal et sa commune, et les scénarios ne contiennent pas tous les mêmes biens.
- **Proposer 0** : fausserait le choix entre nu et meublé sans que rien ne le dise.
