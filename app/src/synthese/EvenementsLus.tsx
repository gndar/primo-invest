import { Fragment } from 'react';
import { textesEn, type EvenementDate } from './evenements';
import styles from './Synthese.module.css';

const enumerer = (textes: readonly string[]) =>
  textes.map((texte, i) => (
    <Fragment key={i}>
      <span className={styles.evenement}>{i < textes.length - 1 ? `${texte},` : texte}</span>{' '}
    </Fragment>
  ));

export function EvenementsLus({ evenements, lue, places }: { evenements: readonly EvenementDate[]; lue: number | null; places: readonly (readonly string[])[] }) {
  if (places.length === 0) return null;
  return (
    <span className={styles.evenements}>
      {places.map((textes, i) => (
        <span key={i} className={styles.place} aria-hidden="true">
          {enumerer(textes)}
        </span>
      ))}
      <span data-evenements="">{enumerer(textesEn(evenements, lue))}</span>
    </span>
  );
}
