import type { HypothesesMarcheAnnee, NomProfil } from '../moteur/simuler';
import type { Controle } from './controle';
import { aUnEffet } from './effet';
import { marcheDuProfil, PROFILS_MARCHE, type Avancees, type MarcheSaisi, type Valeur } from './marche';
import type { Saisie } from './saisie';

export type IdMarche = `marche.${keyof HypothesesMarcheAnnee | keyof Avancees | 'evenementsMarche'}`;

export type ChampMarche = Controle & {
  readonly id: IdMarche;
  readonly libelle: string;
  readonly principal: boolean;
  readonly lire: (m: MarcheSaisi) => Valeur;
  readonly valeur: (m: MarcheSaisi) => Valeur;
  readonly ecrire: (m: MarcheSaisi, v: Valeur) => MarcheSaisi;
};

const CHIFFRES = 12;

const multiplier = (v: Valeur, facteur: number) => (typeof v === 'number' ? Number((v * facteur).toPrecision(CHIFFRES)) : v);

type Lentille = { readonly cle: keyof HypothesesMarcheAnnee | keyof Avancees; readonly lire: (m: MarcheSaisi) => Valeur; readonly poser: (m: MarcheSaisi, v: Valeur) => MarcheSaisi };

const hypothese = (cle: keyof HypothesesMarcheAnnee): Lentille => ({ cle, lire: (m) => m.valeurs[cle], poser: (m, v) => ({ ...m, valeurs: { ...m.valeurs, [cle]: v } }) });
const avancee = (cle: keyof Avancees): Lentille => ({ cle, lire: (m) => m[cle], poser: (m, v) => ({ ...m, [cle]: v }) });

const champ = ({ cle, lire, poser }: Lentille, libelle: string, suffixe: string, min: number, max: number, principal = false): ChampMarche => {
  const echelle = suffixe.startsWith('%') ? 100 : 1;
  return {
    id: `marche.${cle}`,
    libelle,
    suffixe,
    principal,
    type: 'nombre',
    options: [],
    entier: false,
    bornes: { min, max },
    lire,
    valeur: (m) => multiplier(lire(m), echelle),
    ecrire: (m, v) => poser(m, multiplier(v, 1 / echelle)),
  };
};

export const CHAMPS_MARCHE: readonly ChampMarche[] = [
  champ(hypothese('rendementPlacements'), 'Rendement de la bourse', '%/an', -10, 20, true),
  champ(hypothese('haussePrixImmobilier'), 'Hausse des prix immobiliers', '%/an', -10, 20, true),
  champ(hypothese('hausseLoyers'), 'Hausse des loyers', '%/an', -10, 20, true),
  champ(hypothese('inflation'), 'Inflation', '%/an', -5, 15, true),
  champ(hypothese('tauxLivret'), 'Taux du Livret A', '%/an', 0, 10),
  champ(avancee('fraisRevente'), 'Frais de revente', '%', 0, 15),
  champ(avancee('vacance'), 'Vacance locative', '%', 0, 50),
  champ(avancee('gestion'), 'Gestion locative', '%', 0, 30),
  champ(avancee('grosTravauxM2'), 'Gros travaux', '€/m²/an', 0, 200),
  champ(avancee('mobilier'), 'Mobilier d’un meublé', '€', 0, 50000),
];

export const champsMarcheDe = (s: Saisie): readonly ChampMarche[] => CHAMPS_MARCHE.filter((c) => aUnEffet(s, c.id));

export const profilDe = (marche: MarcheSaisi, champs: readonly ChampMarche[]): NomProfil | null =>
  PROFILS_MARCHE.find((nom) => champs.every((c) => c.valeur(marche) === c.valeur(marcheDuProfil(nom)))) ?? null;

export const appliquerProfil = (marche: MarcheSaisi, champs: readonly ChampMarche[], nom: NomProfil): MarcheSaisi =>
  champs.reduce((m, c) => c.ecrire(m, c.valeur(marcheDuProfil(nom))), marche);
