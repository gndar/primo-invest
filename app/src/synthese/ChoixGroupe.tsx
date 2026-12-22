import { useId } from 'react';
import type { NomGroupe } from '../saisie/groupes';
import type { Simulation } from '../saisie/simulation';
import grille from '../ui/Grille.module.css';
import { Icon } from '../ui/Icon';
import styles from './ChoixGroupe.module.css';

export function ChoixGroupe({ simulations, groupe, onGroupe }: { simulations: readonly Simulation[]; groupe: NomGroupe; onGroupe: (g: NomGroupe) => void }) {
  const id = useId();
  const auChoix = simulations.length > 1;
  const Libelle = auChoix ? 'label' : 'span';
  return (
    <div className={grille.grille}>
      <div className={`${grille.ligneListe} ${styles.ligne}`} data-groupe="">
        <Libelle className={grille.ligneListeLibelle} {...(auChoix ? { htmlFor: id } : {})}>
          Groupe
        </Libelle>
        <span className={`${grille.valeur} ${grille.ligneListeValeur}`} data-valeur-liste="" aria-hidden={auChoix}>
          {groupe}
        </span>
        {auChoix && (
          <>
            <span className={`${grille.chevron} ${styles.chevron}`} data-chevron="" aria-hidden="true">
              <Icon name="chevron" size="label" />
            </span>
            <select id={id} className={styles.choix} value={groupe} onChange={(e) => onGroupe(e.target.value as NomGroupe)}>
              {simulations.map((s) => (
                <option key={s.groupe}>{s.groupe}</option>
              ))}
            </select>
          </>
        )}
      </div>
    </div>
  );
}
