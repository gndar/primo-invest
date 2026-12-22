import type { Entree, RaisonInfaisabilite } from '../moteur/simuler';
import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';
import { NOMS_PROJETS } from './projets';
import { estHabite, estProjet, PROJETS, type Habite } from './saisie';
import { NOM_RESIDENCE } from './verifier';

export type Cible = { readonly onglet: Onglet; readonly champ: IdChamp | 'locatifs.ajout' };

export type Signalements = ReadonlyMap<Cible['champ'], readonly string[]>;

export const CIBLES_DES_MODELES: Readonly<Record<RaisonModele, Cible>> = {
  'sans-bien-locatif': { onglet: 'locatifs', champ: 'locatifs.ajout' },
  'retraite-trop-proche': { onglet: 'menage', champ: 'menage.departALaRetraite' },
  'plafond-micro-depasse': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'locatif-meuble-differe': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
};

const projetDuBien = (nom: string) => PROJETS.find((p) => NOMS_PROJETS[p].logement === nom);

type IdGroupe = Habite | `locatifs.${number}`;

function groupeDuBien({ biens = [] }: Entree, nom: string): IdGroupe {
  if (nom === NOM_RESIDENCE) return 'logementAAcquerir';
  const projet = projetDuBien(nom);
  if (projet) return projet;
  const rang = biens.filter((b) => b.nom !== NOM_RESIDENCE && !projetDuBien(b.nom)).findIndex((b) => b.nom === nom);
  if (rang < 0) throw new Error(`bien inconnu\u202f: ${nom}`);
  return `locatifs.${rang}`;
}

const ciblerGroupe = (groupe: IdGroupe, champ: IdChamp): Cible => ({ onglet: estHabite(groupe) ? 'logement' : 'locatifs', champ });

export function cibleACorriger(entree: Entree, raison: RaisonInfaisabilite): Cible {
  if (raison.code === 'deficit-retraite-non-finance') return { onglet: 'menage', champ: 'menage.pension' };
  if (raison.bien === null) return { onglet: 'menage', champ: 'menage.budget' };
  const groupe = groupeDuBien(entree, raison.bien);
  return ciblerGroupe(groupe, champDuBien(groupe, raison, entree.anneeDepart));
}

function champDuBien(groupe: IdGroupe, { code, annee }: RaisonInfaisabilite, anneeDepart: number): IdChamp {
  const finance = estProjet(groupe) ? 'logementAAcquerir' : groupe;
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
