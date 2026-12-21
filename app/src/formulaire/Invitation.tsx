import type { Erreur } from '../saisie/verifier';
import styles from './Formulaire.module.css';

export function Invitation({ vide, erreurs, onRemplir }: { vide: boolean; erreurs: readonly Erreur[]; onRemplir: () => void }) {
  const refus = erreurs.filter((e) => !e.manquant);
  const manquants = erreurs.filter((e) => e.manquant);
  return (
    <>
      {vide ? (
        <p className={styles.note}>Renseignez votre situation pour comparer les scénarios.</p>
      ) : (
        <>
          {refus.length > 0 && (
            <ul className={styles.manques} data-refus="" aria-label="À corriger">
              {refus.map((e) => (
                <li key={e.id}>
                  {e.libelle}&#8239;: {e.message}
                </li>
              ))}
            </ul>
          )}
          {manquants.length > 0 && <p className={styles.note}>Il manque&#8239;: {manquants.map((e) => e.libelle).join(', ')}.</p>}
        </>
      )}
      <button type="button" className={styles.action} onClick={onRemplir}>
        {vide ? 'Remplir ma saisie' : 'Compléter ma saisie'}
      </button>
    </>
  );
}
