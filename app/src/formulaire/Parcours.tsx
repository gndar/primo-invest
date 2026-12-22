import { useId, useMemo, useState } from 'react';
import { LOCATIF_PREVU, nomLocatif, valeurEffective, type Champ } from '../saisie/champs';
import { valeurAffichee } from '../saisie/controle';
import { NON } from '../saisie/effet';
import { ecranSuivant, estAccepte, etatDuParcours, premierIncomplet, refusDe, repondre, retireDesBiens, saisieDuParcours, type Ecran, type Etat, type Reponses } from '../saisie/parcours';
import { biensLocatifs, estVide, type Saisie, type Valeur } from '../saisie/saisie';
import { verifier, type Erreur } from '../saisie/verifier';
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
  const surValeur = (v: Valeur) => onReponse(champ.ecrire(saisie, v));
  const brouillon = useBrouillon(champ, valeur, surValeur);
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
            <button key={o.value} type="button" className={styles.option} aria-pressed={valeur === o.value} onClick={() => surValeur(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      )}
      {champ.type === 'choix' && !boutons && (
        <div className={styles.grandChamp}>
          <select {...commun} className={styles.moyen} data-vide={valeur === null || undefined} value={valeur ?? ''} onChange={(e) => surValeur(e.target.value)}>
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

function Suppression({ saisie, onGarder, onSupprimer, onQuitter }: { saisie: Saisie; onGarder: () => void; onSupprimer: () => void; onQuitter: () => void }) {
  const noms = biensLocatifs(saisie).map((_, rang) => nomLocatif(saisie, rang));
  const plusieurs = noms.length > 1;
  return (
    <div className={styles.ecran}>
      <div className={styles.avancement}>
        <Quitter onQuitter={onQuitter} />
      </div>
      <TitreEcran className={styles.accueil}>{plusieurs ? 'Supprimer vos biens locatifs\u202f?' : 'Supprimer votre bien locatif\u202f?'}</TitreEcran>
      <p className={styles.presentation}>Répondre « Non » efface de votre saisie&#8239;:</p>
      <ul className={styles.biens}>
        {noms.map((nom, rang) => (
          <li key={rang}>{nom}</li>
        ))}
      </ul>
      <button type="button" className={styles.supprimer} onClick={onSupprimer}>
        {plusieurs ? 'Supprimer ces biens' : 'Supprimer ce bien'}
      </button>
      <button type="button" className={styles.continuer} onClick={onGarder}>
        {plusieurs ? 'Garder mes biens' : 'Garder mon bien'}
      </button>
    </div>
  );
}

type Proprietes = { saisie: Saisie; anneeDepart: number; onSaisie: (s: Saisie) => void; onTerminer: () => void; onQuitter: () => void };

type Navigation = { etat: Etat; erreurs: readonly Erreur[]; onReponse: (s: Saisie, avance: boolean) => void; onSuivant: () => void; onRetour: () => void };

function EcranDeQuestions({ etat: { ecran, rang, total, precedent }, saisie, erreurs, onReponse, onSuivant, onRetour, onQuitter }: Pick<Proprietes, 'saisie' | 'onQuitter'> & Navigation) {
  const position = `écran ${rang} sur ${total}`;
  const pret = estAccepte(saisie, ecran, erreurs);
  const seule = ecran.questions.length === 1;
  const choixSeul = seule && ecran.questions[0]?.type === 'choix';
  return (
    <form
      className={styles.ecran}
      aria-label={`${ecran.etape}, ${position}`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pret) onSuivant();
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
        <Question key={c.id} champ={c} saisie={saisie} erreur={refusDe(erreurs, c)} onReponse={(s) => onReponse(s, choixSeul)} seule={seule} autoFocus={i === 0} />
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

function Questions({ saisie: conservee, anneeDepart, onSaisie, onTerminer, onQuitter }: Proprietes) {
  const [enAttente, setEnAttente] = useState<Omit<Reponses, 'conservee'>>({ demenagementEnAttente: false, bienEnAttente: null });
  const [aConfirmer, setAConfirmer] = useState(false);
  const [position, setPosition] = useState(() => premierIncomplet(conservee).position);
  const saisie = useMemo(() => saisieDuParcours({ conservee, ...enAttente }), [conservee, enAttente]);
  const erreurs = useMemo(() => verifier(saisie, anneeDepart), [saisie, anneeDepart]);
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
  const enregistrer = (s: Saisie, avance: boolean) => {
    const { conservee: aConserver, ...reste } = repondre({ conservee, ...enAttente }, s, anneeDepart);
    setEnAttente(reste);
    onSaisie(aConserver);
    if (avance && estAccepte(s, ecran, verifier(s, anneeDepart))) avancer(s);
  };
  const surReponse = (s: Saisie, avance: boolean) => {
    if (retireDesBiens(conservee, s)) setAConfirmer(true);
    else enregistrer(s, avance);
  };
  if (aConfirmer && biensLocatifs(conservee).length > 0) {
    return (
      <Suppression
        saisie={conservee}
        onGarder={() => setAConfirmer(false)}
        onSupprimer={() => {
          setAConfirmer(false);
          enregistrer(LOCATIF_PREVU.ecrire(conservee, NON), true);
        }}
        onQuitter={onQuitter}
      />
    );
  }
  return <EcranDeQuestions key={ecran.position} etat={etat} saisie={saisie} erreurs={erreurs} onReponse={surReponse} onSuivant={() => avancer(saisie)} onRetour={() => precedent && aller(precedent)} onQuitter={onQuitter} />;
}

export function Parcours(proprietes: Proprietes) {
  const accueil = useVideDepuisLOuverture(estVide(proprietes.saisie));
  const [questionsOuvertes, setQuestionsOuvertes] = useState(false);
  if (accueil && !questionsOuvertes) return <Bienvenue onCommencer={() => setQuestionsOuvertes(true)} onQuitter={proprietes.onQuitter} />;
  return (
    <FocusSurTitre value={true}>
      <Questions {...proprietes} />
    </FocusSurTitre>
  );
}
