import { Entete } from '../ui/Entete';
import { EXPLICATIONS } from './explications';
import styles from './Scenarios.module.css';

export function Scenarios() {
  return (
    <>
      <Entete titre="Scénarios" />
      <p className={styles.texte}>
        Tous les scénarios partent d’un point de départ commun&#8239;: un budget mensuel, une épargne disponible et un logement occupé. Dans tous les scénarios, un budget est alloué pour toutes les dépenses relatives au logement et à l’épargne. Le budget qui
        ne sert pas directement au logement est versé dans la partie épargne. Différents scénarios sont ensuite étudiés en fonction de ce qui est rempli dans l’onglet Saisie&#8239;:
      </p>
      <dl className={styles.scenarios}>
        {EXPLICATIONS.map(({ nom, explication }) => (
          <div key={nom} className={styles.scenario}>
            <dt>{nom}</dt>
            <dd className={styles.explication}>{explication}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.texte}>Un scénario n’apparaît dans les résultats que si votre saisie le permet. La Synthèse indique pourquoi les autres sont écartés.</p>
    </>
  );
}
