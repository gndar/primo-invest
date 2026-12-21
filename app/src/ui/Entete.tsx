import { type ReactNode, use } from 'react';
import styles from './Entete.module.css';
import { OuvrirSynthese } from './ouvrirSynthese';
import { TitreEcran } from './TitreEcran';

export function Entete({ titre, logo = false, children }: { titre: string; logo?: boolean; children?: ReactNode }) {
  const ouvrirSynthese = use(OuvrirSynthese);
  if (!logo) {
    return (
      <header className={styles.entete}>
        <TitreEcran className={styles.titre}>{titre}</TitreEcran>
        {children}
      </header>
    );
  }
  if (!ouvrirSynthese) throw new Error('Entete avec logo hors de OuvrirSynthese');
  return (
    <header className={styles.entete}>
      <button type="button" className={styles.logo} aria-label={'Primo Invest\u202f: ouvrir la Synthèse'} onClick={ouvrirSynthese}>
        Primo Invest
      </button>
      <TitreEcran className={styles.titreMasque}>{titre}</TitreEcran>
      {children}
    </header>
  );
}
