import type { Saisie } from '../saisie/saisie';
import { lire, serialiser, type Lecture } from './format';

const CLE = 'primo-invest.saisie';

export type Contenu = Lecture | { readonly vide: true } | { readonly indisponible: string };

export type Stockage = {
  readonly lire: () => Contenu;
  readonly relire: () => Contenu | null;
  readonly enregistrer: (s: Saisie) => string | null;
  readonly remplacer: (s: Saisie) => string | null;
  readonly effacer: () => string | null;
};

const echec = (e: unknown) => (e instanceof DOMException && e.name === 'QuotaExceededError' ? 'espace de stockage plein' : 'stockage indisponible dans ce navigateur');

const enSuite = (refus: string) => refus.charAt(0).toLowerCase() + refus.slice(1);

export function creerStockage(acces: () => Storage): Stockage {
  let connu: string | null = null;
  let illisible = false;

  const retenir = (texte: string | null): Contenu => {
    connu = texte;
    const contenu = texte === null ? { vide: true as const } : lire(texte);
    illisible = 'refus' in contenu;
    return contenu;
  };

  const consulter = () => {
    try {
      return { texte: acces().getItem(CLE) };
    } catch (e) {
      return { indisponible: echec(e) };
    }
  };

  const remplacer = (s: Saisie) => {
    const contenu = serialiser(s);
    if ('refus' in contenu) return enSuite(contenu.refus);
    try {
      acces().setItem(CLE, contenu.texte);
    } catch (e) {
      return echec(e);
    }
    connu = contenu.texte;
    illisible = false;
    return null;
  };

  return {
    lire: () => {
      const trouve = consulter();
      return 'texte' in trouve ? retenir(trouve.texte) : trouve;
    },
    relire: () => {
      const trouve = consulter();
      if (!('texte' in trouve)) return trouve;
      return trouve.texte === connu ? null : retenir(trouve.texte);
    },
    enregistrer: (s) => (illisible ? 'saisie précédente illisible' : remplacer(s)),
    remplacer,
    effacer: () => {
      try {
        acces().removeItem(CLE);
      } catch (e) {
        return echec(e);
      }
      retenir(null);
      return null;
    },
  };
}
