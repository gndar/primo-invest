import styles from './Synthese.module.css';

export function Avertissement({ id, visible = true }: { id?: string; visible?: boolean }) {
  return (
    <p id={id} className={styles.avertissement} aria-live="polite">
      <span className={visible ? undefined : styles.place}>L’argent dépensé à la retraite n’est pas compté.</span>
    </p>
  );
}
