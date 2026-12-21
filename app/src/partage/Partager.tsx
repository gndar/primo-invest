import { useEffect, useState } from 'react';
import { creerLien } from '../persistance/lien';
import type { Saisie } from '../saisie/saisie';
import { Sheet } from '../ui/Sheet';
import styles from './Partage.module.css';

type Preparation = Awaited<ReturnType<typeof creerLien>>;

const COPIE_IMPOSSIBLE = 'Copie impossible. Copiez le lien à la main.';

function Contenu({ saisie }: { saisie: Saisie }) {
  const [preparation, setPreparation] = useState<Preparation | null>(null);
  const [issue, setIssue] = useState<'copie' | 'echec' | null>(null);
  useEffect(() => {
    let actuel = true;
    void creerLien(saisie, location.origin).then((p) => {
      if (actuel) setPreparation(p);
    });
    return () => {
      actuel = false;
    };
  }, [saisie]);
  const feuille = typeof navigator.share === 'function';
  const lien = preparation && 'lien' in preparation ? preparation.lien : null;
  const erreur = preparation && 'refus' in preparation ? `${preparation.refus}.` : issue === 'echec' ? COPIE_IMPOSSIBLE : null;

  const copier = async (texte: string) => {
    try {
      await navigator.clipboard.writeText(texte);
      setIssue('copie');
    } catch {
      setIssue('echec');
    }
  };
  const partager = async (url: string) => {
    setIssue(null);
    if (!feuille) return copier(url);
    try {
      await navigator.share({ title: document.title, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) await copier(url);
    }
  };
  return (
    <>
      <p className={styles.note}>Le lien contient toute votre saisie, revenus et épargne compris. Toute personne qui le reçoit peut la lire.</p>
      <button type="button" className={styles.principal} disabled={lien === null} onClick={() => lien !== null && void partager(lien)}>
        {feuille ? 'Partager le lien' : 'Copier le lien'}
      </button>
      <p className={styles.note} role="status">
        {issue === 'copie' && 'Lien copié'}
      </p>
      {erreur !== null && (
        <p className={styles.refus} role="alert">
          {erreur}
        </p>
      )}
      {issue === 'echec' && lien !== null && <input className={styles.lien} type="text" readOnly aria-label="Lien de partage" value={lien} onFocus={(e) => e.currentTarget.select()} />}
    </>
  );
}

export function Partager({ saisie }: { saisie: Saisie }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className={styles.declencheur} onClick={() => setOuvert(true)}>
        Partager
      </button>
      <Sheet open={ouvert} title="Partager la simulation" onRequestClose={() => setOuvert(false)}>
        <Contenu saisie={saisie} />
      </Sheet>
    </>
  );
}
