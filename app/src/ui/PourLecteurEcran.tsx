import type { ReactNode } from 'react';
import styles from './PourLecteurEcran.module.css';

export const PourLecteurEcran = ({ id, role, children }: { id?: string; role?: 'status'; children: ReactNode }) => (
  <span id={id} role={role} className={styles.masque}>
    {children}
  </span>
);
