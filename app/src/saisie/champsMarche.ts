import { periodeEvenementMarche, tauxImposes, type EvenementMarche, type HypothesesMarcheAnnee, type Periode } from '../moteur/simuler';
import { valeurAffichee, type Controle } from './controle';
import { aUnEffet } from './effet';
import type { Avancees, CleMarche, MarcheSaisi, Valeur } from './marche';
import type { Saisie } from './saisie';

export type IdMarche = `marche.${CleMarche | 'evenementsMarche'}`;

export type ChampMarche = Controle & {
  readonly id: IdMarche;
  readonly cle: CleMarche;
  readonly libelle: string;
  readonly principal: boolean;
  readonly lire: (m: MarcheSaisi) => Valeur;
  readonly valeur: (m: MarcheSaisi) => Valeur;
  readonly ecrire: (m: MarcheSaisi, v: Valeur) => MarcheSaisi;
};

const CHIFFRES = 12;

const multiplier = (v: Valeur, facteur: number) => (typeof v === 'number' ? Number((v * facteur).toPrecision(CHIFFRES)) : v);

type Lentille = { readonly cle: CleMarche; readonly lire: (m: MarcheSaisi) => Valeur; readonly poser: (m: MarcheSaisi, v: Valeur) => MarcheSaisi };

const hypothese = (cle: keyof HypothesesMarcheAnnee): Lentille => ({ cle, lire: (m) => m.valeurs[cle], poser: (m, v) => ({ ...m, valeurs: { ...m.valeurs, [cle]: v } }) });
const avancee = (cle: keyof Avancees): Lentille => ({ cle, lire: (m) => m[cle], poser: (m, v) => ({ ...m, [cle]: v }) });

const champ = ({ cle, lire, poser }: Lentille, libelle: string, suffixe: string, min: number, max: number, principal = false): ChampMarche => {
  const echelle = suffixe.startsWith('%') ? 100 : 1;
  return {
    id: `marche.${cle}`,
    cle,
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

export type MarcheAffiche = { readonly marche: MarcheSaisi; readonly champs: readonly ChampMarche[] };

export const marcheAffiche = (s: Saisie): MarcheAffiche => ({ marche: s.marche, champs: champsMarcheDe(s) });

export type Portee = { readonly remplacements: readonly Periode[]; readonly remplacePartout: boolean };

export function portee({ cle }: ChampMarche, evenementsMarche: readonly EvenementMarche[], fenetre: Periode | null): Portee {
  const remplacements = evenementsMarche.filter((e) => tauxImposes(e).some(({ taux }) => cle in taux)).map(periodeEvenementMarche);
  const remplace = (annee: number) => remplacements.some(({ debut, fin }) => debut <= annee && annee <= fin);
  const remplacePartout = fenetre !== null && Array.from({ length: fenetre.fin - fenetre.debut + 1 }, (_, i) => fenetre.debut + i).every(remplace);
  return { remplacements, remplacePartout };
}

export type TauxAffiches = Periode & { readonly taux: readonly (readonly [string, string])[] };

export const tauxImposesAffiches = (m: MarcheSaisi): readonly TauxAffiches[] =>
  m.evenementsMarche.flatMap(tauxImposes).map(({ debut, fin, taux }) => {
    const impose = { ...m, valeurs: { ...m.valeurs, ...taux } };
    return { debut, fin, taux: CHAMPS_MARCHE.filter(({ cle }) => cle in taux).map((c) => [c.libelle, valeurAffichee(c, c.valeur(impose))]) };
  });

export const champsMarcheUtiles = (s: Saisie, fenetre: Periode | null): readonly ChampMarche[] => champsMarcheDe(s).filter((c) => !portee(c, s.marche.evenementsMarche, fenetre).remplacePartout);

export function valeursMarche(s: Saisie, fenetre: Periode | null): ReadonlyMap<IdMarche, Valeur> {
  const imposes = s.marche.evenementsMarche.flatMap(tauxImposes).flatMap(({ taux }) => Object.entries(taux).map(([cle, v]) => [`marche.${cle}` as IdMarche, v] as const));
  return new Map<IdMarche, Valeur>([...imposes, ...champsMarcheUtiles(s, fenetre).map((c) => [c.id, c.lire(s.marche)] as const)]);
}
