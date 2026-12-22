import type { NomModele } from '../saisie/groupes';

const PAR_MODELE: Record<NomModele, string> = {
  'Rester locataire': 'Vous n’achetez jamais et investissez en bourse votre épargne, hors épargne de précaution.',
  'Acheter et y vivre': 'Vous achetez votre logement dès maintenant et vous le gardez toute votre vie.',
  'Louer puis acheter': 'Vous restez locataire quelques années, puis vous achetez votre logement.',
  'Locataire + bien locatif': 'Vous restez locataire et achetez un bien pour le mettre en location.',
  'Investir avant d’habiter': 'Vous achetez d’abord un bien à louer, puis votre résidence principale.',
  'Résidence principale puis locatif': 'Vous achetez d’abord votre logement, puis un bien à louer.',
  'Acheter, louer mon logement, puis y revenir': 'Vous achetez votre logement. Pendant votre départ, vous le mettez en location et vous louez un autre logement. À la retraite, vous revenez chez vous.',
  'Acheter, revendre, racheter là-bas': 'Vous achetez votre logement. L’année de votre départ, vous le revendez et vous en achetez un autre là-bas, où vous vivez ensuite, retraite comprise.',
  'Acheter, garder et louer mon logement, acheter là-bas': 'Vous achetez votre logement. L’année de votre départ, vous le mettez en location et vous en achetez un autre là-bas, où vous vivez ensuite, retraite comprise.',
  'Acheter, revendre, racheter plus grand': 'Vous achetez votre logement. L’année du déménagement, vous le revendez sans impôt sur la plus-value et vous en achetez un plus grand, où vous vivez ensuite, retraite comprise.',
  'Acheter, garder et louer mon logement, acheter plus grand': 'Vous achetez votre logement. L’année du déménagement, vous le mettez en location et vous en achetez un plus grand, où vous vivez ensuite, retraite comprise.',
};

export const EXPLICATIONS = Object.entries(PAR_MODELE).map(([nom, explication]) => ({ nom, explication }));
