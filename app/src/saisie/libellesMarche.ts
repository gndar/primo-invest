import type { NomProfil } from '../moteur/simuler';
import type { MarcheAffiche } from './champsMarche';
import { profilDe, type EvenementMarcheSaisi } from './marche';

export const PROFILS: Record<NomProfil, string> = { pessimiste: 'Pessimiste', prudent: 'Prudent', favorable: 'Favorable' };

type LibellesEvenementMarche = { readonly nom: string; readonly mot: string; readonly debut: string; readonly fin: string | null };

export const EVENEMENTS_MARCHE: Record<EvenementMarcheSaisi['type'], LibellesEvenementMarche> = {
  krach: { nom: 'Krach', mot: 'Krach', debut: 'Krach', fin: null },
  stagnation: { nom: 'Stagnation', mot: 'Stagnation', debut: 'Début de la stagnation', fin: 'Fin de la stagnation' },
  'crise-japonaise': { nom: 'Crise à la japonaise', mot: 'Crise', debut: 'Début de la crise', fin: 'Fin de la crise' },
};

export const nomDuProfil = (affiche: MarcheAffiche) => {
  const p = profilDe(affiche);
  return p ? PROFILS[p] : 'Personnalisé';
};

export const marcheEnUnMot = (affiche: MarcheAffiche) => {
  const evenement = affiche.marche.evenementsMarche[0];
  return evenement ? EVENEMENTS_MARCHE[evenement.type].mot : nomDuProfil(affiche);
};
