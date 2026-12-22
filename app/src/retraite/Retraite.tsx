import { useState, type ReactNode } from 'react';
import { Courbes } from '../charts/differes';
import { eurosCompacts, eurosParMois } from '../format';
import { MODES } from '../saisie/champs';
import type { Cible } from '../saisie/cibles';
import type { NomGroupe } from '../saisie/groupes';
import type { ChoixRetraite, Simulation } from '../saisie/simulation';
import type { LimitesRetraite } from '../saisie/verifier';
import { ChoixGroupe } from '../synthese/ChoixGroupe';
import { ChoixUnite } from '../synthese/ChoixUnite';
import { anneeRetraite, type Unite } from '../synthese/donnees';
import { Ecartes } from '../synthese/Ecartes';
import { CarteCle, LigneListe } from '../ui/Carte';
import { Classement, Parts, Pastille } from '../ui/Classement';
import { Entete } from '../ui/Entete';
import grille from '../ui/Grille.module.css';
import { Section } from '../ui/Section';
import { Sheet } from '../ui/Sheet';
import { useSelection } from '../ui/useSelection';
import { DetailRetraite } from './Detail';
import { capital, legende, MOYENNE_MENSUELLE, periode, scenariosRetraite, sources } from './donnees';
import { FeuilleMode } from './Mode';
import { COUT_DU_LOGEMENT, PARTS_RETRAITE } from './parts';
import styles from './Retraite.module.css';

const COULEURS = PARTS_RETRAITE.map((p) => p.couleur);
const LEGENDE = [...PARTS_RETRAITE, COUT_DU_LOGEMENT];

export function Retraite({
  simulation,
  avis,
  simulations,
  onGroupe,
  limites,
  unite,
  onUnite,
  onChoix,
  onCible,
}: {
  simulation: Simulation;
  avis: ReactNode;
  simulations: readonly Simulation[];
  onGroupe: (g: NomGroupe) => void;
  limites: LimitesRetraite;
  unite: Unite;
  onUnite: (u: Unite) => void;
  onChoix: (c: ChoixRetraite) => void;
  onCible: (c: Cible) => void;
}) {
  const [lue, setLue] = useState<number | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [mode, setMode] = useState(false);
  const choix = simulation.entree.retraite;
  const depart = anneeRetraite(simulation);
  const scenarios = scenariosRetraite(simulation);
  const lignes = scenarios
    .map((s) => ({ id: s.scenario.nom, nom: s.scenario.nom, total: s.retraite.resteAVivre.total, parts: sources(s.retraite.resteAVivre), deduction: s.retraite.resteAVivre.coutLogement, source: s }))
    .sort((a, b) => b.total - a.total);
  const { choisies, basculer, couleurs } = useSelection(simulation.groupe, lignes.map((l) => l.id));
  if (!choix || depart === null) return <Entete titre="Retraite" logo />;
  const meilleur = lignes[0];
  const f = meilleur ? periode(meilleur.source.retraite) : { debut: depart, fin: depart };
  const annee = lue ?? f.debut;
  const enSurvol = lignes.find((l) => l.id === survol);
  const affichees = choisies.flatMap((c) => {
    const s = scenarios.find((x) => x.scenario.nom === c.id);
    return s ? [{ ...c, retraite: s.retraite }] : [];
  });
  const ouvert = scenarios.find((s) => s.scenario.nom === detail);
  return (
    <>
      <Entete titre="Retraite" logo />
      <ChoixGroupe simulations={simulations} groupe={simulation.groupe} onGroupe={onGroupe} />
      {meilleur && <CarteCle titre="Meilleur reste à vivre à la retraite" nom={meilleur.nom} valeur={meilleur.total} texte={eurosParMois(meilleur.total)} />}
      <LigneListe libelle="Mode" valeur={MODES[choix.mode]} onOuvrir={() => setMode(true)} />
      {avis}

      <Section titre="Reste à vivre à la retraite" precision={MOYENNE_MENSUELLE} className={grille.grille}>
        <Parts className={styles.legende} parts={LEGENDE} valeurs={enSurvol ? legende(enSurvol.source.retraite.resteAVivre).map(eurosParMois) : null} />
        <Classement
          label="Scénarios"
          lignes={lignes}
          couleurs={COULEURS}
          couleurDeduction={COUT_DU_LOGEMENT.couleur}
          selection={couleurs}
          format={eurosParMois}
          survol={survol}
          onSurvol={setSurvol}
          onBasculer={basculer}
          onDetail={setDetail}
        />
      </Section>

      <Ecartes simulation={simulation} onCible={onCible} />

      <Section titre={`Capital restant en ${annee}`} annonce actions={<ChoixUnite unite={unite} onUnite={onUnite} />} className={grille.grille}>
        <ul className={grille.liste} aria-label="Courbes affichées" aria-live="polite" data-liste="">
          {affichees.map((c) => (
            <li key={c.id} className={grille.elementLegende} aria-atomic="true">
              <Pastille couleur={c.couleur} trait />
              <span className={grille.nomLegende} data-nom="">
                {c.id}
              </span>
              <span className={grille.valeur} data-valeur={capital(c.retraite, annee, unite)}>
                {eurosCompacts(capital(c.retraite, annee, unite))}
              </span>
            </li>
          ))}
        </ul>
        <div className={grille.pleine}>
          <Courbes
            label="Capital restant pendant la retraite"
            fenetre={f}
            repere={f.debut}
            lue={lue}
            onLire={setLue}
            series={affichees.map((c) => ({ id: c.id, couleur: c.couleur, valeurs: c.retraite.trajectoire.map((p) => p.capital[unite]) }))}
          />
        </div>
      </Section>

      <Sheet open={!!ouvert} title={ouvert?.scenario.nom ?? ''} onRequestClose={() => setDetail(null)}>
        {ouvert && <DetailRetraite {...ouvert} unite={unite} />}
      </Sheet>
      <FeuilleMode open={mode} choix={choix} limites={limites} anneeRetraite={depart} onChoix={onChoix} onFermer={() => setMode(false)} />
    </>
  );
}
