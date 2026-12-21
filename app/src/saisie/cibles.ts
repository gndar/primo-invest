import type { Entree, RaisonInfaisabilite } from '../moteur/simuler';
import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';
import { NOM_RESIDENCE, NOM_SUIVANTE } from './verifier';

export type Cible = { readonly onglet: Onglet; readonly champ: IdChamp | 'locatifs.ajout' };

export type Signalements = ReadonlyMap<Cible['champ'], readonly string[]>;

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

type IdGroupe = 'residence' | 'suivante' | `locatifs.${number}`;

function groupeDuBien({ biens = [] }: Entree, nom: string): IdGroupe {
  if (nom === NOM_RESIDENCE) return 'residence';
  if (nom === NOM_SUIVANTE) return 'suivante';
  const rang = biens.filter((b) => b.nom !== NOM_RESIDENCE && b.nom !== NOM_SUIVANTE).findIndex((b) => b.nom === nom);
  if (rang < 0) throw new Error(`bien inconnu\u202f: ${nom}`);
  return `locatifs.${rang}`;
}

const ciblerGroupe = (groupe: IdGroupe, champ: IdChamp): Cible => ({ onglet: groupe === 'residence' || groupe === 'suivante' ? 'residence' : 'locatifs', champ });

export function cibleACorriger(entree: Entree, raison: RaisonInfaisabilite): Cible {
  if (raison.bien === null) return { onglet: 'menage', champ: 'menage.budget' };
  const groupe = groupeDuBien(entree, raison.bien);
  return ciblerGroupe(groupe, champDuBien(groupe, raison, entree.anneeDepart));
}

function champDuBien(groupe: IdGroupe, { code, annee }: RaisonInfaisabilite, anneeDepart: number): IdChamp {
  const finance = groupe === 'suivante' ? 'residence' : groupe;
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
