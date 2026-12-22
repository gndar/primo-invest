import type { Entree, RaisonInfaisabilite } from '../moteur/simuler';
import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';
import { estHabite, type Habite } from './saisie';
import { NOM_RESIDENCE, NOM_LOGEMENT_A_LA_RETRAITE } from './verifier';

export type Cible = { readonly onglet: Onglet; readonly champ: IdChamp | 'locatifs.ajout' };

export type Signalements = ReadonlyMap<Cible['champ'], readonly string[]>;

export const CIBLES: Record<RaisonModele, Cible | null> = {
  'sans-residence': { onglet: 'logement', champ: 'logementAAcquerir.ville' },
  'sans-bien-locatif': { onglet: 'locatifs', champ: 'locatifs.ajout' },
  'sans-demenagement': { onglet: 'logement', champ: 'logementALaRetraite.demenagement' },
  'sans-bien-equivalent': { onglet: 'logement', champ: 'logementALaRetraite.prix' },
  'achat-apres-demenagement': { onglet: 'logement', champ: 'logementAAcquerir.attente' },
  'achat-l-annee-du-rachat': { onglet: 'logement', champ: 'logementALaRetraite.age' },
  'retraite-trop-proche': { onglet: 'menage', champ: 'menage.depart' },
  'plafond-micro-depasse': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'locatif-meuble-differe': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'retour-apres-revente': null,
  'meme-suite': null,
};

type IdGroupe = Habite | `locatifs.${number}`;

function groupeDuBien({ biens = [] }: Entree, nom: string): IdGroupe {
  if (nom === NOM_RESIDENCE) return 'logementAAcquerir';
  if (nom === NOM_LOGEMENT_A_LA_RETRAITE) return 'logementALaRetraite';
  const rang = biens.filter((b) => b.nom !== NOM_RESIDENCE && b.nom !== NOM_LOGEMENT_A_LA_RETRAITE).findIndex((b) => b.nom === nom);
  if (rang < 0) throw new Error(`bien inconnu\u202f: ${nom}`);
  return `locatifs.${rang}`;
}

const ciblerGroupe = (groupe: IdGroupe, champ: IdChamp): Cible => ({ onglet: estHabite(groupe) ? 'logement' : 'locatifs', champ });

export function cibleACorriger(entree: Entree, raison: RaisonInfaisabilite): Cible {
  if (raison.bien === null) return { onglet: 'menage', champ: 'menage.budget' };
  const groupe = groupeDuBien(entree, raison.bien);
  return ciblerGroupe(groupe, champDuBien(groupe, raison, entree.anneeDepart));
}

function champDuBien(groupe: IdGroupe, { code, annee }: RaisonInfaisabilite, anneeDepart: number): IdChamp {
  const finance = groupe === 'logementALaRetraite' ? 'logementAAcquerir' : groupe;
  switch (code) {
    case 'statut-lmp':
      return `${groupe}.loyer`;
    case 'duree-hcsf':
      return `${finance}.dureePret`;
    case 'apport-superieur-a-l-epargne':
    case 'apport-inferieur-aux-frais':
      return annee === anneeDepart ? `${finance}.apport` : `${groupe}.prix`;
    default:
      return `${groupe}.prix`;
  }
}
