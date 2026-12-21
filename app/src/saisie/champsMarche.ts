import type { HypothesesMarcheAnnee } from '../moteur/simuler';
import { refus, type Controle } from './controle';
import type { Avancees, Marche, MarcheSaisi, Valeur } from './marche';

export type IdMarche = `marche.${keyof HypothesesMarcheAnnee | keyof Avancees | 'evenementsMarche'}`;

export type ChampMarche = Controle & {
  readonly id: IdMarche;
  readonly libelle: string;
  readonly principal: boolean;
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

export function marcheVerifie(m: MarcheSaisi): Marche {
  const invalide = CHAMPS_MARCHE.find((c) => {
    const v = c.valeur(m);
    return v === null || refus(c, v) !== null;
  });
  if (invalide) throw new Error(`hypothèse invalide\u202f: ${invalide.id}`);
  return m as Marche;
}
