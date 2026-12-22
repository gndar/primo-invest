import { euros, eurosParMois } from '../format';
import type { Unite } from '../synthese/donnees';
import { Faits } from '../ui/Faits';
import { capital, composantes, MOYENNE_MENSUELLE, periode, type ScenarioRetraite } from './donnees';

export function DetailRetraite({ retraite, unite }: ScenarioRetraite & { unite: Unite }) {
  const { debut, fin } = periode(retraite);
  const { resteAVivre } = retraite;
  return (
    <>
      <Faits
        titre={MOYENNE_MENSUELLE}
        faits={[
          ...composantes([resteAVivre]).map(({ libelle, montant }) => [libelle, eurosParMois(montant(resteAVivre))] as const),
          ['Reste à vivre à la retraite', eurosParMois(resteAVivre.total)],
        ]}
      />
      <Faits titre={`Capital restant en € ${unite}`} faits={[...new Set([debut, fin])].map((annee) => [`En ${annee}`, euros(capital(retraite, annee, unite))])} />
    </>
  );
}
