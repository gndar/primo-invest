import { Entete } from '../ui/Entete';
import { Section } from '../ui/Section';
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
        <p>Les scénarios sont rangés en groupes. La Synthèse et la Retraite affichent un seul groupe à la fois.</p>
        <p>Ne comparez pas les montants de deux groupes&#8239;: d’un groupe à l’autre, vous ne vivez pas dans les mêmes logements.</p>
      </div>
      {EXPLICATIONS.map(({ nom, question, apparition, scenarios }) => (
        <Section key={nom} titre={nom} principale>
          <div className={`${styles.texte} ${styles.groupe}`}>
            <p>{question}</p>
            <p className={styles.secondaire}>{apparition}</p>
          </div>
          <dl className={styles.scenarios}>
            {scenarios.map((s) => (
              <div key={s.nom} className={styles.scenario}>
                <dt className={styles.nom}>{s.nom}</dt>
                <dd className={styles.secondaire}>{s.explication}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ))}
      <div className={styles.texte}>
        <p>Un scénario n’apparaît dans les résultats que si votre saisie le permet.</p>
        <p>La Synthèse indique pourquoi les autres sont écartés.</p>
      </div>
    </>
  );
}
