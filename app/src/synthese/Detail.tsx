import { Fragment, useState } from 'react';
import { Empile } from '../charts/differes';
import { euros, eurosCompacts, eurosParAn, eurosParMois, pourcentage, taux } from '../format';
import { REGIMES_MEUBLES, type Enveloppe, type FaitsEpargnePrecaution, type OrigineApport } from '../moteur/simuler';
import { puiseDansLEpargne } from '../retraite/donnees';
import { PRIS_SUR_L_EPARGNE } from '../retraite/parts';
import { ENVELOPPES, REGIMES } from '../saisie/champs';
import { regimesAppliques } from '../saisie/regimes';
import type { Simulation } from '../saisie/simulation';
import { Pastille } from '../ui/Classement';
import { Faits, type Fait } from '../ui/Faits';
import grille from '../ui/Grille.module.css';
import { Section } from '../ui/Section';
import { Avertissement } from './Avertissement';
import { anneeRetraite, estALaRetraite, fenetre, patrimoine, point, type Faisable, type Unite } from './donnees';
import { dater } from './evenements';
import styles from './Synthese.module.css';
import { PARTS } from './parts';

const FISCALITE: Record<Enveloppe, string> = {
  pea: 'Exonéré d’impôt après 5 ans',
  'assurance-vie': 'Allégée après 8 ans',
  'compte-titres': 'Flat tax',
};

const PRODUIT_NET = 'Produit net de la revente';

const faitsOrigineApport = ({ placementsVendus, produitRevente, replace }: OrigineApport): readonly Fait[] => [
  ['Placements vendus après impôt', euros(placementsVendus)],
  ...(produitRevente === 0 ? [] : [[PRODUIT_NET, euros(produitRevente)] as Fait]),
  ...(replace > 0 ? [['Épargne replacée', euros(replace)] as Fait] : []),
];

const faitsEpargnePrecaution = ({ montantPreleve, moisReconstitution }: FaitsEpargnePrecaution): readonly Fait[] =>
  montantPreleve === 0
    ? []
    : [
        ['Épargne de précaution prélevée', euros(montantPreleve)],
        ['Reconstitution', moisReconstitution === null ? 'Inachevée à la retraite' : `En ${moisReconstitution}\u00a0mois`],
      ];

export function Detail({ simulation, scenario, horizon, unite }: { simulation: Simulation; scenario: Faisable; horizon: number; unite: Unite }) {
  const [lue, setLue] = useState<number | null>(null);
  const annee = lue ?? horizon;
  const f = fenetre(simulation);
  const lu = patrimoine(scenario, annee, unite);
  const p = patrimoine(scenario, horizon, unite);
  const impotsPayes = point(scenario, horizon).impotsPayes[unite];
  const { entree } = simulation;
  const def = scenario.trajectoire.map((x) => x[unite]);
  const retraite = anneeRetraite(simulation);
  const chronologie: (readonly [string, number])[] = [
    ...dater(scenario.faits.chronologie).map((e) => [e.texte, e.annee] as const),
    ...(scenario.faits.anneePlafondPea === null ? [] : [['Plafond du PEA atteint', scenario.faits.anneePlafondPea] as const]),
    ...(retraite === null ? [] : [['Retraite', retraite] as const]),
  ].sort((a, b) => a[1] - b[1]);
  const achats = scenario.faits.biens.flatMap(({ bien: nom, achat: faitsAchat, origineApport, epargnePrecaution, location, grosTravaux, revente }) => {
    const achat = scenario.faits.chronologie.find((e) => e.type === 'acheter' && e.bien === nom);
    const bien = entree.biens?.find((b) => b.nom === nom);
    const mise = scenario.faits.chronologie.find((e) => e.type === 'mettre-en-location' && e.bien === nom);
    const cfe = mise && scenario.trajectoire.find((x) => x.annee === mise.annee + 1)?.location?.meublee?.cfe;
    const nuSeulement = mise?.type === 'mettre-en-location' && !mise.regime && !mise.meublee;
    return achat?.type === 'acheter' && bien ? [{ achat, bien, faitsAchat, origineApport, epargnePrecaution, location, grosTravaux, revente, cfe, nuSeulement, regimes: regimesAppliques(scenario, nom) }] : [];
  });
  const sc = entree.scenarios.find((s) => s.nom === scenario.nom);
  const { versementMensuelMoyen, rendementAnnuelMoyen } = scenario.faits.placements;
  const resteAVivre = scenario.retraite?.resteAVivre;
  return (
    <>
      <Section titre={`Patrimoine net liquidable en ${annee}`} niveau={3} annonce className={`${grille.grille} ${grille.sansChevron}`}>
        <p className={styles.totalDetail} aria-live="polite" data-total="">
          {eurosCompacts(lu.netLiquidable)}
        </p>
        <ul className={grille.liste} aria-live="polite">
          {PARTS.map((part, i) => (
            <li key={part.libelle} className={grille.elementLegende} aria-atomic="true">
              <Pastille couleur={part.couleur} />
              <span className={grille.nomLegende}>{part.libelle}</span>
              <span className={grille.valeur}>{eurosCompacts(i === 0 ? lu.liquide : lu.immobilier)}</span>
            </li>
          ))}
        </ul>
        <Avertissement visible={estALaRetraite(simulation, annee) || estALaRetraite(simulation, horizon)} />
        <div className={grille.pleine}>
          <Empile
            label="Patrimoine liquide et immobilier dans le temps"
            liquide={def.map((x) => x.liquide)}
            immobilier={def.map((x) => x.immobilier)}
            couleurs={{ liquide: PARTS[0].couleur, immobilier: PARTS[1].couleur }}
            fenetre={f}
            repere={annee}
            onLire={setLue}
          />
        </div>
      </Section>
      <Faits
        titre={`Résultats en ${horizon}`}
        faits={[
          ['Patrimoine liquide', euros(p.liquide)],
          ['Immobilier après revente', euros(p.immobilier)],
          ['Patrimoine net liquidable', euros(p.netLiquidable)],
          ['Impôts payés cumulés', euros(impotsPayes)],
          ...(resteAVivre === undefined ? [] : [['Reste à vivre à la retraite', eurosParMois(resteAVivre.total)] as Fait]),
          ...(resteAVivre && puiseDansLEpargne(resteAVivre) ? [[PRIS_SUR_L_EPARGNE.libelle, eurosParMois(resteAVivre.prelevementDeficitRetraite)] as Fait] : []),
        ]}
      />
      <Faits titre="Chronologie" faits={chronologie.map(([libelle, a]) => [libelle, String(a)] as Fait)} />
      {achats.map(({ achat, bien, faitsAchat, origineApport, epargnePrecaution, location, grosTravaux, revente, cfe, nuSeulement, regimes }) => (
        <Fragment key={bien.nom}>
          <Faits
            titre={`Achat en ${achat.annee}\u202f: ${bien.nom}`}
            faits={[
              ['Prix', euros(faitsAchat.prix)],
              ['Frais de notaire', euros(faitsAchat.fraisNotaire)],
              ['Frais de garantie', euros(faitsAchat.fraisGarantie)],
              ...(origineApport ? faitsOrigineApport(origineApport) : []),
              ...(epargnePrecaution ? faitsEpargnePrecaution(epargnePrecaution) : []),
              ['Apport', euros(faitsAchat.apport)],
              ['Emprunt', euros(faitsAchat.emprunt)],
              ['Taux', taux(achat.tauxAnnuel)],
              ['Durée', `${achat.dureeMois / 12}\u00a0ans`],
              ['Mensualité avec assurance', eurosParMois(faitsAchat.mensualite + faitsAchat.assuranceMensuelle)],
              ['Taux d’endettement', pourcentage(faitsAchat.tauxEndettement)],
              ...(location
                ? [['Loyer perçu en 1re année', eurosParAn(location.loyersAnnuels)] as Fait, ...regimes.map(({ annee: a, regime }, i): Fait => [i === 0 ? 'Régime fiscal' : `Régime fiscal dès ${a}`, REGIMES[regime]]), ...(nuSeulement ? [['Régimes comparés', 'Nu seulement'] as Fait] : []), ['Charges en 1re année', eurosParAn(location.chargesAnnuelles)] as Fait]
                : []),
              ['Taxe foncière', eurosParAn(bien.taxeFonciere)],
              ...(location && cfe !== undefined && REGIMES_MEUBLES.includes(location.regime) ? [['Cotisation foncière en 2e année', eurosParAn(cfe)] as Fait] : []),
              ['Copropriété', eurosParAn(bien.copropriete)],
              ['Entretien', eurosParAn(bien.entretien)],
              ['Assurance habitation', eurosParAn(bien.assuranceHabitation)],
              ['Gros travaux en 1re année', eurosParAn(grosTravaux)],
            ]}
          />
          {revente && (
            <Faits
              titre={`Revente en ${revente.annee}\u202f: ${bien.nom}`}
              faits={[
                ['Prix de revente', euros(revente.prix)],
                ['Frais de revente', euros(revente.frais)],
                ['Prêt remboursé', euros(revente.capitalRembourse)],
                ['Indemnités de remboursement anticipé', euros(revente.indemnites)],
                [PRODUIT_NET, euros(revente.produitNet)],
              ]}
            />
          )}
        </Fragment>
      ))}
      <Faits
        titre="Placements"
        faits={[
          ['Épargne de départ', euros(entree.menage.epargne)],
          ['Épargne de précaution', euros(entree.menage.epargnePrecaution)],
          ['Versement mensuel moyen', eurosParMois(versementMensuelMoyen)],
          ...(sc ? [['Enveloppe', ENVELOPPES[sc.enveloppe]] as Fait, ['Fiscalité', FISCALITE[sc.enveloppe]] as Fait] : []),
          ['Rendement annuel moyen', `${pourcentage(rendementAnnuelMoyen)}/an`],
        ]}
      />
    </>
  );
}
