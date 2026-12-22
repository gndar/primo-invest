import type { Option } from './champs';
import { estPrevu, NON, OUI } from './effet';
import { PROJETS, type Projet, type Saisie, type Valeur } from './saisie';

export type Raison = typeof NON | Projet;

export const QUESTION_PROJETS = 'Pensez-vous quitter ce logement un jour\u202f?';

export const AIDE_PROJETS: readonly string[] = ['Vous pouvez choisir les deux raisons.'];

export const NOMS_PROJETS: Readonly<Record<Projet, { readonly projet: string; readonly logement: string; readonly duLogement: string }>> = {
  depart: { projet: 'départ', logement: 'Logement après le départ', duLogement: 'du logement après le départ' },
  logementPlusGrand: { projet: 'logement plus grand', logement: 'Logement plus grand', duLogement: 'du logement plus grand' },
};

export const RAISONS: readonly (Option & { readonly value: Raison })[] = [
  { value: NON, label: 'Non' },
  { value: 'depart', label: 'Pour vivre ailleurs' },
  { value: 'logementPlusGrand', label: 'Pour un logement plus grand' },
];

export function raisonsChoisies(s: Saisie): readonly Raison[] {
  return PROJETS.every((p) => s[p].prevu === NON) ? [NON] : PROJETS.filter((p) => estPrevu(s, p));
}

const repondre = (s: Saisie, valeur: (p: Projet) => Valeur): Saisie => PROJETS.reduce((x, p) => ({ ...x, [p]: { ...x[p], prevu: valeur(p) } }), s);

export function basculer(s: Saisie, raison: Raison): Saisie {
  if (raison === NON) return repondre(s, () => NON);
  const choisie = (p: Projet) => estPrevu(s, p) !== (p === raison);
  const aucune = !PROJETS.some(choisie);
  return repondre(s, (p) => (aucune ? null : choisie(p) ? OUI : NON));
}
