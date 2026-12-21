import { useId, useState } from 'react';
import { Courbes } from '../charts/differes';
import { Invitation } from '../formulaire/Invitation';
import { profilAffiche } from '../formulaire/ChampsMarche';
import { eurosCompacts } from '../format';
import type { Simulation } from '../saisie/simulation';
import type { ChampMarche } from '../saisie/champsMarche';
import type { MarcheSaisi } from '../saisie/marche';
import type { Erreur, Fenetre } from '../saisie/verifier';
import { CarteCle, LigneListe } from '../ui/Carte';
import { Entete } from '../ui/Entete';
import { Classement, Parts, Pastille } from '../ui/Classement';
import grille from '../ui/Grille.module.css';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { useSelection } from '../ui/useSelection';
import { Detail } from './Detail';
import { faisables, fenetre, horizonParDefaut, infaisables, nonProposes, patrimoine, raison, type Unite } from './donnees';
import { PARTS } from './parts';
import { FeuilleHypotheses } from './Hypotheses';
import styles from './Synthese.module.css';

const UNITES = [
  { value: 'constants', label: '€ constants' },
  { value: 'courants', label: '€ courants' },
] as const;

const COULEURS_PARTS = PARTS.map((p) => p.couleur);

export function Synthese({
  simulation,
  erreurs,
  periode,
  unite,
  onUnite,
  marche,
  champsMarche,
  onMarche,
  onRemplir,
}: {
  simulation: Simulation | null;
  erreurs: readonly Erreur[];
  periode: Fenetre | null;
  unite: Unite;
  onUnite: (u: Unite) => void;
  marche: MarcheSaisi;
  champsMarche: readonly ChampMarche[];
  onMarche: (m: MarcheSaisi) => void;
  onRemplir: () => void;
}) {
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
  const { choisies, basculer, couleurs } = useSelection(lignes.map((l) => l.id));
  const meilleur = lignes[0];
  const enSurvol = lignes.find((l) => l.id === survol);
  const annee = lue ?? horizon;
  const affichees = choisies.flatMap((c) => {
    const s = scenarios.find((x) => x.nom === c.id);
    return s ? [{ ...c, scenario: s }] : [];
  });
  const ouvert = scenarios.find((s) => s.nom === detail);
  return (
    <>
      <Entete titre="Synthèse">
        {simulation && <Segmented legend="Unité" options={UNITES} value={unite} onChange={onUnite} />}
      </Entete>
      {meilleur && <CarteCle titre={`Meilleur scénario en ${horizon}`} nom={meilleur.nom} valeur={meilleur.total} texte={eurosCompacts(meilleur.total)} />}
      <LigneListe libelle="Hypothèses de marché" valeur={profilAffiche(marche, champsMarche)} onOuvrir={() => setHypotheses(true)} />

      {!simulation && <Invitation vide={false} erreurs={erreurs} onRemplir={onRemplir} />}
      {simulation && f && (
        <>
          <section className={styles.horizon}>
            <label className={styles.ligneHorizon} htmlFor={idHorizon}>
              <span className={styles.libelle}>Horizon</span>
              <span className={styles.valeurHorizon}>{horizon}</span>
            </label>
            <input id={idHorizon} className={styles.curseur} type="range" min={f.debut} max={f.fin} value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} />
          </section>

          <section className={grille.grille} aria-label={`Classement en ${horizon}`}>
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
            {infaisables(simulation).map((s) => (
              <p key={s.nom} className={grille.legende}>
                {s.nom}&#8239;: impossible, {raison(s)}
              </p>
            ))}
            {nonProposes(simulation).map((s) => (
              <p key={s.nom} className={grille.legende}>
                {s.nom}&#8239;: non proposé, {s.raison}
              </p>
            ))}
          </section>

          <section className={grille.grille} aria-label="Patrimoine net liquidable dans le temps">
            <p className={grille.legende} aria-live="polite">
              Patrimoine net liquidable en {annee}
            </p>
            <ul className={grille.liste} aria-label="Courbes affichées" data-liste="">
              {affichees.map((c) => (
                <li key={c.id} className={grille.elementLegende}>
                  <Pastille couleur={c.couleur} trait />
                  <span className={grille.nomLegende} data-nom="">
                    {c.id}
                  </span>
                  <span className={grille.valeur} data-valeur={patrimoine(c.scenario, annee, unite).netLiquidable}>
                    {eurosCompacts(patrimoine(c.scenario, annee, unite).netLiquidable)}
                  </span>
                </li>
              ))}
            </ul>
            <div className={grille.pleine}>
              <Courbes
                label="Patrimoine net liquidable dans le temps"
                fenetre={f}
                repere={horizon}
                lue={lue}
                onLire={setLue}
                series={affichees.map((c) => ({ id: c.id, couleur: c.couleur, valeurs: c.scenario.trajectoire.map((p) => p[unite].netLiquidable) }))}
              />
            </div>
          </section>
        </>
      )}

      <Sheet open={!!ouvert} title={ouvert?.nom ?? ''} onRequestClose={() => setDetail(null)}>
        {simulation && ouvert && <Detail simulation={simulation} scenario={ouvert} horizon={horizon} unite={unite} />}
      </Sheet>
      <FeuilleHypotheses open={hypotheses} marche={marche} champs={champsMarche} fenetre={periode} erreurs={erreurs} onMarche={onMarche} onFermer={() => setHypotheses(false)} />
    </>
  );
}
