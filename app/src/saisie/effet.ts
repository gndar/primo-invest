import { REGIMES_MEUBLES, type RegimeFiscal } from '../moteur/simuler';
import type { IdChamp } from './champs';
import type { IdMarche } from './champsMarche';
import { biensLocatifs, type Locatif, type LogementAAcquerir, type Saisie, type LogementALaRetraite } from './saisie';

export const REGIME_AUTOMATIQUE = 'automatique';

export const OUI = 'oui';
export const NON = 'non';

export const demenage = (s: Saisie) => s.logementALaRetraite.demenagement === OUI;

export const aDeux = (s: Saisie) => s.menage.personnes === '2';

export function peutEtreMeuble(s: Saisie, rang: number): boolean {
  const locatif = s.locatifs?.[rang];
  if (locatif === undefined) return false;
  const { regime } = locatif;
  return regime === null || regime === REGIME_AUTOMATIQUE || REGIMES_MEUBLES.includes(regime as RegimeFiscal);
}

type Condition = (s: Saisie) => boolean;

const metEnLocation: Condition = (s) => demenage(s) || biensLocatifs(s).length > 0;
const loueMeuble: Condition = (s) => biensLocatifs(s).some((_, rang) => peutEtreMeuble(s, rang));

const surCondition = <I extends string>(condition: Condition, ...ids: readonly I[]) => ids.map((id) => [id, condition] as const);

const CONDITIONS: ReadonlyMap<string, Condition> = new Map([
  ...surCondition<IdChamp>(aDeux, 'menage.revenu2'),
  ...surCondition<`logementAAcquerir.${keyof LogementAAcquerir}`>(demenage, 'logementAAcquerir.recuperables', 'logementAAcquerir.assuranceBailleur', 'logementAAcquerir.relocation', 'logementAAcquerir.bail'),
  ...surCondition<`logementALaRetraite.${keyof LogementALaRetraite}`>(demenage, 'logementALaRetraite.ville', 'logementALaRetraite.surface', 'logementALaRetraite.age', 'logementALaRetraite.prix', 'logementALaRetraite.loyer', 'logementALaRetraite.charges', 'logementALaRetraite.taxe', 'logementALaRetraite.copropriete', 'logementALaRetraite.entretien', 'logementALaRetraite.assuranceHabitation'),
  ...surCondition<IdMarche>(metEnLocation, 'marche.vacance', 'marche.gestion'),
  ...surCondition<IdMarche>(loueMeuble, 'marche.mobilier'),
]);

const DU_MEUBLE: readonly string[] = ['cfe', 'terrain'] satisfies readonly (keyof Locatif)[];

export function aUnEffet(s: Saisie, id: IdChamp | IdMarche): boolean {
  const [groupe, rang, cle = ''] = id.split('.');
  if (groupe !== 'locatifs') return CONDITIONS.get(id)?.(s) ?? true;
  return !DU_MEUBLE.includes(cle) || peutEtreMeuble(s, Number(rang));
}
