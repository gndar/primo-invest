import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';

export type Cible = { readonly onglet: Onglet; readonly champ: IdChamp | 'locatifs.ajout' };

export const CIBLES: Record<RaisonModele, Cible | null> = {
  'sans-residence': { onglet: 'residence', champ: 'residence.ville' },
  'sans-bien-locatif': { onglet: 'locatifs', champ: 'locatifs.ajout' },
  'sans-demenagement': { onglet: 'residence', champ: 'suivante.ville' },
  'sans-bien-equivalent': { onglet: 'residence', champ: 'suivante.prix' },
  'achat-apres-demenagement': { onglet: 'residence', champ: 'residence.attente' },
  'achat-l-annee-du-rachat': { onglet: 'residence', champ: 'suivante.age' },
  'retraite-trop-proche': { onglet: 'menage', champ: 'menage.depart' },
  'plafond-micro-depasse': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'locatif-meuble-differe': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'retour-apres-revente': null,
  'meme-suite': null,
};
