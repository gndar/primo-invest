import { GROUPES } from '../saisie/groupes';
import type { Projet } from '../saisie/saisie';

type GroupeExplique = (typeof GROUPES)[number];

type Textes = {
  readonly [G in GroupeExplique as G['nom']]: { readonly titre: string; readonly question: string; readonly scenarios: Readonly<Record<G['modeles'][number]['nom'], string>> };
};

const TOUJOURS_PROPOSE = 'Ce groupe est toujours proposé.';

const POUR_AFFICHER: Readonly<Record<Projet, string>> = {
  depart: 'Pour l’afficher\u202f: dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202fDépart prévu\u202f», puis indiquez l’âge, la ville et la surface.',
  logementPlusGrand: 'Pour l’afficher\u202f: dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202fLogement plus grand prévu\u202f», puis indiquez l’âge et la surface.',
};

const TEXTES: Textes = {
  'Je reste': {
    titre: 'Je reste toute ma vie là où je suis',
    question: 'Si vous gardez le même logement toute votre vie, vaut-il mieux le louer ou l’acheter\u202f?',
    scenarios: {
      'Rester locataire': 'Vous louez votre logement toute votre vie et vous n’achetez rien. Votre épargne est placée en bourse, sauf votre épargne de précaution.',
      'Acheter et y vivre': 'Vous achetez votre logement dès maintenant et vous y vivez toute votre vie.',
      'Louer puis acheter': 'Vous louez votre logement pendant quelques années. Vous en achetez ensuite un équivalent et vous y vivez toute votre vie.',
      'Locataire + bien locatif': 'Vous louez votre logement toute votre vie. Dès maintenant, vous achetez un autre bien et vous le mettez en location.',
      'Investir avant d’habiter': 'Vous louez votre logement et vous achetez un autre bien, que vous mettez en location. Plus tard, vous achetez un logement équivalent au vôtre et vous y vivez toute votre vie. Si vous avez saisi plusieurs biens locatifs, seul le premier est acheté.',
      'Résidence principale puis locatif': 'Vous achetez votre logement dès maintenant et vous y vivez toute votre vie. Plus tard, vous achetez un autre bien et vous le mettez en location. Si vous avez saisi plusieurs biens locatifs, seul le premier est acheté.',
    },
  },
  'Je pars, je reviens à la retraite': {
    titre: 'Je pars de ma ville, je reviens à la retraite',
    question: 'Si vous partez vivre ailleurs jusqu’à la retraite, faut-il acheter votre logement avant de partir\u202f?',
    scenarios: {
      'Rester locataire': 'Vous n’achetez rien. Vous louez votre logement, puis un autre là-bas. À la retraite, vous revenez et vous louez un logement équivalent au premier.',
      'Acheter, louer mon logement, puis y revenir': 'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le mettez ensuite en location et vous louez un logement là-bas. À la retraite, vous revenez vivre chez vous.',
      'Locataire + bien locatif': 'Vous louez votre logement, puis un autre là-bas. À la retraite, vous revenez et vous louez un logement équivalent au premier. Dès maintenant, vous achetez un autre bien et vous le mettez en location.',
    },
  },
  'Je pars pour de bon': {
    titre: 'Je pars pour de bon',
    question: 'Si vous partez vivre ailleurs sans revenir, faut-il acheter votre logement, puis le revendre ou le garder\u202f?',
    scenarios: {
      'Rester locataire': 'Vous n’achetez rien. Vous louez votre logement, puis un autre là-bas, où vous vivez ensuite toute votre vie.',
      'Acheter, revendre, racheter là-bas': 'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le revendez alors et vous achetez un logement là-bas, où vous vivez ensuite toute votre vie.',
      'Acheter, garder et louer mon logement, acheter là-bas': 'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le mettez alors en location et vous achetez un logement là-bas, où vous vivez ensuite toute votre vie.',
    },
  },
  'Plus-value': {
    titre: 'Plus-value',
    question: 'Avez-vous intérêt à revendre votre logement pour en acheter un plus grand\u202f?',
    scenarios: {
      'Rester locataire': 'Vous n’achetez rien. Vous louez votre logement, puis un plus grand dans la même ville, où vous vivez ensuite toute votre vie.',
      'Acheter, revendre, racheter plus grand': 'Vous achetez votre logement et vous y vivez quelques années. Vous le revendez ensuite, sans impôt sur la plus-value, et vous en achetez un plus grand, où vous vivez toute votre vie.',
      'Acheter, garder et louer mon logement, acheter plus grand': 'Vous achetez votre logement et vous y vivez quelques années. Vous le mettez ensuite en location et vous en achetez un plus grand, où vous vivez toute votre vie.',
    },
  },
};

export const EXPLICATIONS = GROUPES.map(({ nom, projet, modeles }) => {
  const { titre, question, scenarios }: { readonly titre: string; readonly question: string; readonly scenarios: Readonly<Record<string, string>> } = TEXTES[nom];
  return {
    nom,
    titre,
    question,
    apparition: projet === null ? TOUJOURS_PROPOSE : POUR_AFFICHER[projet],
    scenarios: modeles.map((m) => ({ nom: m.nom, explication: scenarios[m.nom]! })),
  };
});
