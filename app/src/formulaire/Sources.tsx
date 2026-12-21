import type { Champ } from '../saisie/champs';
import type { Saisie } from '../saisie/saisie';
import styles from './Sources.module.css';

const dateAffichee = (iso: string) => iso.split('-').reverse().join('/');

export function Sources({ champs, saisie }: { champs: readonly Champ[]; saisie: Saisie }) {
  const libelles = new Map<string, Set<string>>();
  for (const c of champs) {
    for (const { source, date } of c.proposition(saisie)?.sources ?? []) {
      const texte = `${source}, ${dateAffichee(date)}`;
      libelles.set(texte, (libelles.get(texte) ?? new Set()).add(c.libelle));
    }
  }
  if (libelles.size === 0) return null;
  return (
    <details className={styles.sources}>
      <summary>Sources des valeurs proposées</summary>
      <dl>
        {[...libelles].map(([texte, noms]) => (
          <div key={texte}>
            <dt>{[...noms].join(', ')}</dt>
            <dd>{texte}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
