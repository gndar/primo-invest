import { useId } from 'react';
import { uniteCollee } from '../format';
import type { Champ } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import type { Valeur } from '../saisie/saisie';
import { Icon } from '../ui/Icon';
import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import styles from './Ligne.module.css';
import { useBrouillon } from './useBrouillon';

export type ChampDeLigne = Pick<Champ, 'type' | 'libelle' | 'suffixe' | 'options' | 'bornes'> & Partial<Pick<Champ, 'precision'>>;

type Proprietes = {
  champ: ChampDeLigne;
  valeur: Valeur;
  proposition?: Valeur;
  erreur: string | null;
  bloque?: boolean;
  autoFocus?: boolean;
  onValeur: (v: Valeur) => void;
};

export function Ligne({ champ, valeur: saisie, proposition = null, erreur, bloque = false, autoFocus = false, onValeur }: Proprietes) {
  const id = useId();
  const valeur = saisie ?? proposition;
  const propose = saisie === null && proposition !== null;
  const brouillon = useBrouillon(champ, valeur, onValeur);
  const modifie = saisie !== null && proposition !== null && saisie !== proposition;
  const note = erreur ?? champ.precision ?? null;
  const description = [note !== null && `${id}-note`, propose && `${id}-propose`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={styles.ligne} data-propose={propose || undefined} data-manque={valeur === null || undefined} data-bloque={bloque || undefined}>
      <div className={styles.intitule}>
        <label htmlFor={id}>{champ.libelle}</label>
        {note !== null && (
          <p key={erreur === null ? 'precision' : 'erreur'} id={`${id}-note`} className={erreur === null ? styles.precision : styles.erreur} role={erreur === null ? undefined : 'alert'}>
            {note}
          </p>
        )}
        {propose && <PourLecteurEcran id={`${id}-propose`}>Valeur proposée</PourLecteurEcran>}
        {modifie && (
          <button type="button" className={styles.retablir} onClick={() => onValeur(null)}>
            Rétablir {valeurAffichee(champ, proposition)}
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
          <select id={id} autoFocus={autoFocus} value={valeur ?? ''} aria-invalid={erreur !== null} aria-describedby={description} onChange={(e) => onValeur(e.target.value)}>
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
          <input id={id} autoFocus={autoFocus} className={styles.valeur} data-valeur-saisie="" placeholder={bloque ? '' : 'Saisir'} disabled={bloque} aria-invalid={erreur !== null} aria-describedby={description} {...brouillon} />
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
