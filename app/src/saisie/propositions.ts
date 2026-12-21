import { champsDe, valeurEffective, type Champ } from './champs';
import { modifier } from './modification';
import type { Saisie, Valeur } from './saisie';
import { verifier } from './verifier';

export type ChampsDeSection = (s: Saisie) => readonly Champ[];

export const estModifiee = (valeur: Valeur, proposition: Valeur) => valeur !== null && proposition !== null && valeur !== proposition;

const perdUneValeur = (avant: Saisie, apres: Saisie) => champsDe(apres).some((c) => valeurEffective(avant, c) !== null && valeurEffective(apres, c) === null);

const erreursDe = (s: Saisie, anneeDepart: number) => new Set(verifier(s, anneeDepart).map((e) => e.id));

export function retablir(s: Saisie, champs: ChampsDeSection, anneeDepart: number): Saisie {
  const modifies = champs(s).filter((c) => estModifiee(c.valeur(s), c.proposition(s)));
  if (modifies.length === 0) return s;
  const connues = erreursDe(s, anneeDepart);
  const sansNouvelleErreur = (x: Saisie) => [...erreursDe(x, anneeDepart)].every((id) => connues.has(id));
  for (const c of modifies.reverse()) {
    const retablie = modifier(s, c.ecrire(s, null), anneeDepart);
    if (!perdUneValeur(s, retablie) && sansNouvelleErreur(retablie)) return retablir(retablie, champs, anneeDepart);
  }
  return s;
}
