import { useId } from 'react';
import { uniteCollee } from '../format';
import type { Champ, Proposition } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import type { Valeur } from '../saisie/saisie';
import { Icon } from '../ui/Icon';
import styles from './Ligne.module.css';
import { useBrouillon } from './useBrouillon';

export type ChampDeLigne = Pick<Champ, 'type' | 'libelle' | 'suffixe' | 'options' | 'bornes'>;

type Proprietes = {
  champ: ChampDeLigne;
  valeur: Valeur;
  proposition?: Proposition | null;
  erreur: string | null;
  precision?: string | null;
  bloque?: boolean;
  onValeur: (v: Valeur) => void;
};

export function Ligne({ champ, valeur: saisie, proposition = null, erreur, precision = null, bloque = false, onValeur }: Proprietes) {
  const id = useId();
  const valeur = saisie ?? proposition?.valeur ?? null;
  const propose = saisie === null && proposition !== null;
  const brouillon = useBrouillon(champ, valeur, onValeur);
  const modifie = saisie !== null && proposition !== null && saisie !== proposition.valeur;
  const note = erreur !== null || modifie || propose || precision !== null ? `${id}-note` : undefined;
  return (
    <div className={styles.ligne} data-propose={propose || undefined} data-manque={valeur === null || undefined} data-bloque={bloque || undefined}>
      <div className={styles.intitule}>
        <label htmlFor={id}>{champ.libelle}</label>
        {erreur !== null && (
          <p id={note} className={styles.erreur} role="alert">
            {erreur}
          </p>
        )}
        {propose && erreur === null && (
          <p id={note} className={styles.origine}>
            {proposition.origine}
          </p>
        )}
        {precision !== null && erreur === null && (
          <p id={note} className={styles.origine}>
            {precision}
          </p>
        )}
        {modifie && (
          <button type="button" className={styles.retablir} onClick={() => onValeur(null)}>
            Rétablir {valeurAffichee(champ, proposition.valeur)}
          </button>
        )}
      </div>
      {champ.type === 'choix' ? (
        <span className={styles.liste}>
          <span className={styles.valeur} data-valeur-saisie="" aria-hidden="true">
            {valeur === null ? 'Choisir' : valeurAffichee(champ, valeur)}
          </span>
          <span className={styles.unite} data-unite="" aria-hidden="true">
            <Icon name="chevron" size="label" />
          </span>
          <select id={id} value={valeur ?? ''} aria-invalid={erreur !== null} aria-describedby={note} onChange={(e) => onValeur(e.target.value)}>
            <option value="" disabled>
              Choisir
            </option>
            {champ.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </span>
      ) : (
        <span className={champ.type === 'texte' ? styles.texte : styles.saisie}>
          <input id={id} className={styles.valeur} data-valeur-saisie="" placeholder={bloque ? '' : 'Saisir'} disabled={bloque} aria-invalid={erreur !== null} aria-describedby={note} {...brouillon} />
          {champ.suffixe !== '' && (
            <span className={styles.unite} data-unite="">
              {uniteCollee(champ.suffixe) ? '' : '\u202f'}
              {champ.suffixe}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
