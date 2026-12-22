import { useId, useState } from 'react';
import { Courbes } from '../charts/differes';
import { Invitation } from '../formulaire/Invitation';
import { useVideDepuisLOuverture } from '../formulaire/useVideDepuisLOuverture';
import { eurosCompacts } from '../format';
import type { NomGroupe } from '../saisie/groupes';
import type { Simulation } from '../saisie/simulation';
import type { MarcheAffiche } from '../saisie/champsMarche';
import { marcheEnUnMot } from '../saisie/libellesMarche';
import type { MarcheSaisi } from '../saisie/marche';
import type { Projet } from '../saisie/saisie';
import type { Cible } from '../saisie/cibles';
import type { Erreur, Fenetre } from '../saisie/verifier';
import { CarteCle, LigneListe } from '../ui/Carte';
import { Entete } from '../ui/Entete';
import { Classement, Parts, Pastille } from '../ui/Classement';
import grille from '../ui/Grille.module.css';
import { Section } from '../ui/Section';
import { Sheet } from '../ui/Sheet';
import { useSelection } from '../ui/useSelection';
import { ChoixGroupe } from './ChoixGroupe';
import { ChoixUnite } from './ChoixUnite';
import { Detail } from './Detail';
import { Ecartes } from './Ecartes';
import { faisables, fenetre, horizonParDefaut, patrimoine, type Unite } from './donnees';
import { evenementsCommuns, evenementsDuScenario, textesParAnnee } from './evenements';
import { EvenementsLus } from './EvenementsLus';
import { PARTS } from './parts';
import { FeuilleHypotheses } from './Hypotheses';
import styles from './Synthese.module.css';

const COULEURS_PARTS = PARTS.map((p) => p.couleur);

export function Synthese({
  vide,
  simulation,
  simulations,
  onGroupe,
  erreurs,
  projetsIncomplets,
  periode,
  unite,
  onUnite,
  marcheAffiche,
  onMarche,
  onRemplir,
  onCible,
}: {
  vide: boolean;
  simulation: Simulation | null;
  simulations: readonly Simulation[];
  onGroupe: (g: NomGroupe) => void;
  erreurs: readonly Erreur[];
  projetsIncomplets: readonly Projet[];
  periode: Fenetre | null;
  unite: Unite;
  onUnite: (u: Unite) => void;
  marcheAffiche: MarcheAffiche;
  onMarche: (m: MarcheSaisi) => void;
  onRemplir: () => void;
  onCible: (c: Cible) => void;
}) {
  const accueil = useVideDepuisLOuverture(vide);
  const f = simulation && fenetre(simulation);
  const [choisi, setHorizon] = useState<number | null>(null);
  const horizon = simulation && f ? Math.min(choisi ?? horizonParDefaut(simulation), f.fin) : 0;
  const [lue, setLue] = useState<number | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [hypotheses, setHypotheses] = useState(false);
  const idHorizon = useId();
  const scenarios = simulation ? faisables(simulation) : [];
  const lignes = scenarios
    .map((s) => {
      const p = patrimoine(s, horizon, unite);
      return { id: s.nom, nom: s.nom, total: p.netLiquidable, parts: [p.liquide, p.immobilier] as const, scenario: s };
    })
    .sort((a, b) => b.total - a.total);
  const { choisies, basculer, couleurs } = useSelection(simulation?.groupe ?? '', lignes.map((l) => l.id));
  const meilleur = lignes[0];
  const enSurvol = lignes.find((l) => l.id === survol);
  const annee = lue ?? horizon;
  const affichees = choisies.flatMap((c) => {
    const s = scenarios.find((x) => x.nom === c.id);
    return s && simulation ? [{ ...c, scenario: s, evenements: evenementsDuScenario(simulation, s) }] : [];
  });
  const communs = simulation ? evenementsCommuns(simulation, marcheAffiche.marche.evenementsMarche) : [];
  const places = affichees.flatMap((c) => textesParAnnee(c.evenements));
  const ouvert = scenarios.find((s) => s.nom === detail);
  if (accueil) {
    return (
      <>
        <Entete titre="Synthèse" logo />
        <Invitation vide erreurs={erreurs} onRemplir={onRemplir} />
      </>
    );
  }
  return (
    <>
      <Entete titre="Synthèse" logo>
        {simulation && <ChoixUnite unite={unite} onUnite={onUnite} />}
      </Entete>
      {simulation && <ChoixGroupe simulations={simulations} groupe={simulation.groupe} onGroupe={onGroupe} />}
      {meilleur && <CarteCle titre={`Meilleur scénario pour ${horizon}`} nom={meilleur.nom} valeur={meilleur.total} texte={eurosCompacts(meilleur.total)} />}
      <LigneListe libelle="Hypothèses de marché" valeur={marcheEnUnMot(marcheAffiche)} onOuvrir={() => setHypotheses(true)} />

      {(!simulation || projetsIncomplets.length > 0) && <Invitation vide={false} erreurs={erreurs} projetsIncomplets={projetsIncomplets} onRemplir={onRemplir} />}
      {simulation && f && (
        <>
          <div className={styles.horizon}>
            <label className={styles.ligneHorizon} htmlFor={idHorizon}>
              <span>Horizon</span>
              <span className={styles.valeurHorizon}>{horizon}</span>
            </label>
            <input id={idHorizon} className={styles.curseur} type="range" min={f.debut} max={f.fin} value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} />
          </div>

          <Section titre={`Classement en ${horizon}`} className={grille.grille}>
            <Parts parts={PARTS} valeurs={enSurvol ? [eurosCompacts(enSurvol.parts[0]), eurosCompacts(enSurvol.parts[1])] : null} />
            <Classement
              label="Scénarios"
              lignes={lignes}
              couleurs={COULEURS_PARTS}
              selection={couleurs}
              format={eurosCompacts}
              survol={survol}
              onSurvol={setSurvol}
              onBasculer={basculer}
              onDetail={setDetail}
            />
          </Section>

          <Ecartes simulation={simulation} onCible={onCible} />

          <Section titre={`Patrimoine net liquidable en ${annee}`} annonce className={grille.grille}>
            <ul className={grille.liste} aria-label="Courbes affichées" aria-live="polite" data-liste="">
              {affichees.map((c) => (
                <li key={c.id} className={grille.elementLegende} aria-atomic="true">
                  <Pastille couleur={c.couleur} trait />
                  <span className={grille.nomLegende} data-nom="">
                    {c.id}
                  </span>
                  <span className={grille.valeur} data-valeur={patrimoine(c.scenario, annee, unite).netLiquidable}>
                    {eurosCompacts(patrimoine(c.scenario, annee, unite).netLiquidable)}
                  </span>
                  <EvenementsLus evenements={c.evenements} lue={lue} places={places} />
                </li>
              ))}
            </ul>
            <div className={grille.liste} role="status" data-communs="">
              <EvenementsLus evenements={communs} lue={lue} places={textesParAnnee(communs)} />
            </div>
            <div className={grille.pleine}>
              <Courbes
                label="Patrimoine net liquidable dans le temps"
                fenetre={f}
                repere={horizon}
                lue={lue}
                onLire={setLue}
                anneesCommunes={communs.map((e) => e.annee)}
                series={affichees.map((c) => ({ id: c.id, couleur: c.couleur, valeurs: c.scenario.trajectoire.map((p) => p[unite].netLiquidable), annees: c.evenements.map((e) => e.annee) }))}
              />
            </div>
          </Section>
        </>
      )}

      <Sheet open={!!ouvert} title={ouvert?.nom ?? ''} onRequestClose={() => setDetail(null)}>
        {simulation && ouvert && <Detail simulation={simulation} scenario={ouvert} horizon={horizon} unite={unite} />}
      </Sheet>
      <FeuilleHypotheses open={hypotheses} affiche={marcheAffiche} fenetre={periode} erreurs={erreurs} onMarche={onMarche} onFermer={() => setHypotheses(false)} />
    </>
  );
}
