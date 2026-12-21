import type { Cible } from '../saisie/cibles';
import type { Simulation } from '../saisie/simulation';
import grille from '../ui/Grille.module.css';
import { Icon } from '../ui/Icon';
import { Section } from '../ui/Section';
import { impossibles, nonProposes, type Groupe } from './donnees';
import styles from './Ecartes.module.css';

function Groupes({ titre, groupes, onCible }: { titre: string; groupes: readonly Groupe[]; onCible: (c: Cible) => void }) {
  if (groupes.length === 0) return null;
  return (
    <Section titre={titre} className={grille.grille}>
      <ul className={grille.liste}>
        {groupes.map(({ raison, cible, noms }) => (
          <li key={`${raison}/${cible?.champ}`} className={`${grille.element} ${styles.groupe}`}>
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
            <p className={styles.noms}>{noms.join(', ')}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Ecartes({ simulation, onCible }: { simulation: Simulation; onCible: (c: Cible) => void }) {
  return (
    <>
      <Groupes titre="Scénarios non proposés" groupes={nonProposes(simulation)} onCible={onCible} />
      <Groupes titre="Scénarios impossibles" groupes={impossibles(simulation)} onCible={onCible} />
    </>
  );
}
