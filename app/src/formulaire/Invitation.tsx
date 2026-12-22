import { NOMS_COURTS_PROJETS } from '../saisie/projets';
import type { Projet } from '../saisie/saisie';
import type { Erreur } from '../saisie/verifier';
import styles from './Formulaire.module.css';

export function Invitation({ vide, erreurs, projetsIncomplets = [], onRemplir }: { vide: boolean; erreurs: readonly Erreur[]; projetsIncomplets?: readonly Projet[]; onRemplir: () => void }) {
  const refus = erreurs.filter((e) => !e.manquant);
  const manquants = erreurs.filter((e) => e.manquant);
  return (
    <>
      {vide ? (
        <p className={styles.note}>Renseignez votre situation pour comparer les scénarios.</p>
      ) : (
        <>
          {projetsIncomplets.length > 0 && <p className={styles.note}>Les résultats ne comptent pas encore votre {projetsIncomplets.map((p) => NOMS_COURTS_PROJETS[p]).join(' ni votre ')}.</p>}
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
