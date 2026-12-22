import type { Entree, RaisonInfaisabilite } from '../moteur/simuler';
import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';
import { estHabite, estProjet, PROJETS, type Habite, type Projet } from './saisie';
import { NOM_RESIDENCE, NOMS_PROJETS } from './verifier';

export type Cible = { readonly onglet: Onglet; readonly champ: IdChamp | 'locatifs.ajout' };

export type Signalements = ReadonlyMap<Cible['champ'], readonly string[]>;

type CibleDuModele = Cible | null | ((projet: Projet) => Cible);

const CIBLES: Record<RaisonModele, CibleDuModele> = {
  'sans-residence': { onglet: 'logement', champ: 'logementAAcquerir.ville' },
  'sans-bien-locatif': { onglet: 'locatifs', champ: 'locatifs.ajout' },
  'sans-demenagement': { onglet: 'logement', champ: 'depart.prevu' },
  'sans-bien-equivalent': (projet) => ({ onglet: 'logement', champ: `${projet}.prix` }),
  'achat-apres-demenagement': { onglet: 'logement', champ: 'logementAAcquerir.attente' },
  'achat-l-annee-du-rachat': (projet) => ({ onglet: 'logement', champ: `${projet}.age` }),
  'retraite-trop-proche': { onglet: 'menage', champ: 'menage.depart' },
  'plafond-micro-depasse': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'locatif-meuble-differe': { onglet: 'locatifs', champ: 'locatifs.0.regime' },
  'retour-apres-revente': null,
  'meme-suite': null,
};

const projetDuBien = (nom: string) => PROJETS.find((p) => NOMS_PROJETS[p] === nom);

export function cibleDuModele({ biens = [] }: Entree, raison: RaisonModele): Cible | null {
  const cible = CIBLES[raison];
  if (typeof cible !== 'function') return cible;
  const [projet] = biens.flatMap((b) => projetDuBien(b.nom) ?? []);
  if (!projet) throw new Error(`aucun projet\u202f: ${raison}`);
  return cible(projet);
}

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
