import { version } from '../../package.json';
import styles from './PiedDePage.module.css';

const revision = import.meta.env.VITE_REVISION;

export function PiedDePage() {
  return (
    <footer className={styles.pied}>
      Version {version}
      {revision && ` (${revision.slice(0, 7)})`}
    </footer>
  );
}
