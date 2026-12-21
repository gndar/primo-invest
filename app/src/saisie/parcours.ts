import { champsMenage, champsResidence, type Champ, type IdChamp } from './champs';
import type { Saisie } from './saisie';

const LOGEMENT: readonly IdChamp[] = ['residence.ville', 'residence.surface'];
const DERIVES: readonly IdChamp[] = ['residence.prix', 'residence.loyer', 'residence.taxe'];

const parmi = (s: Saisie, ids: readonly IdChamp[]) => champsResidence(s).filter((c) => ids.includes(c.id));

export const questions = (s: Saisie): readonly Champ[] => [...champsMenage(s).filter((c) => c.essentiel || c.proposition(s) === null), ...parmi(s, LOGEMENT)];

export const derivesDuLogement = (s: Saisie): readonly Champ[] => parmi(s, DERIVES);
