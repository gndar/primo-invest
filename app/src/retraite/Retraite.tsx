import { useState } from 'react';
import { Courbes } from '../charts/differes';
import { euros, eurosCompacts, eurosParMois } from '../format';
import { MODES } from '../saisie/champs';
import type { ChoixRetraite, Simulation } from '../saisie/simulation';
import type { LimitesRetraite } from '../saisie/verifier';
import { anneeRetraite, infaisables, nonProposes, raison } from '../synthese/donnees';
import { CarteCle, LigneListe } from '../ui/Carte';
import { Classement, Parts, Pastille } from '../ui/Classement';
import { Entete } from '../ui/Entete';
import grille from '../ui/Grille.module.css';
import { Sheet } from '../ui/Sheet';
import { useSelection } from '../ui/useSelection';
import { DetailRetraite } from './Detail';
import { capital, legende, periode, scenariosRetraite, sources } from './donnees';
import { FeuilleMode } from './Mode';
import { COUT_DU_LOGEMENT, PARTS_RETRAITE } from './parts';

const COULEURS = PARTS_RETRAITE.map((p) => p.couleur);
const LEGENDE = [...PARTS_RETRAITE, COUT_DU_LOGEMENT];

export function Retraite({ simulation, limites, onChoix }: { simulation: Simulation; limites: LimitesRetraite; onChoix: (c: ChoixRetraite) => void }) {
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
  const { choisies, basculer, couleurs } = useSelection(lignes.map((l) => l.id));
  if (!choix || depart === null) return <Entete titre="Retraite" />;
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
      <Entete titre="Retraite" />
      {meilleur && <CarteCle titre="Meilleur reste à vivre à la retraite" nom={meilleur.nom} valeur={meilleur.total} texte={eurosParMois(meilleur.total)} />}
      <LigneListe libelle="Mode" valeur={MODES[choix.mode]} onOuvrir={() => setMode(true)} />

      <section className={grille.grille} aria-label="Classement par reste à vivre">
        <p className={grille.legende}>
          Reste à vivre à la retraite en moyenne de {f.debut} à {f.fin}
        </p>
        <Parts parts={LEGENDE} valeurs={enSurvol ? legende(enSurvol.source.retraite.resteAVivre).map(euros) : null} />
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

      <section className={grille.grille} aria-label="Capital restant pendant la retraite">
        <p className={grille.legende} aria-live="polite">
          Capital restant en {annee} en euros constants
        </p>
        <ul className={grille.liste} aria-label="Courbes affichées" data-liste="">
          {affichees.map((c) => (
            <li key={c.id} className={grille.elementLegende}>
              <Pastille couleur={c.couleur} trait />
              <span className={grille.nomLegende} data-nom="">
                {c.id}
              </span>
              <span className={grille.valeur} data-valeur={capital(c.retraite, annee)}>
                {eurosCompacts(capital(c.retraite, annee))}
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
            series={affichees.map((c) => ({ id: c.id, couleur: c.couleur, valeurs: c.retraite.trajectoire.map((p) => p.capital.constants) }))}
          />
        </div>
      </section>

      <Sheet open={!!ouvert} title={ouvert?.scenario.nom ?? ''} onRequestClose={() => setDetail(null)}>
        {ouvert && <DetailRetraite {...ouvert} />}
      </Sheet>
      <FeuilleMode open={mode} choix={choix} limites={limites} depart={depart} onChoix={onChoix} onFermer={() => setMode(false)} />
    </>
  );
}
