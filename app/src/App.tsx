import { useDeferredValue, useMemo, useState } from 'react';
import styles from './App.module.css';
import { Invitation } from './formulaire/Invitation';
import { Parcours } from './formulaire/Parcours';
import { Saisie } from './formulaire/Saisie';
import { Alerte, EcranAvis } from './partage/Avis';
import { useConservation } from './partage/useConservation';
import { Retraite } from './retraite/Retraite';
import type { Onglet } from './saisie/champs';
import { marcheAffiche } from './saisie/champsMarche';
import type { Cible, Signalements } from './saisie/cibles';
import { modifier } from './saisie/modification';
import { questions } from './saisie/parcours';
import { SAISIE_VIDE, type Saisie as SaisieMenage } from './saisie/saisie';
import { calculer, type ChoixRetraite } from './saisie/simulation';
import { fenetreDe, limitesRetraite, verifier, type IdErreur } from './saisie/verifier';
import { Scenarios } from './scenarios/Scenarios';
import { signalements, type Unite } from './synthese/donnees';
import { Synthese } from './synthese/Synthese';
import { OuvrirSynthese } from './ui/ouvrirSynthese';
import { Entete } from './ui/Entete';
import { TabBar, type TabItem } from './ui/TabBar';

type Tab = 'synthese' | 'retraite' | 'saisie' | 'scenarios';

const tabs: readonly TabItem<Tab>[] = [
  { value: 'synthese', label: 'Synthèse', icon: 'synthese' },
  { value: 'retraite', label: 'Retraite', icon: 'retraite' },
  { value: 'saisie', label: 'Saisie', icon: 'saisie' },
  { value: 'scenarios', label: 'Scénarios', icon: 'scenarios' },
];

const SANS_SIGNALEMENT: Signalements = new Map();

const TITRES = { synthese: 'Synthèse', retraite: 'Retraite' } as const;

function avecRetraite(s: SaisieMenage, avant: ChoixRetraite | undefined, { mode, ageDepart, duree }: ChoixRetraite): SaisieMenage {
  const menage = { ...s.menage };
  if (mode !== avant?.mode) menage.mode = mode;
  if (ageDepart !== avant?.ageDepart) menage.depart = ageDepart;
  if (duree !== avant?.duree) menage.duree = duree;
  return { ...s, menage };
}

export function App() {
  const [anneeDepart] = useState(() => new Date().getFullYear());
  const [tab, setTab] = useState<Tab>('synthese');
  const [onglet, setOnglet] = useState<Onglet>('menage');
  const [cible, setCible] = useState<Cible | null>(null);
  const [unite, setUnite] = useState<Unite>('constants');
  const ouvrirSynthese = () => {
    setParcours(false);
    setTab('synthese');
    window.scrollTo({ top: 0 });
  };
  const ouvrirSaisie = () => {
    setParcours(false);
    setCible(null);
    setOnglet(erreurs[0]?.onglet ?? 'menage');
    setTab('saisie');
    window.scrollTo({ top: 0 });
  };
  const ouvrirParcours = () => {
    window.scrollTo({ top: 0 });
    setParcours(true);
  };
  const { saisie, conserver, alerte, avis } = useConservation({ onOuvrir: ouvrirSynthese, onEffacer: () => setParcours(true) });
  const surSaisie = (s: SaisieMenage) => conserver(modifier(saisie, s, anneeDepart));
  const [parcours, setParcours] = useState(saisie === SAISIE_VIDE);
  const erreurs = useMemo(() => verifier(saisie, anneeDepart), [saisie, anneeDepart]);
  const affichee = !avis && !parcours && tab !== 'scenarios';
  const saisieDifferee = useDeferredValue(saisie);
  const saisieCalculee = tab === 'saisie' ? saisieDifferee : saisie;
  const calcul = useMemo(() => (affichee ? calculer(saisieCalculee, anneeDepart) : null), [affichee, saisieCalculee, anneeDepart]);
  const simulation = calcul && 'simulation' in calcul ? calcul.simulation : null;
  const signales = useMemo(() => (simulation ? signalements(simulation) : SANS_SIGNALEMENT), [simulation]);
  const select = (next: Tab) => {
    setCible(null);
    setTab(next);
    window.scrollTo({ top: 0 });
  };
  const allerA = (c: Cible) => {
    window.scrollTo({ top: 0 });
    setCible(c);
    setOnglet(c.onglet);
    setTab('saisie');
  };
  if (avis) {
    return (
      <div className={styles.shell}>
        <main className={styles.page}>
          <EcranAvis avis={avis} />
        </main>
      </div>
    );
  }
  if (parcours) {
    return (
      <div className={styles.shell}>
        <main className={styles.page}>
          {alerte !== null && <Alerte raison={alerte} />}
          <Parcours saisie={saisie} erreurs={erreurs} onSaisie={surSaisie} onTerminer={ouvrirSynthese} onQuitter={ouvrirSaisie} />
        </main>
      </div>
    );
  }
  const guidees = new Set<IdErreur>(questions(saisie).map((c) => c.id));
  const vide = saisie === SAISIE_VIDE;
  const aGuider = erreurs.some((e) => e.manquant && guidees.has(e.id));
  const remplir = aGuider ? ouvrirParcours : ouvrirSaisie;
  return (
    <div className={styles.shell}>
      <main className={styles.page}>
        <OuvrirSynthese value={() => select('synthese')}>
          {alerte !== null && <Alerte raison={alerte} />}
          {((tab === 'synthese' && vide) || (tab === 'retraite' && !simulation)) && (
            <>
              <Entete titre={TITRES[tab]} logo />
              <Invitation vide={vide} erreurs={erreurs} onRemplir={remplir} />
            </>
          )}
          {tab === 'synthese' && !vide && (
            <Synthese
              simulation={simulation}
              erreurs={erreurs}
              periode={fenetreDe(saisie, anneeDepart)}
              unite={unite}
              onUnite={setUnite}
              marcheAffiche={marcheAffiche(saisie)}
              onMarche={(marche) => surSaisie({ ...saisie, marche })}
              onRemplir={remplir}
              onCible={allerA}
            />
          )}
          {tab === 'retraite' && simulation && <Retraite simulation={simulation} limites={limitesRetraite(saisie, anneeDepart)} unite={unite} onUnite={setUnite} onChoix={(c) => surSaisie(avecRetraite(saisie, simulation.entree.retraite, c))} onCible={allerA} />}
          {tab === 'saisie' && <Saisie saisie={saisie} erreurs={erreurs} signalements={signales} anneeDepart={anneeDepart} ongletInitial={onglet} cibleInitiale={cible} onSaisie={surSaisie} onParcours={ouvrirParcours} />}
          {tab === 'scenarios' && <Scenarios />}
        </OuvrirSynthese>
      </main>
      <TabBar items={tabs} current={tab} onSelect={select} />
    </div>
  );
}
