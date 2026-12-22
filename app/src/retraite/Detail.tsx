import { euros, eurosParMois } from '../format';
import type { Unite } from '../synthese/donnees';
import { Faits } from '../ui/Faits';
import { capital, MOYENNE_MENSUELLE, periode, puiseDansLEpargne, type ScenarioRetraite } from './donnees';
import { COUT_DU_LOGEMENT, PRIS_SUR_L_EPARGNE } from './parts';

export function DetailRetraite({ retraite, unite }: ScenarioRetraite & { unite: Unite }) {
  const { debut, fin } = periode(retraite);
  const { resteAVivre } = retraite;
  return (
    <>
      <Faits
        titre={MOYENNE_MENSUELLE}
        faits={[
          ['Pension', eurosParMois(resteAVivre.pension)],
          ['Revenu du patrimoine', eurosParMois(resteAVivre.revenuPatrimoine)],
          ['Loyers nets', eurosParMois(resteAVivre.loyersNets)],
          ...(puiseDansLEpargne(resteAVivre) ? [[PRIS_SUR_L_EPARGNE.libelle, eurosParMois(resteAVivre.prelevementDeficitRetraite)] as const] : []),
          [COUT_DU_LOGEMENT.libelle, eurosParMois(-resteAVivre.coutLogement)],
          ['Reste à vivre à la retraite', eurosParMois(resteAVivre.total)],
        ]}
      />
      <Faits titre={`Capital restant en € ${unite}`} faits={[...new Set([debut, fin])].map((annee) => [`En ${annee}`, euros(capital(retraite, annee, unite))])} />
    </>
  );
}
