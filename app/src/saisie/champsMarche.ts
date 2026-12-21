import { taux } from '../format';
import { periodeEvenementMarche, TAUX_KRACH, tauxImposes, type HypothesesMarcheAnnee, type Periode, type TauxKrach } from '../moteur/simuler';
import { valeurAffichee, type Controle } from './controle';
import { aUnEffet } from './effet';
import { ecrireTaux, type Avancees, type CleMarche, type EvenementMarcheSaisi, type MarcheSaisi, type Valeur } from './marche';
import type { Saisie } from './saisie';

export type IdMarche = `marche.${CleMarche | 'evenementsMarche' | `evenementsMarche.${number}.${keyof TauxKrach}`}`;

type Lentille = { readonly lire: (m: MarcheSaisi) => Valeur; readonly poser: (m: MarcheSaisi, v: Valeur) => MarcheSaisi };

type ChampSaisi = Controle & {
  readonly id: IdMarche;
  readonly libelle: string;
  readonly lire: (m: MarcheSaisi) => Valeur;
  readonly valeur: (m: MarcheSaisi) => Valeur;
  readonly ecrire: (m: MarcheSaisi, v: Valeur) => MarcheSaisi;
};

export type ChampMarche = ChampSaisi & { readonly cle: CleMarche; readonly principal: boolean };

export type ChampKrach = ChampSaisi & { readonly precision: string; readonly parDefaut: number };

const CHIFFRES = 12;

const multiplier = (v: Valeur, facteur: number) => (typeof v === 'number' ? Number((v * facteur).toPrecision(CHIFFRES)) : v);

type LentilleMarche = Lentille & { readonly cle: CleMarche };

const hypothese = (cle: keyof HypothesesMarcheAnnee): LentilleMarche => ({ cle, lire: (m) => m.valeurs[cle], poser: (m, v) => ecrireTaux(m, cle, v) });
const avancee = (cle: keyof Avancees): LentilleMarche => ({ cle, lire: (m) => m[cle], poser: (m, v) => ({ ...m, [cle]: v }) });

const champSaisi = (id: IdMarche, { lire, poser }: Lentille, libelle: string, suffixe: string, min: number, max: number): ChampSaisi => {
  const echelle = suffixe.startsWith('%') ? 100 : 1;
  return {
    id,
    libelle,
    suffixe,
    type: 'nombre',
    options: [],
    entier: false,
    bornes: { min, max },
    lire,
    valeur: (m) => multiplier(lire(m), echelle),
    ecrire: (m, v) => poser(m, multiplier(v, 1 / echelle)),
  };
};

const champ = ({ cle, ...lentille }: LentilleMarche, libelle: string, suffixe: string, min: number, max: number, principal = false): ChampMarche => ({
  ...champSaisi(`marche.${cle}`, lentille, libelle, suffixe, min, max),
  cle,
  principal,
});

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

const champKrach = (rang: number, cle: keyof TauxKrach, libelle: string): ChampKrach => {
  const lentille: Lentille = {
    lire: ({ evenementsMarche }) => {
      const e = evenementsMarche[rang];
      return e?.type === 'krach' ? e[cle] : null;
    },
    poser: (m, v) => ({ ...m, evenementsMarche: m.evenementsMarche.map((e, i) => (i === rang && e.type === 'krach' ? { ...e, [cle]: v } : e)) }),
  };
  return { ...champSaisi(`marche.evenementsMarche.${rang}.${cle}`, lentille, libelle, '%', -90, 0), precision: `Proche de 2008\u202f: ${taux(TAUX_KRACH[cle])}`, parDefaut: TAUX_KRACH[cle] };
};

export const champsKrachDe = ({ evenementsMarche }: MarcheSaisi): readonly ChampKrach[] =>
  evenementsMarche.flatMap(({ type }, rang) => (type === 'krach' ? [champKrach(rang, 'rendementPlacements', 'Bourse'), champKrach(rang, 'haussePrixImmobilier', 'Immobilier')] : []));

export type Portee = { readonly remplacements: readonly Periode[]; readonly remplacePartout: boolean };

export function portee({ cle }: ChampMarche, evenementsMarche: readonly EvenementMarcheSaisi[], fenetre: Periode | null): Portee {
  const remplacements = evenementsMarche.filter((e) => tauxImposes(e).some(({ taux }) => cle in taux)).map(periodeEvenementMarche);
  const remplace = (annee: number) => remplacements.some(({ debut, fin }) => debut <= annee && annee <= fin);
  const remplacePartout = fenetre !== null && Array.from({ length: fenetre.fin - fenetre.debut + 1 }, (_, i) => fenetre.debut + i).every(remplace);
  return { remplacements, remplacePartout };
}

export type TauxAffiches = Periode & { readonly taux: readonly (readonly [string, string])[] };

export const tauxImposesAffiches = (m: MarcheSaisi): readonly TauxAffiches[] =>
  m.evenementsMarche.filter(({ type }) => type !== 'krach').flatMap((e) => tauxImposes(e)).map(({ debut, fin, taux }) => {
    const impose = { ...m, valeurs: { ...m.valeurs, ...taux } };
    return { debut, fin, taux: CHAMPS_MARCHE.filter(({ cle }) => cle in taux).map((c) => [c.libelle, valeurAffichee(c, c.valeur(impose))]) };
  });

export const champsMarcheUtiles = (s: Saisie, fenetre: Periode | null): readonly ChampSaisi[] => [
  ...champsMarcheDe(s).filter((c) => !portee(c, s.marche.evenementsMarche, fenetre).remplacePartout),
  ...champsKrachDe(s.marche),
];

export function valeursMarche(s: Saisie, fenetre: Periode | null): ReadonlyMap<IdMarche, Valeur> {
  const imposes = s.marche.evenementsMarche.flatMap((e) => tauxImposes(e)).flatMap(({ taux }) => Object.entries(taux).map(([cle, v]) => [`marche.${cle}` as IdMarche, v] as const));
  return new Map<IdMarche, Valeur>([...imposes, ...champsMarcheUtiles(s, fenetre).map((c) => [c.id, c.lire(s.marche)] as const)]);
}
