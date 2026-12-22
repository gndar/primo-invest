import { euros, eurosParMois } from '../format';
import type { Unite } from '../synthese/donnees';
import { Faits } from '../ui/Faits';
import { capital, legende, MOYENNE_MENSUELLE, periode, type ScenarioRetraite } from './donnees';

export function DetailRetraite({ retraite, unite }: ScenarioRetraite & { unite: Unite }) {
  const { debut, fin } = periode(retraite);
  const [pension, revenuPatrimoine, loyersNets, coutLogement] = legende(retraite.resteAVivre);
  return (
    <>
      <Faits
        titre={MOYENNE_MENSUELLE}
        faits={[
          ['Pension', eurosParMois(pension)],
          ['Revenu du patrimoine', eurosParMois(revenuPatrimoine)],
          ['Loyers nets', eurosParMois(loyersNets)],
          ['Coût du logement', eurosParMois(coutLogement)],
          ['Reste à vivre à la retraite', eurosParMois(retraite.resteAVivre.total)],
        ]}
      />
      <Faits titre={`Capital restant en € ${unite}`} faits={[...new Set([debut, fin])].map((annee) => [`En ${annee}`, euros(capital(retraite, annee, unite))])} />
    </>
  );
}
