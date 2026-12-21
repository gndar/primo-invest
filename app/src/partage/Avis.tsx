import { Entete } from '../ui/Entete';
import styles from './Partage.module.css';
import type { Avis } from './useConservation';

export function EcranAvis({ avis }: { avis: Avis }) {
  if (avis.type === 'lecture') return null;
  if (avis.type === 'accord') {
    return (
      <>
        <Entete titre={'Remplacer votre saisie\u202f?'} />
        <p className={styles.note}>
          {avis.illisible ? 'Le lien contient une simulation. L’ouvrir efface la saisie conservée sur cet appareil, que cette version ne sait pas lire.' : 'Le lien contient une autre simulation. L’ouvrir efface votre saisie sur cet appareil.'}
        </p>
        <button type="button" className={styles.principal} onClick={avis.garder}>
          Garder ma saisie
        </button>
        <button type="button" className={styles.secondaire} onClick={avis.remplacer}>
          Remplacer ma saisie
        </button>
      </>
    );
  }
  const lien = avis.type === 'lien-refuse';
  return (
    <>
      <Entete titre={lien ? 'Lien refusé' : 'Saisie conservée illisible'} />
      <p className={styles.refus} role="alert">
        {avis.refus}.
      </p>
      <p className={styles.note}>{lien ? 'Rien n’a été modifié sur cet appareil.' : 'Rien n’a été effacé sur cet appareil.'}</p>
      <button type="button" className={lien ? styles.principal : styles.secondaire} onClick={lien ? avis.fermer : avis.effacer}>
        {lien ? 'Continuer' : 'Effacer et recommencer'}
      </button>
    </>
  );
}

export function Alerte({ raison }: { raison: string }) {
  return (
    <p className={styles.refus} role="alert">
      Votre saisie n’est pas conservée sur cet appareil&#8239;: {raison}.
    </p>
  );
}
