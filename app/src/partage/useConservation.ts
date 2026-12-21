import { useEffect, useRef, useState } from 'react';
import { lireLien } from '../persistance/lien';
import { creerStockage } from '../persistance/stockage';
import { SAISIE_VIDE, type Saisie } from '../saisie/saisie';

export type Avis =
  | { readonly type: 'lecture' }
  | { readonly type: 'lien-refuse'; readonly refus: string; readonly fermer: () => void }
  | { readonly type: 'accord'; readonly illisible: boolean; readonly remplacer: () => void; readonly garder: () => void }
  | { readonly type: 'stockage-refuse'; readonly refus: string; readonly effacer: () => void };

type Lien = 'lecture' | { readonly refus: string } | { readonly saisie: Saisie };

const stockage = creerStockage(() => localStorage);

const identiques = (a: Saisie, b: Saisie) => JSON.stringify(a) === JSON.stringify(b);

export function useConservation({ onOuvrir, onEffacer }: { onOuvrir: () => void; onEffacer: () => void }) {
  const [initial] = useState(stockage.lire);
  const [saisie, setSaisie] = useState('saisie' in initial ? initial.saisie : SAISIE_VIDE);
  const [illisible, setIllisible] = useState('refus' in initial ? initial.refus : null);
  const [alerte, setAlerte] = useState('indisponible' in initial ? initial.indisponible : null);
  const [lien, setLien] = useState<Lien | null>(() => (location.hash === '' ? null : 'lecture'));

  const fermerLien = () => {
    history.replaceState(null, '', location.pathname + location.search);
    setLien(null);
  };
  const ouvrir = (recue: Saisie) => {
    setAlerte(stockage.remplacer(recue));
    setIllisible(null);
    setSaisie(recue);
    fermerLien();
    onOuvrir();
  };
  const recevoir = (lu: Exclude<Lien, 'lecture'>) => {
    if ('refus' in lu) setLien(lu);
    else if (illisible === null && saisie === SAISIE_VIDE) ouvrir(lu.saisie);
    else if (illisible === null && identiques(saisie, lu.saisie)) fermerLien();
    else setLien(lu);
  };
  const suivre = () => {
    const contenu = stockage.relire();
    if (contenu === null) return;
    if ('indisponible' in contenu) {
      setAlerte(contenu.indisponible);
      return;
    }
    setIllisible('refus' in contenu ? contenu.refus : null);
    if ('vide' in contenu) setAlerte(saisie === SAISIE_VIDE ? null : 'elle a été effacée dans une autre fenêtre');
    if ('saisie' in contenu) {
      setAlerte(null);
      setSaisie(contenu.saisie);
    }
  };
  const actions = useRef({ recevoir, suivre });
  actions.current = { recevoir, suivre };

  useEffect(() => {
    let demande = 0;
    const lireFragment = async () => {
      const numero = ++demande;
      const fragment = location.hash;
      if (fragment === '') {
        setLien(null);
        return;
      }
      const lu = await lireLien(fragment);
      if (numero === demande) actions.current.recevoir(lu);
    };
    const suivreAilleurs = () => {
      if (document.visibilityState === 'visible') actions.current.suivre();
    };
    const surFragment = () => void lireFragment();
    const surStockage = () => actions.current.suivre();
    surFragment();
    window.addEventListener('hashchange', surFragment);
    window.addEventListener('storage', surStockage);
    document.addEventListener('visibilitychange', suivreAilleurs);
    return () => {
      demande = -1;
      window.removeEventListener('hashchange', surFragment);
      window.removeEventListener('storage', surStockage);
      document.removeEventListener('visibilitychange', suivreAilleurs);
    };
  }, []);

  const conserver = (s: Saisie) => {
    setSaisie(s);
    setAlerte(stockage.enregistrer(s));
  };

  const avis = (): Avis | null => {
    if (lien === 'lecture') return { type: 'lecture' };
    if (lien && 'refus' in lien) return { type: 'lien-refuse', refus: lien.refus, fermer: fermerLien };
    if (lien) return { type: 'accord', illisible: illisible !== null, remplacer: () => ouvrir(lien.saisie), garder: fermerLien };
    if (illisible === null) return null;
    return {
      type: 'stockage-refuse',
      refus: illisible,
      effacer: () => {
        setAlerte(stockage.effacer());
        setIllisible(null);
        setSaisie(SAISIE_VIDE);
        onEffacer();
      },
    };
  };

  return { saisie, conserver, alerte, avis: avis() };
}
