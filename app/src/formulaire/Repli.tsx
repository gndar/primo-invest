import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../ui/Icon';
import styles from './Formulaire.module.css';

export function Repli({ titre, force, ouvertInitial = false, children }: { titre: string; force: boolean; ouvertInitial?: boolean; children: ReactNode }) {
  const [choisi, setChoisi] = useState(ouvertInitial);
  const id = useId();
  const ouvert = choisi || force;
  return (
    <div>
      <button type="button" className={styles.repli} aria-expanded={ouvert} aria-controls={id} onClick={() => setChoisi(!ouvert)}>
        <span>{titre}</span>
        <span className={styles.chevron} data-ouvert={ouvert || undefined} aria-hidden="true">
          <Icon name="chevron" size="label" />
        </span>
      </button>
      <div id={id} hidden={!ouvert}>
        {children}
      </div>
    </div>
  );
}
