import { champsDe, LOCATIF_PREVU, type Champ, type IdChamp } from './champs';
import { refus } from './controle';
import { biensLocatifs, type Locatif, type Saisie } from './saisie';

type EcranPrevu = { readonly questions: readonly [IdChamp] | readonly [IdChamp, IdChamp]; readonly derives?: readonly IdChamp[] };
type EtapePrevue = { readonly nom: string; readonly ecrans: readonly EcranPrevu[] };

const ETAPES: readonly EtapePrevue[] = [
  {
    nom: 'Vous',
    ecrans: [{ questions: ['menage.personnes', 'menage.age'] }, { questions: ['menage.revenu1', 'menage.revenu2'] }, { questions: ['menage.tranche'] }],
  },
  {
    nom: 'Budget',
    ecrans: [{ questions: ['menage.epargne', 'menage.precaution'] }, { questions: ['menage.budget'] }],
  },
  {
    nom: 'Logement',
    ecrans: [
      {
        questions: ['logementAAcquerir.ville', 'logementAAcquerir.surface'],
        derives: ['logementAAcquerir.prix', 'logementAAcquerir.loyer', 'logementAAcquerir.taxe'],
      },
      { questions: ['logementALaRetraite.demenagement'] },
      { questions: ['logementALaRetraite.age'] },
      { questions: ['logementALaRetraite.ville', 'logementALaRetraite.surface'], derives: ['logementALaRetraite.prix', 'logementALaRetraite.loyer', 'logementALaRetraite.taxe'] },
    ],
  },
  {
    nom: 'Locatif',
    ecrans: [{ questions: ['locatifs.prevu'] }, { questions: ['locatifs.0.ville', 'locatifs.0.surface'], derives: ['locatifs.0.prix', 'locatifs.0.loyer', 'locatifs.0.taxe'] }],
  },
  {
    nom: 'Retraite',
    ecrans: [{ questions: ['menage.pension'] }, { questions: ['menage.depart'] }, { questions: ['menage.enveloppe'] }],
  },
];

const PREVUS = ETAPES.flatMap(({ nom, ecrans }) => ecrans.map((e) => ({ ...e, etape: nom }))).map((e, position) => ({ ...e, position }));

export type Ecran = { readonly position: number; readonly etape: string; readonly questions: readonly Champ[]; readonly derives: readonly Champ[] };

const estPosee = (s: Saisie, c: Champ) => c.essentiel || c.proposition(c.ecrire(s, null)) === null;

export function ecrans(s: Saisie): readonly Ecran[] {
  const champs = new Map([...champsDe(s), LOCATIF_PREVU].map((c) => [c.id, c]));
  const lire = (ids: readonly IdChamp[]) => ids.flatMap((id) => champs.get(id) ?? []);
  return PREVUS.map(({ position, etape, questions: posees, derives = [] }) => ({
    position,
    etape,
    questions: lire(posees).filter((c) => estPosee(s, c)),
    derives: lire(derives),
  })).filter((e) => e.questions.length > 0);
}

export const questions = (s: Saisie): readonly Champ[] => ecrans(s).flatMap((e) => e.questions);

const existant = (e: Ecran | undefined): Ecran => {
  if (!e) throw new Error('parcours sans question');
  return e;
};

export function premierIncomplet(s: Saisie): Ecran {
  const suite = ecrans(s);
  return existant(suite.find((e) => e.questions.some((c) => c.valeur(s) === null)) ?? suite[0]);
}

export type Etat = { readonly ecran: Ecran; readonly rang: number; readonly total: number; readonly precedent: Ecran | null };

export function etatDuParcours(s: Saisie, position: number): Etat {
  const suite = ecrans(s);
  const ecran = existant(suite.find((e) => e.position >= position) ?? suite.at(-1));
  const index = suite.indexOf(ecran);
  return { ecran, rang: index + 1, total: suite.length, precedent: suite[index - 1] ?? null };
}

export const ecranSuivant = (s: Saisie, position: number): Ecran | null => ecrans(s).find((e) => e.position > position) ?? null;

export type Reponses = { readonly conservee: Saisie; readonly commence: Locatif | null };

export function saisieDuParcours({ conservee, commence }: Reponses): Saisie {
  return commence === null || biensLocatifs(conservee).length > 0 ? conservee : { ...conservee, locatifs: [commence] };
}

const estDecrit = (s: Saisie) =>
  questions(s)
    .filter((c) => c.id === 'locatifs.0.ville' || c.id === 'locatifs.0.surface')
    .every((c) => {
      const v = c.valeur(s);
      return v !== null && refus(c, v) === null;
    });

export function repondre({ conservee, commence }: Reponses, s: Saisie): Reponses {
  const enregistres = biensLocatifs(conservee);
  const [bien = null] = biensLocatifs(s);
  const creeIci = enregistres.length === 0 || (enregistres.length === 1 && enregistres[0] === commence);
  if (bien === null || !creeIci) return { conservee: s, commence: null };
  return { conservee: estDecrit(s) ? s : { ...s, locatifs: null }, commence: bien };
}

export const retireDesBiens = (avant: Saisie, apres: Saisie): boolean => biensLocatifs(avant).length > 0 && biensLocatifs(apres).length === 0;
