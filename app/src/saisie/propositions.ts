import { champsDe, valeurEffective, type Champ } from './champs';
import type { Saisie, Valeur } from './saisie';

export type ChampsDeSection = (s: Saisie) => readonly Champ[];

export const estModifiee = (valeur: Valeur, proposition: Valeur) => valeur !== null && proposition !== null && valeur !== proposition;

const perdUneValeur = (avant: Saisie, apres: Saisie) => champsDe(apres).some((c) => valeurEffective(avant, c) !== null && valeurEffective(apres, c) === null);

export function retablir(s: Saisie, champs: ChampsDeSection): Saisie {
  const retablie = champs(s)
    .filter((c) => estModifiee(c.valeur(s), c.proposition(s)))
    .map((c) => c.ecrire(s, null))
    .findLast((x) => !perdUneValeur(s, x));
  return retablie ? retablir(retablie, champs) : s;
}
