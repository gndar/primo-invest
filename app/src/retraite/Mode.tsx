import { useId } from 'react';
import type { ModeRetraite } from '../moteur/simuler';
import { MODES } from '../saisie/champs';
import type { ChoixRetraite } from '../saisie/simulation';
import type { LimitesRetraite } from '../saisie/verifier';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import curseur from '../synthese/Synthese.module.css';
import styles from './Mode.module.css';

const OPTIONS_MODE = (Object.keys(MODES) as ModeRetraite[]).map((value) => ({ value, label: MODES[value] }));
const ans = (v: number) => `${v}\u00a0ans`;

function Choix<V extends string>({ libelle, aside, options, value, onChange }: { libelle: string; aside?: string; options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <div className={styles.champ}>
      <p className={styles.tete} aria-hidden="true">
        <span>{libelle}</span>
        {aside && <span className={styles.aside}>{aside}</span>}
      </p>
      <Segmented legend={libelle} options={options} value={value} onChange={onChange} fill />
    </div>
  );
}

function Curseur({ libelle, valeur, bornes, value, onChange }: { libelle: string; valeur: string; bornes: { min: number; max: number }; value: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className={styles.champ}>
      <label className={styles.tete} htmlFor={id}>
        <span>{libelle}</span>
        <span className={styles.aside}>{valeur}</span>
      </label>
      <input id={id} className={curseur.curseur} type="range" min={bornes.min} max={bornes.max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function FeuilleMode({ open, choix, limites, anneeRetraite, onChoix, onFermer }: { open: boolean; choix: ChoixRetraite; limites: LimitesRetraite; anneeRetraite: number; onChoix: (c: ChoixRetraite) => void; onFermer: () => void }) {
  return (
    <Sheet open={open} title="Mode" onRequestClose={onFermer}>
      <Choix libelle="Mode" options={OPTIONS_MODE} value={choix.mode} onChange={(mode) => onChoix({ ...choix, mode })} />
      <Curseur libelle="Départ à la retraite" valeur={`${ans(choix.ageDepart)} en ${anneeRetraite}`} bornes={limites.departALaRetraite} value={choix.ageDepart} onChange={(ageDepart) => onChoix({ ...choix, ageDepart })} />
      <Curseur libelle="Durée de la retraite" valeur={ans(choix.duree)} bornes={limites.duree} value={choix.duree} onChange={(duree) => onChoix({ ...choix, duree })} />
    </Sheet>
  );
}
