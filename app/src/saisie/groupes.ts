import { ACHETER_ET_Y_VIVRE, ACHETER_LOUER_PUIS_REVENIR, GARDER_ET_RACHETER_LA_BAS, GARDER_ET_RACHETER_PLUS_GRAND, INVESTIR_AVANT_D_HABITER, LOCATAIRE_ET_BIEN_LOCATIF, LOUER_PUIS_ACHETER, RESIDENCE_PUIS_LOCATIF, RESTER_LOCATAIRE, REVENDRE_ET_RACHETER_LA_BAS, REVENDRE_ET_RACHETER_PLUS_GRAND, type Groupe } from './modeles';

export const GROUPES = [
  {
    nom: 'Je reste',
    projet: null,
    modeles: [RESTER_LOCATAIRE, ACHETER_ET_Y_VIVRE, LOUER_PUIS_ACHETER, LOCATAIRE_ET_BIEN_LOCATIF, INVESTIR_AVANT_D_HABITER, RESIDENCE_PUIS_LOCATIF],
  },
  {
    nom: 'Je pars, je reviens à la retraite',
    projet: 'depart',
    retourALaRetraite: true,
    modeles: [RESTER_LOCATAIRE, ACHETER_LOUER_PUIS_REVENIR, LOCATAIRE_ET_BIEN_LOCATIF],
  },
  {
    nom: 'Je pars pour de bon',
    projet: 'depart',
    retourALaRetraite: false,
    modeles: [RESTER_LOCATAIRE, REVENDRE_ET_RACHETER_LA_BAS, GARDER_ET_RACHETER_LA_BAS],
  },
  {
    nom: 'Plus-value',
    projet: 'logementPlusGrand',
    retourALaRetraite: false,
    modeles: [RESTER_LOCATAIRE, REVENDRE_ET_RACHETER_PLUS_GRAND, GARDER_ET_RACHETER_PLUS_GRAND],
  },
] as const satisfies readonly Groupe[];

export type NomGroupe = (typeof GROUPES)[number]['nom'];

export type NomModele = (typeof GROUPES)[number]['modeles'][number]['nom'];
