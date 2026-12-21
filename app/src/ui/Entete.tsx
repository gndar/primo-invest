import { type ReactNode, use } from 'react';
import styles from './Entete.module.css';
import { Icon } from './Icon';
import { OuvrirSynthese } from './ouvrirSynthese';

export function Entete({ titre, logo = false, children }: { titre: string; logo?: boolean; children?: ReactNode }) {
  const ouvrirSynthese = use(OuvrirSynthese);
  if (!logo) {
    return (
      <header className={styles.entete}>
        <h1 className={styles.titre}>{titre}</h1>
        {children}
      </header>
    );
  }
  if (!ouvrirSynthese) throw new Error('Entete avec logo hors de OuvrirSynthese');
  return (
    <header className={styles.entete}>
      <button type="button" className={styles.logo} aria-label={'Primo Invest\u202f: ouvrir la Synthèse'} onClick={ouvrirSynthese}>
        <Icon name="synthese" />
        <span>Primo Invest</span>
      </button>
      <h1 className={styles.titreMasque}>{titre}</h1>
      {children}
    </header>
  );
}
