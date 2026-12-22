import { Entete } from '../ui/Entete';
import { Icon } from '../ui/Icon';
import { Section } from '../ui/Section';
import { EXPLICATIONS } from './explications';
import styles from './Scenarios.module.css';

export function Scenarios() {
  return (
    <>
      <Entete titre="Scénarios" logo />
      <div className={styles.texte}>
        <p>Les scénarios sont rangés en groupes, selon ce que vous prévoyez. Ouvrez celui qui vous ressemble.</p>
      </div>
      <div>
        {EXPLICATIONS.map(({ nom, titre, question, apparition, scenarios }) => (
          <details key={nom} className={styles.groupe}>
            <summary className={styles.resume}>
              <h2 className={styles.titre}>{titre}</h2>
              <span className={styles.chevron} aria-hidden="true">
                <Icon name="chevron" size="label" />
              </span>
              <p className={styles.question}>{question}</p>
            </summary>
            <div className={styles.contenu}>
              <p className={styles.secondaire}>{apparition}</p>
              {titre !== nom && <p className={styles.secondaire}>Dans la Synthèse et la Retraite, ce groupe s’appelle «&#8239;{nom}&#8239;».</p>}
              <dl className={styles.scenarios}>
                {scenarios.map((s) => (
                  <div key={s.nom} className={styles.scenario}>
                    <dt className={styles.nom}>{s.nom}</dt>
                    <dd className={styles.secondaire}>{s.explication}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </details>
        ))}
      </div>
      <Section titre="Ce que les scénarios ont en commun" principale>
        <div className={`${styles.texte} ${styles.commun}`}>
          <p>Tous les scénarios partent d’un point de départ commun&#8239;: un budget mensuel, une épargne disponible et un logement occupé.</p>
          <p>Dans tous les scénarios, un budget est alloué pour toutes les dépenses relatives au logement et à l’épargne.</p>
          <p>Jusqu’à la retraite, le budget qui ne sert ni au logement ni aux biens loués est versé dans la partie épargne.</p>
        </div>
      </Section>
      <Section titre="Lire les résultats" principale>
        <div className={`${styles.texte} ${styles.commun}`}>
          <p>La Synthèse et la Retraite affichent un seul groupe à la fois.</p>
          <p>Ne comparez pas les montants de deux groupes&#8239;: d’un groupe à l’autre, vous ne vivez pas dans les mêmes logements.</p>
          <p>Un scénario n’apparaît dans les résultats que si votre saisie le permet. La Synthèse indique pourquoi les autres sont écartés.</p>
        </div>
      </Section>
    </>
  );
}
