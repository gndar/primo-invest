import { Entete } from '../ui/Entete';
import { EXPLICATIONS } from './explications';
import styles from './Scenarios.module.css';

export function Scenarios() {
  return (
    <>
      <Entete titre="Scénarios" logo />
      <div className={styles.texte}>
        <p>Tous les scénarios partent d’un point de départ commun&#8239;: un budget mensuel, une épargne disponible et un logement occupé.</p>
        <p>Dans tous les scénarios, un budget est alloué pour toutes les dépenses relatives au logement et à l’épargne.</p>
        <p>Jusqu’à la retraite, le budget qui ne sert ni au logement ni aux biens loués est versé dans la partie épargne.</p>
        <p>Différents scénarios sont ensuite étudiés en fonction de ce qui est rempli dans l’onglet Saisie&#8239;:</p>
      </div>
      <dl className={styles.scenarios}>
        {EXPLICATIONS.map(({ nom, explication }) => (
          <div key={nom} className={styles.scenario}>
            <dt className={styles.nom}>{nom}</dt>
            <dd className={styles.explication}>{explication}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.texte}>
        <p>Un scénario n’apparaît dans les résultats que si votre saisie le permet.</p>
        <p>La Synthèse indique pourquoi les autres sont écartés.</p>
      </div>
    </>
  );
}
