import { useId, type ComponentProps, type ReactNode } from 'react';
import styles from './Section.module.css';

type Proprietes = Omit<ComponentProps<'section'>, 'aria-labelledby'> & { titre: string; precision?: string; niveau?: 2 | 3; annonce?: boolean; actions?: ReactNode };

export function Section({ titre, precision, niveau = 2, annonce = false, actions, children, ...section }: Proprietes) {
  const id = useId();
  const Titre = `h${niveau}` as const;
  return (
    <section {...section} aria-labelledby={id}>
      <div className={styles.tete} data-actions={actions === undefined ? undefined : ''}>
        <div className={styles.textes}>
          <Titre id={id} className={styles.titre} aria-live={annonce ? 'polite' : undefined}>
            {titre}
          </Titre>
          {precision !== undefined && <p className={styles.precision}>{precision}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
