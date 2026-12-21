import styles from './Faits.module.css';
import grille from './Grille.module.css';

export type Fait = readonly [string, string];

export function Faits({ titre, faits }: { titre: string; faits: readonly Fait[] }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.titre}>{titre}</h3>
      <dl className={styles.faits}>
        {faits.map(([libelle, valeur], i) => (
          <div key={`${libelle}-${i}`} className={styles.fait}>
            <dt className={styles.libelle}>{libelle}</dt>
            <dd className={`${grille.valeur} ${styles.valeur}`}>{valeur}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
