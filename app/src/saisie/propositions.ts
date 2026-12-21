import type { Champ, IdChamp } from './champs';
import type { Saisie, Valeur } from './saisie';

export const estModifiee = (valeur: Valeur, proposition: Valeur) => valeur !== null && proposition !== null && valeur !== proposition;

function effacerSauf(gardes: ReadonlySet<IdChamp>, s: Saisie, champs: readonly Champ[]): Saisie {
  let effaces: readonly Champ[] = [];
  let resultat = s;
  for (;;) {
    const modifies = champs.filter((c) => !gardes.has(c.id) && estModifiee(c.valeur(resultat), c.proposition(resultat)));
    if (modifies.length === 0) return resultat;
    effaces = [...effaces, ...modifies];
    resultat = effaces.reduce((x, c) => c.ecrire(x, null), s);
    const perdus = effaces.filter((c) => c.proposition(resultat) === null);
    if (perdus.length > 0) return effacerSauf(new Set([...gardes, ...perdus.map((c) => c.id)]), s, champs);
  }
}

export const retablir = (s: Saisie, champs: readonly Champ[]): Saisie => effacerSauf(new Set(), s, champs);
