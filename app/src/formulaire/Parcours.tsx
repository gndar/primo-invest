import { useId, useState } from 'react';
import { valeurEffective, type Champ } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import { ecranSuivant, etatDuParcours, premierIncomplet, type Ecran, type Etat } from '../saisie/parcours';
import { estVide, type Saisie, type Valeur } from '../saisie/saisie';
import type { Erreur } from '../saisie/verifier';
import { Icon } from '../ui/Icon';
import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import { FocusSurTitre, TitreEcran } from '../ui/TitreEcran';
import styles from './Parcours.module.css';
import { useBrouillon } from './useBrouillon';
import { useVideDepuisLOuverture } from './useVideDepuisLOuverture';

const BOUTONS_MAX = 5;

function Quitter({ onQuitter }: { onQuitter: () => void }) {
  return (
    <button type="button" className={styles.quitter} onClick={onQuitter}>
      Quitter<PourLecteurEcran> le parcours</PourLecteurEcran>
    </button>
  );
}

function Bienvenue({ onCommencer, onQuitter }: { onCommencer: () => void; onQuitter: () => void }) {
  return (
    <div className={styles.ecran}>
      <div className={styles.avancement}>
        <Quitter onQuitter={onQuitter} />
      </div>
      <TitreEcran className={styles.accueil}>Bienvenue</TitreEcran>
      <p className={styles.presentation}>Primo Invest vous aide à faire les meilleurs choix pour vos premiers investissements immobiliers.</p>
      <p className={styles.precision}>Vos données restent sur votre appareil.</p>
      <button type="button" className={styles.continuer} onClick={onCommencer}>
        Commencer
      </button>
    </div>
  );
}

type Reponse = { champ: Champ; saisie: Saisie; erreur: string | null; onReponse: (s: Saisie) => void };

function Question({ champ, saisie, erreur, onReponse, seule, autoFocus }: Reponse & { seule: boolean; autoFocus: boolean }) {
  const id = useId();
  const valeur = champ.valeur(saisie);
  const repondre = (v: Valeur) => onReponse(champ.ecrire(saisie, v));
  const brouillon = useBrouillon(champ, valeur, repondre);
  const boutons = champ.type === 'choix' && champ.options.length <= BOUTONS_MAX;
  const description = [champ.aide.length > 0 && `${id}-aide`, erreur !== null && `${id}-erreur`].filter(Boolean).join(' ') || undefined;
  const commun = { id, 'aria-invalid': erreur !== null, 'aria-describedby': description };
  return (
    <div className={styles.question}>
      <h2 className={seule ? styles.titre : styles.intitule}>{boutons ? <span id={id}>{champ.question}</span> : <label htmlFor={id}>{champ.question}</label>}</h2>
      {champ.aide.length > 0 && (
        <ul id={`${id}-aide`} className={styles.aide}>
          {champ.aide.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {boutons && (
        <div className={styles.choix} role="group" aria-labelledby={id} aria-describedby={description}>
          {champ.options.map((o) => (
            <button key={o.value} type="button" className={styles.option} aria-pressed={valeur === o.value} onClick={() => repondre(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      )}
      {champ.type === 'choix' && !boutons && (
        <div className={styles.grandChamp}>
          <select {...commun} className={styles.moyen} data-vide={valeur === null || undefined} value={valeur ?? ''} onChange={(e) => repondre(e.target.value)}>
            <option value="" disabled>
              Choisir
            </option>
            {champ.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <span className={styles.chevron} aria-hidden="true">
            <Icon name="chevron" />
          </span>
        </div>
      )}
      {champ.type !== 'choix' && (
        <div className={styles.grandChamp}>
          <input {...commun} className={seule ? styles.grand : styles.moyen} {...brouillon} autoFocus={autoFocus} />
          <span className={styles.grandSuffixe}>{champ.suffixe}</span>
        </div>
      )}
      {erreur !== null && (
        <p id={`${id}-erreur`} className={styles.erreur} role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}

function Derives({ champs, saisie }: { champs: readonly Champ[]; saisie: Saisie }) {
  return (
    <dl className={styles.derive}>
      {champs.map((c) => {
        const propose = c.valeur(saisie) === null;
        return (
          <div key={c.id} data-propose={propose || undefined}>
            <dt>
              {c.libelle}
              {propose && <PourLecteurEcran>, valeur proposée</PourLecteurEcran>}
            </dt>
            <dd>{valeurAffichee(c, valeurEffective(saisie, c))}</dd>
          </div>
        );
      })}
    </dl>
  );
}

type Proprietes = { saisie: Saisie; erreurs: readonly Erreur[]; onSaisie: (s: Saisie) => void; onTerminer: () => void; onQuitter: () => void };

type Navigation = { etat: Etat; onSuivant: (s: Saisie) => void; onRetour: () => void };

function EcranDeQuestions({ etat: { ecran, rang, total, precedent }, saisie, erreurs, onSaisie, onSuivant, onRetour, onQuitter }: Omit<Proprietes, 'onTerminer'> & Navigation) {
  const position = `écran ${rang} sur ${total}`;
  const erreurDe = (c: Champ) => erreurs.find((e) => e.id === c.id && !e.manquant)?.message ?? null;
  const pret = ecran.questions.every((c) => c.valeur(saisie) !== null && erreurDe(c) === null);
  const seule = ecran.questions.length === 1;
  const choixSeul = seule && ecran.questions[0]?.type === 'choix';
  const repondre = (s: Saisie) => {
    onSaisie(s);
    if (choixSeul) onSuivant(s);
  };
  return (
    <form
      className={styles.ecran}
      aria-label={`${ecran.etape}, ${position}`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pret) onSuivant(saisie);
      }}
    >
      <div className={styles.avancement}>
        {precedent && (
          <button type="button" className={styles.retour} aria-label="Écran précédent" onClick={onRetour}>
            <Icon name="chevron" />
          </button>
        )}
        <TitreEcran className={styles.etape}>
          {ecran.etape}
          <PourLecteurEcran>{`, ${position}`}</PourLecteurEcran>
        </TitreEcran>
        <progress className={styles.barre} value={rang} max={total} aria-label="Avancement" />
        <span className={styles.meta} aria-hidden="true">
          {rang}/{total}
        </span>
        <Quitter onQuitter={onQuitter} />
      </div>
      {ecran.questions.map((c, i) => (
        <Question key={c.id} champ={c} saisie={saisie} erreur={erreurDe(c)} onReponse={repondre} seule={seule} autoFocus={i === 0} />
      ))}
      {pret && ecran.derives.length > 0 && <Derives champs={ecran.derives} saisie={saisie} />}
      {(!choixSeul || pret) && (
        <button type="submit" className={styles.continuer} disabled={!pret}>
          {rang === total ? 'Voir la synthèse' : 'Continuer'}
        </button>
      )}
    </form>
  );
}

function Questions({ onTerminer, ...proprietes }: Proprietes) {
  const { saisie } = proprietes;
  const [position, setPosition] = useState(() => premierIncomplet(saisie).position);
  const etat = etatDuParcours(saisie, position);
  const { ecran, precedent } = etat;
  const aller = (e: Ecran) => {
    setPosition(e.position);
    window.scrollTo({ top: 0 });
  };
  const avancer = (s: Saisie) => {
    const suivant = ecranSuivant(s, ecran.position);
    if (suivant) aller(suivant);
    else onTerminer();
  };
  return <EcranDeQuestions key={ecran.position} {...proprietes} etat={etat} onSuivant={avancer} onRetour={() => precedent && aller(precedent)} />;
}

export function Parcours(proprietes: Proprietes) {
  const accueil = useVideDepuisLOuverture(estVide(proprietes.saisie));
  const [commence, setCommence] = useState(false);
  if (accueil && !commence) return <Bienvenue onCommencer={() => setCommence(true)} onQuitter={proprietes.onQuitter} />;
  return (
    <FocusSurTitre value={true}>
      <Questions {...proprietes} />
    </FocusSurTitre>
  );
}
