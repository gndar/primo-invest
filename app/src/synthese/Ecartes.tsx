import type { Cible } from '../saisie/cibles';
import type { Simulation } from '../saisie/simulation';
import grille from '../ui/Grille.module.css';
import { Icon } from '../ui/Icon';
import { Section } from '../ui/Section';
import { cleRaison, hypothesesNonValides, nonProposes, type Raison } from './donnees';
import styles from './Ecartes.module.css';

function Raisons({ titre, raisons, onCible }: { titre: string; raisons: readonly Raison[]; onCible: (c: Cible) => void }) {
  if (raisons.length === 0) return null;
  return (
    <Section titre={titre} className={grille.grille}>
      <ul className={grille.liste}>
        {raisons.map(({ raison, cible }) => (
          <li key={cleRaison({ raison, cible })} className={`${grille.element} ${styles.ecartes}`}>
            {cible ? (
              <button type="button" className={styles.raison} aria-label={`Modifier la saisie\u202f: ${raison}`} onClick={() => onCible(cible)}>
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
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Ecartes({ simulation, onCible }: { simulation: Simulation; onCible: (c: Cible) => void }) {
  return (
    <>
      <Raisons titre="Scénarios non proposés" raisons={nonProposes(simulation)} onCible={onCible} />
      <Raisons titre="Hypothèses non valides" raisons={hypothesesNonValides(simulation)} onCible={onCible} />
    </>
  );
}
