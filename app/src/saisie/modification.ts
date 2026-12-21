import { champsDe, type IdChamp } from './champs';
import { champsMarcheDe, type IdMarche } from './champsMarche';
import { marcheDuProfil, PROFIL_PAR_DEFAUT } from './marche';
import type { Saisie } from './saisie';
import { verifier } from './verifier';

const affiches = (s: Saisie) => [...champsDe(s), ...champsMarcheDe(s)].map((c) => c.id);

export function modifier(avant: Saisie, apres: Saisie, anneeDepart: number): Saisie {
  const connus = new Set(affiches(avant));
  const reapparus = new Set(affiches(apres).filter((id) => !connus.has(id)));
  if (reapparus.size === 0) return apres;
  const refuses = new Set(verifier(apres, anneeDepart).flatMap(({ id, manquant }) => (manquant ? [] : [id])));
  const aRemettre = (id: IdChamp | IdMarche) => reapparus.has(id) && refuses.has(id);
  const defaut = marcheDuProfil(PROFIL_PAR_DEFAUT);
  const marche = champsMarcheDe(apres).reduce((m, c) => (aRemettre(c.id) ? c.ecrire(m, c.valeur(defaut)) : m), apres.marche);
  return champsDe(apres).reduce<Saisie>((s, c) => (aRemettre(c.id) ? c.ecrire(s, null) : s), { ...apres, marche });
}
