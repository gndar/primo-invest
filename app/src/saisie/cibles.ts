import type { Acheter, Entree, Evenement, MettreEnLocation, RaisonInfaisabilite } from '../moteur/simuler';
import type { IdChamp, Onglet } from './champs';
import type { RaisonModele } from './modeles';
import { NOM_RESIDENCE, NOM_SUIVANTE } from './verifier';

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

type Groupe = 'residence' | 'suivante' | `locatifs.${number}`;

function groupeDuBien({ biens = [] }: Entree, nom: string): Groupe {
  if (nom === NOM_RESIDENCE) return 'residence';
  if (nom === NOM_SUIVANTE) return 'suivante';
  const rang = biens.filter((b) => b.nom !== NOM_RESIDENCE && b.nom !== NOM_SUIVANTE).findIndex((b) => b.nom === nom);
  if (rang < 0) throw new Error(`bien inconnu\u202f: ${nom}`);
  return `locatifs.${rang}`;
}

function bienEnCause({ scenarios }: Entree, nom: string, { code, annee }: RaisonInfaisabilite): string {
  const enCause = (e: Evenement): e is Acheter | MettreEnLocation => (code === 'statut-lmp' ? e.type === 'mettre-en-location' && e.meublee !== undefined : e.type === 'acheter' && e.annee === annee);
  const biens = scenarios.filter((s) => s.nom === nom).flatMap((s) => s.evenements.filter(enCause).map((e) => e.bien));
  const [bien] = biens;
  if (bien === undefined || biens.length > 1) throw new Error(`${nom}\u202f: bien en cause non établi en ${annee} (${biens.join(', ') || 'aucun'})`);
  return bien;
}

export function cibleACorriger(entree: Entree, nom: string, raison: RaisonInfaisabilite): Cible {
  if (raison.code === 'cout-logement-superieur-au-budget') return { onglet: 'menage', champ: 'menage.budget' };
  const groupe = groupeDuBien(entree, bienEnCause(entree, nom, raison));
  return { onglet: groupe === 'residence' || groupe === 'suivante' ? 'residence' : 'locatifs', champ: champDuBien(groupe, raison, entree.anneeDepart) };
}

function champDuBien(groupe: Groupe, { code, annee }: RaisonInfaisabilite, anneeDepart: number): IdChamp {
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
