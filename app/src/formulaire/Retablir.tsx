import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import styles from './Formulaire.module.css';

export function Retablir({ valeurs, placeReservee = false, onRetablir }: { valeurs: 'proposées' | 'du profil'; placeReservee?: boolean; onRetablir: () => void }) {
  return (
    <button type="button" className={styles.actionDeSection} data-place-reservee={placeReservee ? '' : undefined} onClick={onRetablir}>
      Rétablir<PourLecteurEcran> les valeurs {valeurs}</PourLecteurEcran>
    </button>
  );
}
