import { useId, useState } from 'react';
import { uniteCollee } from '../format';
import type { Champ } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import type { Valeur } from '../saisie/saisie';
import { Icon } from '../ui/Icon';
import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import styles from './Ligne.module.css';
import { useBrouillon } from './useBrouillon';

export type ChampDeLigne = Pick<Champ, 'type' | 'libelle' | 'suffixe' | 'options' | 'bornes'> & Partial<Pick<Champ, 'precision'>>;

type Etat = 'bloquee' | 'refusee' | 'a-remplir' | 'proposee' | 'saisie' | 'fixee';

type Proprietes = {
  champ: ChampDeLigne;
  valeur: Valeur;
  proposition?: Valeur;
  erreur: string | null;
  signalements?: readonly string[] | undefined;
  personnalisee?: boolean;
  bloque?: boolean;
  autoFocus?: boolean;
  onValeur: (v: Valeur) => void;
};

function etatDe(saisie: Valeur, proposition: Valeur | undefined, erreur: string | null, bloque: boolean): Etat {
  if (bloque) return 'bloquee';
  if (saisie === null && (proposition ?? null) === null) return 'a-remplir';
  if (erreur !== null) return 'refusee';
  if (proposition === undefined) return 'fixee';
  return saisie === null ? 'proposee' : 'saisie';
}

export function Ligne({ champ, valeur: saisie, proposition: proposee, erreur, signalements = [], personnalisee = false, bloque = false, autoFocus = false, onValeur }: Proprietes) {
  const id = useId();
  const proposition = proposee ?? null;
  const valeur = saisie ?? proposition;
  const etat = etatDe(saisie, proposee, erreur, bloque);
  const propose = saisie === null && proposition !== null;
  const brouillon = useBrouillon(champ, valeur, onValeur);
  const note = erreur ?? champ.precision ?? null;
  const raisons = erreur === null ? signalements : [];
  const signale = raisons.length > 0;
  const marquee = personnalisee && erreur === null && !bloque;
  const [raisonOuverte, setRaisonOuverte] = useState(autoFocus && signale);
  if (raisonOuverte && !signale) setRaisonOuverte(false);
  const description = [signale && `${id}-raisons`, note !== null && `${id}-note`, propose && `${id}-propose`, marquee && `${id}-personnalisee`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={styles.ligne} data-etat={etat}>
      <div className={styles.intitule}>
        <label htmlFor={id}>{champ.libelle}</label>
        {signale && (
          <div id={`${id}-raisons`} className={styles.raisons} hidden={!raisonOuverte}>
            {raisons.map((raison) => (
              <p key={raison}>{raison}</p>
            ))}
          </div>
        )}
        {note !== null && (
          <p key={erreur === null ? 'precision' : 'erreur'} id={`${id}-note`} className={erreur === null ? styles.precision : styles.erreur} role={erreur === null ? undefined : 'alert'}>
            {erreur !== null && <Icon name="alerte" size="label" />}
            {note}
          </p>
        )}
        {propose && <PourLecteurEcran id={`${id}-propose`}>Valeur proposée</PourLecteurEcran>}
        {marquee && <PourLecteurEcran id={`${id}-personnalisee`}>Valeur personnalisée</PourLecteurEcran>}
      </div>
      {champ.type === 'choix' ? (
        <span className={styles.liste}>
          <span className={styles.valeur} data-valeur-saisie="" aria-hidden="true">
            {valeur === null ? 'Choisir' : valeurAffichee(champ, valeur)}
          </span>
          <span className={styles.unite} data-unite="" aria-hidden="true">
            <Icon name="chevron" size="label" />
          </span>
          <select id={id} autoFocus={autoFocus} value={valeur ?? ''} aria-invalid={erreur !== null} aria-describedby={description} onChange={(e) => onValeur(e.target.value || null)}>
            {proposition === null && (
              <option value="" disabled>
                Choisir
              </option>
            )}
            {proposition !== null && saisie !== null && <option value="">{`Valeur proposée\u202f: ${valeurAffichee(champ, proposition)}`}</option>}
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
          {marquee && (
            <span className={styles.repere} data-copie={brouillon.value}>
              <span className={styles.personnalisee} data-personnalisee="" />
            </span>
          )}
          {signale && (
            <span className={styles.repere} data-copie={brouillon.value}>
              <button type="button" className={styles.pastille} aria-label={`Hypothèse non valide\u202f: ${champ.libelle}`} aria-expanded={raisonOuverte} aria-controls={`${id}-raisons`} onClick={() => setRaisonOuverte(!raisonOuverte)}>
                <span aria-hidden="true">!</span>
              </button>
            </span>
          )}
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
