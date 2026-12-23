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
import type { Cible } from './saisie/cibles';
import { GROUPES, type NomGroupe } from './saisie/groupes';
import { modifier } from './saisie/modification';
import { questions } from './saisie/parcours';
import { estVide, type Saisie as SaisieMenage } from './saisie/saisie';
import { calculer, type ChoixRetraite, type Simulation } from './saisie/simulation';
import { fenetreDe, limitesRetraite, verifier, type IdErreur } from './saisie/verifier';
import { Scenarios } from './scenarios/Scenarios';
import { ChoixGroupe } from './synthese/ChoixGroupe';
import { signalements, type Unite } from './synthese/donnees';
import { Synthese } from './synthese/Synthese';
import { OuvrirSynthese } from './ui/ouvrirSynthese';
import { Entete } from './ui/Entete';
import { PiedDePage } from './ui/PiedDePage';
import { FocusSurTitre } from './ui/TitreEcran';
import { TabBar, type TabItem } from './ui/TabBar';

type Tab = 'synthese' | 'retraite' | 'saisie' | 'scenarios';

const tabs: readonly TabItem<Tab>[] = [
  { value: 'synthese', label: 'Synthèse', icon: 'synthese' },
  { value: 'retraite', label: 'Retraite', icon: 'retraite' },
  { value: 'saisie', label: 'Saisie', icon: 'saisie' },
  { value: 'scenarios', label: 'Scénarios', icon: 'scenarios' },
];

const SANS_SIMULATION: readonly Simulation[] = [];

function avecRetraite(s: SaisieMenage, avant: ChoixRetraite | undefined, { mode, ageDepart, duree }: ChoixRetraite): SaisieMenage {
  const menage = { ...s.menage };
  if (mode !== avant?.mode) menage.mode = mode;
  if (ageDepart !== avant?.ageDepart) menage.departALaRetraite = ageDepart;
  if (duree !== avant?.duree) menage.duree = duree;
  return { ...s, menage };
}

export function App() {
  const [anneeDepart] = useState(() => new Date().getFullYear());
  const [tab, setTab] = useState<Tab>('synthese');
  const [onglet, setOnglet] = useState<Onglet>('menage');
  const [cible, setCible] = useState<Cible | null>(null);
  const [unite, setUnite] = useState<Unite>('constants');
  const [groupe, setGroupe] = useState<NomGroupe>(GROUPES[0].nom);
  const [parAction, setParAction] = useState(false);
  const ouvrirSynthese = () => {
    setParcours(null);
    setTab('synthese');
    window.scrollTo({ top: 0 });
  };
  const terminer = () => {
    setParAction(true);
    ouvrirSynthese();
  };
  const ouvrirSaisie = (depart: Onglet | null) => {
    setParAction(true);
    setParcours(null);
    setCible(null);
    setOnglet(depart ?? erreurs[0]?.onglet ?? 'menage');
    setTab('saisie');
    window.scrollTo({ top: 0 });
  };
  const ouvrirParcours = (depart: Onglet | null) => {
    window.scrollTo({ top: 0 });
    setParAction(true);
    setParcours({ depart });
  };
  const { saisie, conserver, alerte, avis } = useConservation({ onOuvrir: ouvrirSynthese, onEffacer: () => ouvrirParcours(null) });
  const surSaisie = (s: SaisieMenage) => conserver(modifier(saisie, s, anneeDepart));
  const [parcours, setParcours] = useState<{ readonly depart: Onglet | null } | null>(() => (estVide(saisie) ? { depart: null } : null));
  const erreurs = useMemo(() => verifier(saisie, anneeDepart), [saisie, anneeDepart]);
  const affichee = !avis && !parcours && tab !== 'scenarios';
  const saisieDifferee = useDeferredValue(saisie);
  const saisieCalculee = tab === 'saisie' ? saisieDifferee : saisie;
  const calcul = useMemo(() => (affichee ? calculer(saisieCalculee, anneeDepart) : null), [affichee, saisieCalculee, anneeDepart]);
  const reussi = calcul && 'simulations' in calcul ? calcul : null;
  const simulations = reussi?.simulations ?? SANS_SIMULATION;
  const { saisie: retenue, projetsIncomplets } = reussi ?? { saisie, projetsIncomplets: [] };
  const simulation = simulations.find((s) => s.groupe === groupe) ?? simulations[0] ?? null;
  const signales = useMemo(() => signalements(simulations), [simulations]);
  const select = (next: Tab) => {
    setParAction(false);
    setCible(null);
    setTab(next);
    window.scrollTo({ top: 0 });
  };
  const allerA = (c: Cible) => {
    setParAction(false);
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
          <FocusSurTitre value={parAction}>
            <Parcours saisie={saisie} anneeDepart={anneeDepart} onSaisie={surSaisie} onTerminer={terminer} onQuitter={() => ouvrirSaisie(parcours.depart)} />
          </FocusSurTitre>
        </main>
      </div>
    );
  }
  const guidees = new Set<IdErreur>(questions(saisie, anneeDepart).map((c) => c.id));
  const vide = estVide(saisie);
  const aGuider = erreurs.some((e) => e.manquant && guidees.has(e.id));
  const remplir = () => (aGuider ? ouvrirParcours : ouvrirSaisie)(null);
  const choixGroupe = simulation && <ChoixGroupe simulations={simulations} groupe={simulation.groupe} onGroupe={setGroupe} />;
  const avisDeSaisie = (!simulation || projetsIncomplets.length > 0) && <Invitation vide={false} erreurs={erreurs} projetsIncomplets={projetsIncomplets} onRemplir={remplir} />;
  return (
    <div className={styles.shell}>
      <main className={styles.page}>
        <FocusSurTitre value={parAction}>
          <OuvrirSynthese value={() => select('synthese')}>
            {alerte !== null && <Alerte raison={alerte} />}
            {tab === 'retraite' && !simulation && (
              <>
                <Entete titre="Retraite" logo />
                <Invitation vide={vide} erreurs={erreurs} onRemplir={remplir} />
              </>
            )}
            {tab === 'synthese' && (
              <Synthese
                vide={vide}
                simulation={simulation}
                choixGroupe={choixGroupe}
                avis={avisDeSaisie}
                erreurs={erreurs}
                periode={fenetreDe(retenue, anneeDepart)}
                unite={unite}
                onUnite={setUnite}
                marcheAffiche={marcheAffiche(saisie)}
                onMarche={(marche) => surSaisie({ ...saisie, marche })}
                onRemplir={remplir}
                onCible={allerA}
              />
            )}
            {tab === 'retraite' && simulation && <Retraite simulation={simulation} choixGroupe={choixGroupe} avis={avisDeSaisie} limites={limitesRetraite(retenue, anneeDepart)} unite={unite} onUnite={setUnite} onChoix={(c) => surSaisie(avecRetraite(saisie, simulation.entree.retraite, c))} onCible={allerA} />}
            {tab === 'saisie' && <Saisie saisie={saisie} erreurs={erreurs} signalements={signales} anneeDepart={anneeDepart} ongletInitial={onglet} cibleInitiale={cible} onSaisie={surSaisie} onParcours={ouvrirParcours} />}
            {tab === 'scenarios' && <Scenarios />}
          </OuvrirSynthese>
        </FocusSurTitre>
      </main>
      <PiedDePage />
      <TabBar items={tabs} current={tab} onSelect={select} />
    </div>
  );
}
