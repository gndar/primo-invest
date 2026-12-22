import { BAREMES, serieHypotheses, simuler, type Bien, type Entree, type Enveloppe, type EvenementMarche, type HypothesesMarcheAnnee, type Logement, type RegimeFiscal, type Resultat, type ResultatScenario, type Retraite } from '../moteur/simuler';
import { champsDe, valeurEffective, type IdChamp } from './champs';
import { valeursMarche, type IdMarche } from './champsMarche';
import { aDeux, estPrevu, peutEtreMeuble, precautionUtilisable, REGIME_AUTOMATIQUE } from './effet';
import { GROUPES, type NomGroupe } from './groupes';
import { proposer, type Demenagement, type Financement, type Groupe, type LocatifSaisi, type Location, type NonPropose, type SaisieModeles } from './modeles';
import { DUREE_MOBILIER, REFERENCES } from './references';
import { regimesAppliques } from './regimes';
import { biensLocatifs, estHabite, PROJETS, type Habite, type Projet, type Saisie, type Valeur } from './saisie';
import { NOMS_PROJETS } from './projets';
import { NOM_RESIDENCE, ecarterProjetsIncomplets, fenetreDe, verifier, type Erreur, type SaisieCalculee } from './verifier';

type Loue = `locatifs.${number}`;

export type ChoixRetraite = Pick<Retraite, 'mode' | 'ageDepart' | 'duree'>;

export type Simulation = { readonly groupe: NomGroupe; readonly entree: Entree; readonly resultat: Resultat; readonly nonProposes: readonly NonPropose[] };

export type Calcul = (SaisieCalculee & { readonly simulations: readonly Simulation[] }) | { readonly erreurs: readonly Erreur[] };

export function calculer(s: Saisie, anneeDepart: number): Calcul {
  const calculee = ecarterProjetsIncomplets(s, anneeDepart);
  const erreurs = verifier(calculee.saisie, anneeDepart);
  return erreurs.length > 0 ? { erreurs } : { ...calculee, simulations: simulerGroupes(calculee.saisie, anneeDepart) };
}

function plafondDepasse(r: ResultatScenario, { bien, location: { regime } }: LocatifSaisi): boolean {
  const premier = r.faisable ? regimesAppliques(r, bien)[0] : undefined;
  return regime !== undefined && premier !== undefined && premier.regime !== regime;
}

function simulerGroupes(s: Saisie, anneeDepart: number): readonly Simulation[] {
  const valeurs = new Map<IdChamp | IdMarche, Valeur>([...champsDe(s).map((c) => [c.id, valeurEffective(s, c)] as const), ...valeursMarche(s, fenetreDe(s, anneeDepart))]);
  const texte = (id: IdChamp) => {
    const v = valeurs.get(id);
    if (v === null || v === undefined) throw new Error(`valeur absente\u202f: ${id}`);
    return String(v).trim();
  };
  const n = (id: IdChamp | IdMarche) => {
    const v = valeurs.get(id);
    if (typeof v !== 'number') throw new Error(`nombre absent\u202f: ${id}`);
    return v;
  };
  const personnes = aDeux(s) ? 2 : 1;

  const logement = (p: Habite): Logement => ({ loyerMensuel: n(`${p}.loyer`), chargesMensuelles: n(`${p}.charges`) });
  const bien = (p: Habite | Loue, nom: string): Bien => ({
    nom,
    prix: n(`${p}.prix`),
    taxeFonciere: n(`${p}.taxe`),
    copropriete: n(`${p}.copropriete`),
    entretien: n(`${p}.entretien`),
    assuranceHabitation: estHabite(p) ? n(`${p}.assuranceHabitation`) : 0,
    fraisRevente: n('marche.fraisRevente'),
    grosTravaux: n('marche.grosTravauxM2') * n(`${p}.surface`),
    ...(estHabite(p) ? { logementEquivalent: logement(p) } : {}),
  });
  const financement = (p: 'logementAAcquerir' | Loue): Financement => ({
    fraisFormalites: n(`${p}.formalites`),
    dureeMois: 12 * n(`${p}.dureePret`),
    tauxAnnuel: n(`${p}.taux`) / 100,
    assurances: Array.from({ length: personnes }, () => ({ taux: n(`${p}.assurance`) / 100, quotite: 1 / personnes })),
  });
  const location = (p: 'logementAAcquerir' | Loue): Location => ({
    loyerMensuel: n(`${p}.loyer`),
    chargesRecuperables: n(`${p}.recuperables`),
    vacance: n('marche.vacance'),
    gestion: n('marche.gestion'),
    assuranceProprietaire: n(`${p}.assuranceBailleur`),
    rotation: { annees: n(`${p}.bail`), frais: n(`${p}.relocation`) },
  });

  const age = n('menage.age');
  const retraite: Retraite = { mode: texte('menage.mode') as Retraite['mode'], ageDepart: n('menage.departALaRetraite'), duree: n('menage.duree'), age, pensionMensuelle: n('menage.pension') };
  const projets = PROJETS.filter((p) => estPrevu(s, p));
  const hypothesesMarche: HypothesesMarcheAnnee = {
    rendementPlacements: n('marche.rendementPlacements'),
    haussePrixImmobilier: n('marche.haussePrixImmobilier'),
    hausseLoyers: n('marche.hausseLoyers'),
    inflation: n('marche.inflation'),
    tauxLivret: n('marche.tauxLivret'),
  };
  const evenementsMarche = s.marche.evenementsMarche.map((e, rang): EvenementMarche =>
    e.type === 'krach' ? { ...e, rendementPlacements: n(`marche.evenementsMarche.${rang}.rendementPlacements`), haussePrixImmobilier: n(`marche.evenementsMarche.${rang}.haussePrixImmobilier`) } : e,
  );
  const entree: Omit<Entree, 'scenarios'> = {
    anneeDepart,
    menage: {
      personnes,
      trancheMarginale: Number(texte('menage.tranche')) / 100,
      budgetMensuel: n('menage.budget'),
      epargne: n('menage.epargne'),
      epargnePrecaution: n('menage.precaution'),
      epargnePrecautionUtilisable: precautionUtilisable(s),
      revenusMensuels: personnes === 2 ? [n('menage.revenu1'), n('menage.revenu2')] : [n('menage.revenu1')],
    },
    logement: logement('logementAAcquerir'),
    biens: [
      bien('logementAAcquerir', NOM_RESIDENCE),
      ...projets.map((p) => bien(p, NOMS_PROJETS[p].logement)),
      ...biensLocatifs(s).map((_, i) => bien(`locatifs.${i}`, texte(`locatifs.${i}.nom`))),
    ],
    retraite,
    hypotheses: serieHypotheses({ valeurs: hypothesesMarche, anneeDepart, annees: retraite.ageDepart - age + retraite.duree, evenementsMarche }),
    baremes: BAREMES,
  };
  const locatifs = biensLocatifs(s).map((_, i): LocatifSaisi => {
    const p = `locatifs.${i}` as const;
    const regime = texte(`${p}.regime`);
    return {
      bien: texte(`${p}.nom`),
      apport: n(`${p}.apport`),
      fraisGarantie: n(`${p}.garantie`),
      financement: financement(p),
      location: { ...location(p), ...(regime === REGIME_AUTOMATIQUE ? {} : { regime: regime as RegimeFiscal }) },
      ...(peutEtreMeuble(s, i) ? { meublee: { mobilier: n('marche.mobilier'), dureeMobilier: DUREE_MOBILIER, partTerrain: n(`${p}.terrain`) / 100, tourisme: false, cfe: n(`${p}.cfe`) } } : {}),
    };
  });
  const demenagement = (p: Projet): Demenagement => ({ annee: anneeDepart + n(`${p}.age`) - age, bien: NOMS_PROJETS[p].logement, logement: logement(p), location: location('logementAAcquerir') });
  const saisie: SaisieModeles = {
    anneeDepart,
    enveloppe: texte('menage.enveloppe') as Enveloppe,
    regleGarantie: { partFixe: REFERENCES.garantieFixe, taux: REFERENCES.garantieTaux },
    residence: {
      bien: NOM_RESIDENCE,
      apport: n('logementAAcquerir.apport'),
      fraisGarantie: n('logementAAcquerir.garantie'),
      financement: financement('logementAAcquerir'),
      tauxFutur: n('logementAAcquerir.tauxFutur') / 100,
      anneesAvantAchat: n('logementAAcquerir.attente'),
    },
    locatifs,
    demenagements: Object.fromEntries(projets.map((p) => [p, demenagement(p)])),
  };
  return GROUPES.filter(({ projet }) => projet === null || estPrevu(s, projet)).map((groupe) => ({ groupe: groupe.nom, ...simulerGroupe(groupe, saisie, entree) }));
}

function simulerGroupe(groupe: Groupe, saisie: SaisieModeles, entree: Omit<Entree, 'scenarios'>): Omit<Simulation, 'groupe'> {
  const { scenarios, nonProposes } = proposer(groupe, saisie, entree);
  const { scenarios: resultats } = simuler({ ...entree, scenarios });
  const horsPlafond = new Set(resultats.filter((r) => saisie.locatifs.some((l) => plafondDepasse(r, l))).map((r) => r.nom));
  return {
    entree: { ...entree, scenarios: scenarios.filter((x) => !horsPlafond.has(x.nom)) },
    resultat: { scenarios: resultats.filter((r) => !horsPlafond.has(r.nom)) },
    nonProposes: [...nonProposes, ...[...horsPlafond].map((nom) => ({ nom, raison: 'plafond-micro-depasse' as const }))],
  };
}
