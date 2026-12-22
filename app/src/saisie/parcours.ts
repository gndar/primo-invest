import { champsDe, LOCATIF_PREVU, type Champ, type IdChamp } from './champs';
import { refus } from './controle';
import { OUI } from './effet';
import { raisonsChoisies } from './projets';
import { biensLocatifs, type Locatif, type Projet, type Saisie, type Valeur } from './saisie';
import { verifier, type Erreur } from './verifier';

type Condition = `${Projet}.prevu` | 'locatifs.prevu';
type EcranPrevu = { readonly questions: readonly [IdChamp] | readonly [IdChamp, IdChamp]; readonly derives?: readonly IdChamp[]; readonly decrit?: readonly Condition[]; readonly projets?: true; readonly requiert?: readonly IdChamp[] };
type EtapePrevue = { readonly nom: string; readonly ecrans: readonly EcranPrevu[] };

const PROJETS_PREVUS = ['depart.prevu', 'logementPlusGrand.prevu'] as const;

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
      { questions: PROJETS_PREVUS, projets: true },
      { questions: ['menage.departALaRetraite'], decrit: PROJETS_PREVUS },
      { questions: ['menage.enveloppe'], decrit: PROJETS_PREVUS },
      { questions: ['depart.age'], decrit: ['depart.prevu'] },
      {
        questions: ['depart.ville', 'depart.surface'],
        derives: ['depart.prix', 'depart.loyer', 'depart.taxe'],
        decrit: ['depart.prevu'],
      },
      { questions: ['logementPlusGrand.age'], decrit: ['logementPlusGrand.prevu'] },
      {
        questions: ['logementPlusGrand.surface'],
        derives: ['logementPlusGrand.prix', 'logementPlusGrand.loyer', 'logementPlusGrand.taxe'],
        decrit: ['logementPlusGrand.prevu'],
      },
    ],
  },
  {
    nom: 'Locatif',
    ecrans: [
      { questions: ['locatifs.prevu'] },
      { questions: ['locatifs.0.ville', 'locatifs.0.surface'], derives: ['locatifs.0.prix', 'locatifs.0.loyer', 'locatifs.0.taxe'], decrit: ['locatifs.prevu'] },
      { questions: ['locatifs.0.cfe'], decrit: ['locatifs.prevu'], requiert: ['locatifs.0.ville', 'locatifs.0.surface'] },
    ],
  },
  {
    nom: 'Retraite',
    ecrans: [{ questions: ['menage.pension'] }, { questions: ['menage.departALaRetraite'] }, { questions: ['menage.enveloppe'] }],
  },
];

const PREVUS = ETAPES.flatMap(({ nom, ecrans }) => ecrans.map((e) => ({ ...e, etape: nom }))).map((e, position) => ({ ...e, position }));

export type Ecran = { readonly position: number; readonly etape: string; readonly questions: readonly Champ[]; readonly derives: readonly Champ[]; readonly decrit: readonly Condition[]; readonly projets: boolean };

type Suite = { readonly saisie: Saisie; readonly anneeDepart: number; readonly ouverte?: number };

function suiteDesEcrans({ saisie: s, anneeDepart, ouverte }: Suite): readonly Ecran[] {
  const champs = new Map([...champsDe(s), LOCATIF_PREVU].map((c) => [c.id, c]));
  let erreurs: readonly Erreur[] | null = null;
  const estRefusee = (c: Champ) => c.valeur(s) !== null && refusDe((erreurs ??= verifier(s, anneeDepart)), c) !== null;
  const lire = (ids: readonly IdChamp[]) => ids.flatMap((id) => champs.get(id) ?? []);
  const estRemplie = (decrit: readonly Condition[]) => decrit.length === 0 || decrit.some((c) => champs.get(c)?.valeur(s) === OUI);
  const estConnue = (c: Champ) => {
    const v = c.valeur(s);
    return v !== null && refus(c, v) === null;
  };
  const estADemander = (c: Champ) => c.essentiel || c.proposition(c.ecrire(s, null)) === null || estRefusee(c);
  const dejaPosees = new Set<IdChamp>();
  const suite: Ecran[] = [];
  for (const { position, etape, questions: prevues, derives = [], decrit = [], projets = false, requiert = [] } of PREVUS) {
    const possible = estRemplie(decrit) && lire(requiert).every(estConnue);
    const posees = possible ? lire(prevues).filter((c) => !dejaPosees.has(c.id) && (position === ouverte || estADemander(c))) : [];
    if (posees.length === 0) continue;
    for (const c of posees) dejaPosees.add(c.id);
    suite.push({ position, etape, questions: posees, derives: lire(derives), decrit, projets });
  }
  return suite;
}

export const ecrans = (saisie: Saisie, anneeDepart: number) => suiteDesEcrans({ saisie, anneeDepart });

export const questions = (s: Saisie, anneeDepart: number): readonly Champ[] => ecrans(s, anneeDepart).flatMap((e) => e.questions);

const existant = (e: Ecran | undefined): Ecran => {
  if (!e) throw new Error('parcours sans question');
  return e;
};

export function premierIncomplet(s: Saisie, anneeDepart: number): Ecran {
  const suite = ecrans(s, anneeDepart);
  const erreurs = verifier(s, anneeDepart);
  return existant(suite.find((e) => e.questions.some((c) => c.valeur(s) === null || refusDe(erreurs, c) !== null)) ?? suite[0]);
}

export type Etat = { readonly ecran: Ecran; readonly rang: number; readonly total: number; readonly precedent: Ecran | null };

export function etatDuParcours(saisie: Saisie, position: number, anneeDepart: number): Etat {
  const suite = suiteDesEcrans({ saisie, anneeDepart, ouverte: position });
  const ecran = existant(suite.find((e) => e.position >= position) ?? suite.at(-1));
  const index = suite.indexOf(ecran);
  return { ecran, rang: index + 1, total: suite.length, precedent: suite[index - 1] ?? null };
}

export const ecranSuivant = (s: Saisie, position: number, anneeDepart: number): Ecran | null => ecrans(s, anneeDepart).find((e) => e.position > position) ?? null;

export const refusDe = (erreurs: readonly Erreur[], c: Champ): string | null => erreurs.find((e) => e.id === c.id && !e.manquant)?.message ?? null;

export function reponse(s: Saisie, { projets }: Pick<Ecran, 'projets'>, c: Champ): Valeur {
  const proposee = projets ? raisonsChoisies(s).length > 0 : c.type === 'nombre';
  return c.valeur(s) ?? (proposee ? c.proposition(s) : null);
}

export const estAccepte = (s: Saisie, ecran: Ecran, erreurs: readonly Erreur[]) => ecran.questions.every((c) => reponse(s, ecran, c) !== null && refusDe(erreurs, c) === null);

export const accepter = (s: Saisie, ecran: Ecran): Saisie => ecran.questions.reduce((x, c) => (c.valeur(x) === null ? c.ecrire(x, reponse(x, ecran, c)) : x), s);

export type Reponses = { readonly conservee: Saisie; readonly bienEnAttente: Locatif | null };

export const saisieDuParcours = ({ conservee, bienEnAttente }: Reponses): Saisie => (bienEnAttente === null || biensLocatifs(conservee).length > 0 ? conservee : { ...conservee, locatifs: [bienEnAttente] });

export function repondre({ conservee }: Reponses, s: Saisie, anneeDepart: number): Reponses {
  const [bien = null] = biensLocatifs(s);
  if (bien === null || biensLocatifs(conservee).length > 0) return { conservee: s, bienEnAttente: null };
  const erreurs = verifier(s, anneeDepart);
  const estDecrit = ecrans(s, anneeDepart)
    .filter((e) => e.decrit.includes('locatifs.prevu'))
    .every((e) => estAccepte(s, e, erreurs));
  return estDecrit ? { conservee: s, bienEnAttente: null } : { conservee: { ...s, locatifs: null }, bienEnAttente: bien };
}

export const retireDesBiens = (avant: Saisie, apres: Saisie): boolean => biensLocatifs(avant).length > 0 && biensLocatifs(apres).length === 0;
