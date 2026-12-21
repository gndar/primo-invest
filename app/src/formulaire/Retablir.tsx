import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import styles from './Formulaire.module.css';

export function Retablir({ valeurs, onRetablir }: { valeurs: string; onRetablir: () => void }) {
  return (
    <button type="button" className={styles.actionDeSection} onClick={onRetablir}>
      Rétablir<PourLecteurEcran> les valeurs {valeurs}</PourLecteurEcran>
    </button>
  );
}
