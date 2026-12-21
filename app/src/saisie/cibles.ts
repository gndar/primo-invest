import { simuler, type Acheter, type Entree, type Evenement, type MettreEnLocation, type RaisonInfaisabilite } from '../moteur/simuler';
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

function bienEnCause({ scenarios }: Entree, nom: string, { code, annee }: RaisonInfaisabilite): string {
  const enCause = (e: Evenement): e is Acheter | MettreEnLocation => (code === 'statut-lmp' ? e.type === 'mettre-en-location' && e.meublee !== undefined : e.type === 'acheter' && e.annee === annee);
  const biens = scenarios.filter((s) => s.nom === nom).flatMap((s) => s.evenements.filter(enCause).map((e) => e.bien));
  const [bien] = biens;
  if (bien === undefined || biens.length > 1) throw new Error(`${nom}\u202f: bien en cause non établi en ${annee} (${biens.join(', ') || 'aucun'})`);
  return bien;
}

export type Depassement = 'logement' | 'non-etabli' | { readonly bienLoue: string };

export function depassementDuBudget(entree: Entree, nom: string, annee: number): Depassement {
  const scenario = entree.scenarios.find((s) => s.nom === nom);
  const loues = scenario?.evenements.filter((e) => e.type === 'mettre-en-location' && e.annee <= annee) ?? [];
  const [loue] = loues;
  if (!scenario || loue?.type !== 'mettre-en-location') return 'logement';
  if (loues.length > 1) return 'non-etabli';
  const sansLeBien = { ...scenario, evenements: scenario.evenements.filter((e) => !('bien' in e) || e.bien !== loue.bien) };
  const [resultat] = simuler({ ...entree, scenarios: [sansLeBien] }).scenarios;
  if (!resultat) throw new Error(`${nom}\u202f: scénario sans « ${loue.bien} » non simulé`);
  if (resultat.faisable || resultat.raison.annee > annee) return { bienLoue: loue.bien };
  return resultat.raison.code === 'cout-logement-superieur-au-budget' && resultat.raison.annee === annee ? 'logement' : 'non-etabli';
}

const ciblerGroupe = (groupe: IdGroupe, champ: IdChamp): Cible => ({ onglet: groupe === 'residence' || groupe === 'suivante' ? 'residence' : 'locatifs', champ });

export function ciblePrix(entree: Entree, bien: string): Cible {
  const groupe = groupeDuBien(entree, bien);
  return ciblerGroupe(groupe, `${groupe}.prix`);
}

export function cibleACorriger(entree: Entree, nom: string, raison: RaisonInfaisabilite): Cible {
  if (raison.code === 'cout-logement-superieur-au-budget') return { onglet: 'menage', champ: 'menage.budget' };
  const groupe = groupeDuBien(entree, bienEnCause(entree, nom, raison));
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
