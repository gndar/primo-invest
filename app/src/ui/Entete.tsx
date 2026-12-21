import type { ReactNode } from 'react';
import styles from './Entete.module.css';

export function Entete({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <header className={styles.entete}>
      <h1 className={styles.titre}>{titre}</h1>
      {children}
    </header>
  );
}
