import { useId, useState } from 'react';
import { valeurEffective, type Champ } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import { derivesDuLogement, questions } from '../saisie/parcours';
import { estVide, type Saisie } from '../saisie/saisie';
import type { Erreur } from '../saisie/verifier';
import { Icon } from '../ui/Icon';
import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import { FocusSurTitre, TitreEcran } from '../ui/TitreEcran';
import styles from './Parcours.module.css';
import { useBrouillon } from './useBrouillon';
import { useVideDepuisLOuverture } from './useVideDepuisLOuverture';

type Proprietes = {
  champ: Champ;
  rang: number;
  total: number;
  saisie: Saisie;
  erreur: string | null;
  onSaisie: (s: Saisie) => void;
  onSuivant: () => void;
  onRetour: (() => void) | null;
  onQuitter: () => void;
};

function Quitter({ onQuitter }: { onQuitter: () => void }) {
  return (
    <button type="button" className={styles.quitter} onClick={onQuitter}>
      Quitter<PourLecteurEcran> le parcours</PourLecteurEcran>
    </button>
  );
}

function Bienvenue({ onCommencer, onQuitter }: { onCommencer: () => void; onQuitter: () => void }) {
  return (
    <div className={styles.question}>
      <div className={styles.avancement}>
        <Quitter onQuitter={onQuitter} />
      </div>
      <TitreEcran className={styles.titre}>Bienvenue</TitreEcran>
      <p className={styles.presentation}>Primo Invest vous aide à faire les meilleurs choix pour vos premiers investissements immobiliers.</p>
      <p className={styles.precision}>Vos données restent sur votre appareil.</p>
      <button type="button" className={styles.continuer} onClick={onCommencer}>
        Commencer
      </button>
    </div>
  );
}

function Question({ champ, rang, total, saisie, erreur, onSaisie, onSuivant, onRetour, onQuitter }: Proprietes) {
  const id = useId();
  const valeur = champ.valeur(saisie);
  const brouillon = useBrouillon(champ, valeur, (v) => onSaisie(champ.ecrire(saisie, v)));
  const pret = valeur !== null && erreur === null;
  const derives = champ.id === 'logementAAcquerir.surface' && pret ? derivesDuLogement(saisie) : [];
  return (
    <form
      className={styles.question}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pret) onSuivant();
      }}
    >
      <div className={styles.avancement}>
        {onRetour && (
          <button type="button" className={styles.retour} aria-label="Question précédente" onClick={onRetour}>
            <Icon name="chevron" />
          </button>
        )}
        <progress className={styles.barre} value={rang} max={total} aria-label="Avancement" />
        <span className={styles.meta}>
          {rang}/{total}
        </span>
        <Quitter onQuitter={onQuitter} />
      </div>
      <TitreEcran className={styles.titre}>{champ.type === 'choix' ? <span id={id}>{champ.question}</span> : <label htmlFor={id}>{champ.question}</label>}</TitreEcran>
      {champ.aide.length > 0 && (
        <ul className={styles.aide}>
          {champ.aide.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {champ.type === 'choix' ? (
        <div className={champ.options.length > 5 ? styles.deuxColonnes : styles.choix} role="group" aria-labelledby={id}>
          {champ.options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={styles.option}
              aria-pressed={valeur === o.value}
              onClick={() => {
                onSaisie(champ.ecrire(saisie, o.value));
                onSuivant();
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.grandChamp}>
          <input id={id} className={styles.grand} {...brouillon} aria-invalid={erreur !== null} aria-describedby={erreur === null ? undefined : `${id}-erreur`} autoFocus />
          <span className={styles.grandSuffixe}>{champ.suffixe}</span>
        </div>
      )}
      {erreur !== null && (
        <p id={`${id}-erreur`} className={styles.erreur} role="alert">
          {erreur}
        </p>
      )}
      {derives.length > 0 && (
        <dl className={styles.derive}>
          {derives.map((c) => {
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
      )}
      {(champ.type !== 'choix' || pret) && (
        <button type="submit" className={styles.continuer} disabled={!pret}>
          {rang === total ? 'Voir la synthèse' : 'Continuer'}
        </button>
      )}
    </form>
  );
}

type Etapes = { saisie: Saisie; erreurs: readonly Erreur[]; onSaisie: (s: Saisie) => void; onTerminer: () => void; onQuitter: () => void };

function Questions({ saisie, erreurs, onSaisie, onTerminer, onQuitter }: Etapes) {
  const suite = questions(saisie);
  const [rang, setRang] = useState(() => Math.max(0, suite.findIndex((c) => c.valeur(saisie) === null)));
  const i = Math.min(rang, suite.length - 1);
  const champ = suite[i];
  if (!champ) throw new Error('parcours sans question');
  const aller = (r: number) => {
    setRang(r);
    window.scrollTo({ top: 0 });
  };
  return (
    <Question
      key={champ.id}
      champ={champ}
      rang={i + 1}
      total={suite.length}
      saisie={saisie}
      erreur={erreurs.find((e) => e.id === champ.id && !e.manquant)?.message ?? null}
      onSaisie={onSaisie}
      onSuivant={() => (i === suite.length - 1 ? onTerminer() : aller(i + 1))}
      onRetour={i === 0 ? null : () => aller(i - 1)}
      onQuitter={onQuitter}
    />
  );
}

export function Parcours(etapes: Etapes) {
  const accueil = useVideDepuisLOuverture(estVide(etapes.saisie));
  const [commence, setCommence] = useState(false);
  if (accueil && !commence) return <Bienvenue onCommencer={() => setCommence(true)} onQuitter={etapes.onQuitter} />;
  return (
    <FocusSurTitre value={true}>
      <Questions {...etapes} />
    </FocusSurTitre>
  );
}
