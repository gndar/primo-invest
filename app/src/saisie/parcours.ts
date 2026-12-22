import { champsLogementAAcquerir, champsMenage, type Champ, type IdChamp } from './champs';
import type { Saisie } from './saisie';

const LOGEMENT: readonly IdChamp[] = ['logementAAcquerir.ville', 'logementAAcquerir.surface'];
const DERIVES: readonly IdChamp[] = ['logementAAcquerir.prix', 'logementAAcquerir.loyer', 'logementAAcquerir.taxe'];

const parmi = (s: Saisie, ids: readonly IdChamp[]) => champsLogementAAcquerir(s).filter((c) => ids.includes(c.id));

export const questions = (s: Saisie): readonly Champ[] => [...champsMenage(s).filter((c) => c.essentiel || c.proposition(s) === null), ...parmi(s, LOGEMENT)];

export const derivesDuLogement = (s: Saisie): readonly Champ[] => parmi(s, DERIVES);
