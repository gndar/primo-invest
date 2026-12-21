import type { EvenementMarche } from '../moteur/simuler';
import { ajouterLocatif, SAISIE_VIDE, type Saisie } from '../saisie/saisie';

const VERSION = 2;

export const TAILLE_MAX = 64 * 1024;

export const TROP_VOLUMINEUX = 'Contenu trop volumineux';

export type Refus = { readonly refus: string };

export type Lecture = { readonly saisie: Saisie } | Refus;

const EVENEMENTS_MARCHE: { readonly [T in EvenementMarche['type']]: Required<Extract<EvenementMarche, { type: T }>> } = {
  krach: { type: 'krach', annee: 0 },
  stagnation: { type: 'stagnation', debut: 0, duree: 0 },
  'crise-japonaise': { type: 'crise-japonaise', debut: 0 },
};

const libres = (o: object) => Object.fromEntries(Object.keys(o).map((c) => [c, null]));

const MODELE = { ...ajouterLocatif(SAISIE_VIDE), marche: { ...libres(SAISIE_VIDE.marche), valeurs: libres(SAISIE_VIDE.marche.valeurs), evenementsMarche: Object.values(EVENEMENTS_MARCHE) } };

const estObjet = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === 'object' && v !== null && !Array.isArray(v);

function ecart(modele: unknown, v: unknown, chemin: string): string | null {
  const inattendue = `Valeur inattendue\u202f: ${chemin}`;
  if (modele === null) return v === null || typeof v === 'string' || Number.isFinite(v) ? null : inattendue;
  if (typeof modele === 'number') return Number.isFinite(v) ? null : inattendue;
  if (Array.isArray(modele)) {
    if (!Array.isArray(v)) return inattendue;
    return premier(v.keys(), (i) => {
      const ecarts = modele.map((m) => ecart(m, v[i], `${chemin}.${i}`));
      if (ecarts.includes(null)) return null;
      return ecarts.length === 1 ? (ecarts[0] ?? null) : `${inattendue}.${i}`;
    });
  }
  if (!estObjet(modele)) return v === modele ? null : inattendue;
  if (!estObjet(v)) return inattendue;
  if (Object.keys(v).some((c) => !Object.hasOwn(modele, c))) return `Champ inconnu dans ${chemin || 'le contenu'}`;
  return premier(Object.keys(modele), (c) => {
    const suite = chemin ? `${chemin}.${c}` : c;
    return Object.hasOwn(v, c) ? ecart(modele[c], v[c], suite) : `Champ manquant\u202f: ${suite}`;
  });
}

function premier<T>(elements: Iterable<T>, ecartDe: (e: T) => string | null): string | null {
  for (const e of elements) {
    const trouve = ecartDe(e);
    if (trouve !== null) return trouve;
  }
  return null;
}

const tropVolumineux = (texte: string) => new Blob([texte]).size > TAILLE_MAX;

type Contenu = Readonly<Record<string, unknown>>;

function depuisVersion1(contenu: Contenu): Contenu {
  const converti = { ...contenu, version: VERSION };
  const { saisie } = contenu;
  if (!estObjet(saisie) || !estObjet(saisie.marche)) return converti;
  const { stressTests, ...marche } = saisie.marche;
  const evenementsMarche = Object.hasOwn(marche, 'evenementsMarche') ? undefined : stressTests;
  return { ...converti, saisie: { ...saisie, marche: { ...marche, evenementsMarche } } };
}

export function lire(texte: string): Lecture {
  if (tropVolumineux(texte)) return { refus: TROP_VOLUMINEUX };
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { refus: 'Contenu abîmé' };
  }
  if (!estObjet(brut) || !Number.isSafeInteger(brut.version)) return { refus: 'Format inconnu' };
  const contenu = brut.version === 1 ? depuisVersion1(brut) : brut;
  if (contenu.version !== VERSION) return { refus: `Version ${contenu.version} inconnue, cette application lit la version ${VERSION}` };
  const refus = ecart({ version: VERSION, saisie: MODELE }, contenu, '');
  return refus === null ? { saisie: contenu.saisie as Saisie } : { refus };
}

export function serialiser(saisie: Saisie): { readonly texte: string } | Refus {
  const refus = ecart(MODELE, saisie, 'saisie');
  if (refus !== null) return { refus };
  const texte = JSON.stringify({ version: VERSION, saisie });
  return tropVolumineux(texte) ? { refus: TROP_VOLUMINEUX } : { texte };
}
