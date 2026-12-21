import { euros, eurosParMois } from '../format';
import type { Unite } from '../synthese/donnees';
import { Faits } from '../ui/Faits';
import { capital, periode, type ScenarioRetraite } from './donnees';

export function DetailRetraite({ retraite, unite }: ScenarioRetraite & { unite: Unite }) {
  const { debut, fin } = periode(retraite);
  const r = retraite.resteAVivre;
  return (
    <>
      <Faits
        titre={`Par mois de ${debut} à ${fin} en euros constants`}
        faits={[
          ['Pension', eurosParMois(r.pension)],
          ['Revenu du patrimoine', eurosParMois(r.revenuPatrimoine)],
          ['Loyers nets', eurosParMois(r.loyersNets)],
          ['Coût du logement', eurosParMois(r.coutLogement)],
          ['Reste à vivre à la retraite', eurosParMois(r.total)],
        ]}
      />
      <Faits titre={`Capital restant en € ${unite}`} faits={[...new Set([debut, fin])].map((annee) => [`En ${annee}`, euros(capital(retraite, annee, unite))])} />
    </>
  );
}
