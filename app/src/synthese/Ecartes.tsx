import { useId } from 'react';
import type { Cible } from '../saisie/cibles';
import type { Simulation } from '../saisie/simulation';
import grille from '../ui/Grille.module.css';
import { Icon } from '../ui/Icon';
import { Section } from '../ui/Section';
import { hypothesesNonValides, nonProposes, type ScenariosEcartes } from './donnees';
import styles from './Ecartes.module.css';

function ParRaison({ titre, ecartes, onCible }: { titre: string; ecartes: readonly ScenariosEcartes[]; onCible: (c: Cible) => void }) {
  const id = useId();
  if (ecartes.length === 0) return null;
  return (
    <Section titre={titre} className={grille.grille}>
      <ul className={grille.liste}>
        {ecartes.map(({ raison, cible, noms }, i) => (
          <li key={`${raison}/${cible?.champ}`} className={`${grille.element} ${styles.ecartes}`}>
            {cible ? (
              <button type="button" className={styles.raison} aria-label={`Modifier la saisie\u202f: ${raison}`} aria-describedby={`${id}-${i}`} onClick={() => onCible(cible)}>
                <span>{raison}</span>
                <span className={styles.chevron} aria-hidden="true">
                  <Icon name="chevron" size="label" />
                </span>
              </button>
            ) : (
              <p className={styles.raison}>
                <span>{raison}</span>
              </p>
            )}
            <p id={`${id}-${i}`} className={styles.noms}>{noms.join(', ')}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Ecartes({ simulation, onCible }: { simulation: Simulation; onCible: (c: Cible) => void }) {
  return (
    <>
      <ParRaison titre="Scénarios non proposés" ecartes={nonProposes(simulation)} onCible={onCible} />
      <ParRaison titre="Hypothèses non valides" ecartes={hypothesesNonValides(simulation)} onCible={onCible} />
    </>
  );
}
