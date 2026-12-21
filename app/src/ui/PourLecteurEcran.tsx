import type { ReactNode } from 'react';
import styles from './PourLecteurEcran.module.css';

export const PourLecteurEcran = ({ id, children }: { id?: string; children: ReactNode }) => (
  <span id={id} className={styles.masque}>
    {children}
  </span>
);
