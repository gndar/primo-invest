import { REGIMES_MEUBLES, type RegimeFiscal } from '../moteur/simuler';
import type { IdChamp } from './champs';
import type { IdMarche } from './champsMarche';
import type { Locatif, Residence, Saisie, Suivante } from './saisie';

export const REGIME_AUTOMATIQUE = 'automatique';

export const demenage = ({ residence, suivante }: Saisie) =>
  (['ville', 'surface'] as const).some((c) => {
    const [avant, apres] = [residence[c], suivante[c] ?? residence[c]];
    return avant !== null && apres !== null && avant !== apres;
  });

export const peutEtreMeuble = ({ regime }: Locatif) => regime === null || regime === REGIME_AUTOMATIQUE || REGIMES_MEUBLES.includes(regime as RegimeFiscal);

type Condition = (s: Saisie) => boolean;

const aDeux: Condition = (s) => s.menage.personnes === '2';
const metEnLocation: Condition = (s) => demenage(s) || s.locatifs.length > 0;
const loueMeuble: Condition = (s) => s.locatifs.some(peutEtreMeuble);

const surCondition = <I extends string>(condition: Condition, ...ids: readonly I[]) => ids.map((id) => [id, condition] as const);

const CONDITIONS: ReadonlyMap<string, Condition> = new Map([
  ...surCondition<IdChamp>(aDeux, 'menage.revenu2'),
  ...surCondition<`residence.${keyof Residence}`>(demenage, 'residence.recuperables', 'residence.assuranceBailleur', 'residence.relocation', 'residence.bail'),
  ...surCondition<`suivante.${keyof Suivante}`>(demenage, 'suivante.age', 'suivante.prix', 'suivante.loyer', 'suivante.charges', 'suivante.taxe', 'suivante.copropriete', 'suivante.entretien', 'suivante.assuranceHabitation'),
  ...surCondition<IdMarche>(metEnLocation, 'marche.vacance', 'marche.gestion'),
  ...surCondition<IdMarche>(loueMeuble, 'marche.mobilier'),
]);

const DU_MEUBLE: readonly string[] = ['cfe', 'terrain'] satisfies readonly (keyof Locatif)[];

export function aUnEffet(s: Saisie, id: IdChamp | IdMarche): boolean {
  const [groupe, rang, cle = ''] = id.split('.');
  if (groupe !== 'locatifs') return CONDITIONS.get(id)?.(s) ?? true;
  const locatif = s.locatifs[Number(rang)];
  return !DU_MEUBLE.includes(cle) || (locatif !== undefined && peutEtreMeuble(locatif));
}
