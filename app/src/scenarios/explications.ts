import type { NomModele } from '../saisie/modeles';

const PAR_MODELE: Record<NomModele, string> = {
  'Rester locataire': 'Vous n’achetez jamais et investissez en bourse votre épargne, hors épargne de précaution. Si vous déménagez, vous louez votre nouveau logement.',
  'Acheter la résidence principale': 'Vous achetez votre logement dès maintenant. Si vous déménagez, vous le revendez pour en racheter un.',
  'Louer puis acheter': 'Vous restez locataire quelques années, puis vous achetez votre logement. Si vous déménagez, vous le revendez pour en racheter un.',
  'Acheter puis redevenir locataire': 'Vous achetez votre logement dès maintenant. Quand vous déménagez, vous le revendez, vous placez l’argent de la vente et vous louez votre nouveau logement.',
  'Acheter puis louer la résidence principale': 'Vous achetez votre logement. Quand vous déménagez, vous le gardez pour le mettre en location et vous louez votre nouveau logement.',
  'Locataire + bien locatif': 'Vous restez locataire et achetez un bien pour le mettre en location. Si vous déménagez, vous louez votre nouveau logement.',
  'Investir avant d’habiter': 'Vous achetez d’abord un bien à louer, puis votre résidence principale. Si vous déménagez, vous la revendez pour en racheter une.',
  'Résidence principale puis locatif': 'Vous achetez d’abord votre logement, puis un bien à louer. Si vous déménagez, vous revendez votre logement pour en racheter un.',
};

export const EXPLICATIONS = Object.entries(PAR_MODELE).map(([nom, explication]) => ({ nom, explication }));
