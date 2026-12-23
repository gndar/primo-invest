# Primo Invest

Acheter son logement, investir en locatif ou rester locataire et placer son épargne : ce simulateur compare ces choix pour un premier achat immobilier en France.

> [!NOTE]
> **Version bêta.** Les calculs et l'interface peuvent encore changer, et des erreurs sont possibles. Pour en signaler une : [ouvrir une issue](https://github.com/gndar/primo-invest/issues), avec la version affichée en bas des onglets.

<p align="center">
  <a href="https://primo-invest.app"><img src="docs/captures/ouvrir.svg" width="300" alt="Ouvrir le simulateur : primo-invest.app"></a>
</p>

| Répondre aux questions | Comparer les scénarios | Voir la retraite |
|---|---|---|
| <img src="docs/captures/parcours.png" width="240" alt="Question du parcours guidé : pensez-vous quitter ce logement un jour ?"> | <img src="docs/captures/synthese.png" width="240" alt="Synthèse : meilleur scénario pour 2058 et classement des scénarios par patrimoine"> | <img src="docs/captures/retraite.png" width="240" alt="Retraite : meilleur reste à vivre et classement des scénarios par montant mensuel"> |

Les montants affichés viennent d'un ménage fictif.

## Ce qu'il compare

Le simulateur répond à deux questions :

- quel scénario laisse le plus grand patrimoine, une fois tout vendu, les prêts remboursés et les impôts payés ;
- quel scénario laisse le plus d'argent par mois à la retraite, une fois le logement payé.

Les scénarios sont rangés par groupes, selon ce que vous prévoyez :

| Groupe | Question |
|---|---|
| Je reste toute ma vie là où je suis | Vaut-il mieux louer ou acheter, avec ou sans bien locatif ? |
| Je pars de ma ville, je reviens à la retraite | Faut-il acheter avant de partir ? |
| Je pars pour de bon | Faut-il revendre son logement ou le garder en location ? |
| Plus-value | A-t-on intérêt à revendre pour acheter plus grand ? |

Dans un groupe, tous les scénarios ont le même budget mensuel et un logement équivalent chaque année. Ce qui n'est pas dépensé pour se loger est placé.

## Vos données

- Les calculs se font dans votre navigateur. Il n'y a ni compte, ni cookie, ni mesure d'audience.
- La saisie est conservée sur votre appareil.
- Un lien de partage contient toute la saisie : quiconque le reçoit peut la lire.
- L'application s'installe sur l'écran d'accueil et fonctionne hors connexion.

## Fiabilité et limites

Les règles fiscales et financières sont décrites dans des [notes de recherche](docs/research/). Les calculs sont écrits deux fois : en TypeScript dans l'application, et en Python dans un programme indépendant, l'oracle. Les deux doivent donner les mêmes montants au centime.

Le résultat dépend des hypothèses choisies et ne remplace pas l'avis d'un professionnel. Certaines règles sont simplifiées et certaines valeurs proposées sont des estimations. La loi de finances pour 2027 est appliquée avant sa promulgation. La liste complète est dans les [limites connues](docs/limites.md).

## Lancer le projet

Il faut [Node.js](https://nodejs.org) 24 ou plus récent, et [uv](https://docs.astral.sh/uv/) pour l'oracle Python.

```sh
git clone https://github.com/gndar/primo-invest.git
cd primo-invest/app
npm ci
npm run dev
```

Pour les tests et le build, installer aussi le navigateur de test :

```sh
npx playwright install chromium
npm run verify
```

`npm run verify` lance toutes les vérifications. Le build est un site statique, dans `app/dist/`, qui peut être publié chez n'importe quel hébergeur.

## Langages

| Langage | Usage |
|---|---|
| TypeScript | Application et moteur de calcul, avec React et Vite |
| CSS | Mise en forme, avec CSS Modules |
| Python | Oracle : second calcul indépendant, qui vérifie le premier |

## Structure

```text
app/        application web (React, TypeScript, Vite)
  src/moteur/   calculs, sans dépendance à l'interface
  src/saisie/   questions, valeurs proposées et contrôles
oracle/     calculs de référence en Python et cas de test
docs/       décisions (adr/), sources (research/) et limites
```

## Contribuer

Lire d'abord [CODING_STANDARDS.md](CODING_STANDARDS.md) et le [glossaire](GLOSSARY.md). Pour une règle fiscale, joindre la source officielle. N'utiliser que des montants fictifs dans les exemples.

## Licence

[MIT](LICENSE)
