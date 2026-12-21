import { eurosParMois } from '../format';
import { Faits } from '../ui/Faits';
import { periode, type ScenarioRetraite } from './donnees';

export function DetailRetraite({ retraite }: ScenarioRetraite) {
  const { debut, fin } = periode(retraite);
  const r = retraite.resteAVivre;
  return (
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
  );
}
