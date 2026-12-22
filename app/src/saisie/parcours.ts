import { champsDe, DEMENAGEMENT_PREVU, LOCATIF_PREVU, type Champ, type IdChamp } from './champs';
import { refus } from './controle';
import { demenage, OUI } from './effet';
import { biensLocatifs, type Locatif, type Saisie } from './saisie';
import { verifier, type Erreur } from './verifier';

type Projet = 'logementALaRetraite.demenagement' | 'locatifs.prevu';
type EcranPrevu = { readonly questions: readonly [IdChamp] | readonly [IdChamp, IdChamp]; readonly derives?: readonly IdChamp[]; readonly decrit?: Projet; readonly requiert?: readonly IdChamp[] };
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
      { questions: ['menage.depart'], decrit: 'logementALaRetraite.demenagement' },
      { questions: ['menage.enveloppe'], decrit: 'logementALaRetraite.demenagement' },
      { questions: ['logementALaRetraite.age'], decrit: 'logementALaRetraite.demenagement' },
      {
        questions: ['logementALaRetraite.ville', 'logementALaRetraite.surface'],
        derives: ['logementALaRetraite.prix', 'logementALaRetraite.loyer', 'logementALaRetraite.taxe'],
        decrit: 'logementALaRetraite.demenagement',
      },
    ],
  },
  {
    nom: 'Locatif',
    ecrans: [
      { questions: ['locatifs.prevu'] },
      { questions: ['locatifs.0.ville', 'locatifs.0.surface'], derives: ['locatifs.0.prix', 'locatifs.0.loyer', 'locatifs.0.taxe'], decrit: 'locatifs.prevu' },
      { questions: ['locatifs.0.cfe'], decrit: 'locatifs.prevu', requiert: ['locatifs.0.ville', 'locatifs.0.surface'] },
    ],
  },
  {
    nom: 'Retraite',
    ecrans: [{ questions: ['menage.pension'] }, { questions: ['menage.depart'] }, { questions: ['menage.enveloppe'] }],
  },
];

const PREVUS = ETAPES.flatMap(({ nom, ecrans }) => ecrans.map((e) => ({ ...e, etape: nom }))).map((e, position) => ({ ...e, position }));

export type Ecran = { readonly position: number; readonly etape: string; readonly questions: readonly Champ[]; readonly derives: readonly Champ[]; readonly decrit: Projet | null };

const estPosee = (s: Saisie, c: Champ) => c.essentiel || c.proposition(c.ecrire(s, null)) === null;

export function ecrans(s: Saisie): readonly Ecran[] {
  const champs = new Map([...champsDe(s), LOCATIF_PREVU].map((c) => [c.id, c]));
  const lire = (ids: readonly IdChamp[]) => ids.flatMap((id) => champs.get(id) ?? []);
  const estPrevu = (projet: Projet | null) => projet === null || champs.get(projet)?.valeur(s) === OUI;
  const estConnue = (c: Champ) => {
    const v = c.valeur(s);
    return v !== null && refus(c, v) === null;
  };
  const dejaPosees = new Set<IdChamp>();
  const suite: Ecran[] = [];
  for (const { position, etape, questions: prevues, derives = [], decrit = null, requiert = [] } of PREVUS) {
    const posees = estPrevu(decrit) && lire(requiert).every(estConnue) ? lire(prevues).filter((c) => !dejaPosees.has(c.id) && estPosee(s, c)) : [];
    if (posees.length === 0) continue;
    for (const c of posees) dejaPosees.add(c.id);
    suite.push({ position, etape, questions: posees, derives: lire(derives), decrit });
  }
  return suite;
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

export const refusDe = (erreurs: readonly Erreur[], c: Champ): string | null => erreurs.find((e) => e.id === c.id && !e.manquant)?.message ?? null;

export const estAccepte = (s: Saisie, { questions: posees }: Ecran, erreurs: readonly Erreur[]) => posees.every((c) => c.valeur(s) !== null && refusDe(erreurs, c) === null);

export type Reponses = { readonly conservee: Saisie; readonly demenagementEnAttente: boolean; readonly bienEnAttente: Locatif | null };

export function saisieDuParcours({ conservee, demenagementEnAttente, bienEnAttente }: Reponses): Saisie {
  const s = demenagementEnAttente ? DEMENAGEMENT_PREVU.ecrire(conservee, OUI) : conservee;
  return bienEnAttente === null || biensLocatifs(conservee).length > 0 ? s : { ...s, locatifs: [bienEnAttente] };
}

export function repondre({ conservee }: Reponses, s: Saisie, anneeDepart: number): Reponses {
  const erreurs = verifier(s, anneeDepart);
  const estDecrit = (projet: Projet) =>
    ecrans(s)
      .filter((e) => e.decrit === projet || e.questions.some((c) => c.id === projet))
      .every((e) => estAccepte(s, e, erreurs));
  const demenagementEnAttente = demenage(s) && !demenage(conservee) && !estDecrit('logementALaRetraite.demenagement');
  const [bien = null] = biensLocatifs(s);
  const bienEnAttente = biensLocatifs(conservee).length > 0 || estDecrit('locatifs.prevu') ? null : bien;
  const sansDemenagement = demenagementEnAttente ? DEMENAGEMENT_PREVU.ecrire(s, null) : s;
  return { conservee: bienEnAttente === null ? sansDemenagement : { ...sansDemenagement, locatifs: null }, demenagementEnAttente, bienEnAttente };
}

export const retireDesBiens = (avant: Saisie, apres: Saisie): boolean => biensLocatifs(avant).length > 0 && biensLocatifs(apres).length === 0;
