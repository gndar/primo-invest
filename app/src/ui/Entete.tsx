import { type ReactNode, use } from 'react';
import { Accueil } from './accueil';
import styles from './Entete.module.css';
import { Icon } from './Icon';

export function Entete({ titre, children }: { titre: string; children?: ReactNode }) {
  const ouvrirAccueil = use(Accueil);
  return (
    <header className={styles.entete}>
      {ouvrirAccueil ? (
        <>
          <button type="button" className={styles.logo} aria-label={'Primo Invest\u202f: ouvrir la Synthèse'} onClick={ouvrirAccueil}>
            <Icon name="synthese" />
            <span>Primo Invest</span>
          </button>
          <h1 className={styles.titreMasque}>{titre}</h1>
        </>
      ) : (
        <h1 className={styles.titre}>{titre}</h1>
      )}
      {children}
    </header>
  );
}
