import { anneesAvantRetraite as delaiAvantRetraite, BAREMES, coutAchat, dernierBareme, financer, fraisDeGarantie, fraisMaxDeGarantie, garantieFixe, REGIMES_FISCAUX, SANS_ENCOURS, type Enveloppe, type ModeRetraite, type RegimeFiscal } from '../moteur/simuler';
import { refus } from './controle';
import { aDeux, aUnEffet, demenage, NON, OUI, peutEtreMeuble, epargnePrecautionUtilisable, REGIME_AUTOMATIQUE, regimeAutomatique } from './effet';
import { DUREE_BAIL, REFERENCES, REGLE_GARANTIE } from './references';
import { ajouterLocatif, biensLocatifs, type Locatif, type Depart, type LogementAAcquerir, type LogementPlusGrand, type Menage, type Projet, type Saisie, type Valeur } from './saisie';
import { RECETTES_CFE, VILLES, type VilleType } from './villes';

export type Onglet = 'menage' | 'logement' | 'locatifs' | 'marche';

export type Option = { readonly value: string; readonly label: string };

export type IdChamp = `menage.${keyof Menage}` | `logementAAcquerir.${keyof LogementAAcquerir}` | `depart.${keyof Depart}` | `logementPlusGrand.${keyof LogementPlusGrand}` | `locatifs.${number}.${keyof Locatif}` | 'locatifs.prevu';

export type Champ = {
  readonly id: IdChamp;
  readonly onglet: Onglet;
  readonly libelle: string;
  readonly question: string;
  readonly aide: readonly string[];
  readonly precision: string | null;
  readonly suffixe: string;
  readonly type: 'nombre' | 'choix' | 'texte';
  readonly bornes: { readonly min: number; readonly max: number };
  readonly entier: boolean;
  readonly options: readonly Option[];
  readonly essentiel: boolean;
  readonly deduit: boolean;
  readonly valeur: (s: Saisie) => Valeur;
  readonly proposition: (s: Saisie) => Valeur;
  readonly ecrire: (s: Saisie, v: Valeur) => Saisie;
};

type Reglages = Partial<Pick<Champ, 'question' | 'aide' | 'precision' | 'essentiel' | 'proposition' | 'entier' | 'options'>>;

type Cles = keyof Menage | keyof LogementAAcquerir | keyof Depart | keyof LogementPlusGrand | keyof Locatif;

const q = (t: string) => `${t}\u202f?`;

const rien = () => null;
const toujours = (valeur: number | string) => () => valeur;

export const valeurEffective = (s: Saisie, c: Champ): Valeur => c.valeur(s) ?? c.proposition(s);

type Lentille<C extends string> = { readonly id: (cle: C) => IdChamp; readonly onglet: Onglet; readonly lire: (s: Saisie, cle: C) => Valeur; readonly ecrire: (s: Saisie, cle: C, v: Valeur) => Saisie };

export const SANS_BORNES = { min: 0, max: 0 };

const OUI_NON: readonly Option[] = [{ value: OUI, label: 'Oui' }, { value: NON, label: 'Non' }];

function fabrique<C extends Cles>({ id, onglet, lire, ecrire }: Lentille<C>) {
  const champ = (cle: C, type: Champ['type'], libelle: string, suffixe: string, bornes: Champ['bornes'], o: Reglages): Champ => ({
    id: id(cle),
    onglet,
    libelle,
    suffixe,
    type,
    bornes,
    question: libelle,
    aide: [],
    precision: null,
    entier: false,
    options: [],
    essentiel: true,
    proposition: rien,
    ...o,
    deduit: o.proposition !== undefined,
    valeur: (s) => lire(s, cle),
    ecrire: (s, v) => ecrire(s, cle, v),
  });
  return {
    nombre: (cle: C, libelle: string, suffixe: string, min: number, max: number, o: Reglages = {}) => champ(cle, 'nombre', libelle, suffixe, { min, max }, o),
    choix: (cle: C, libelle: string, options: readonly Option[], o: Reglages = {}) => champ(cle, 'choix', libelle, '', SANS_BORNES, { ...o, options }),
    texte: (cle: C, libelle: string, o: Reglages = {}) => champ(cle, 'texte', libelle, '', SANS_BORNES, o),
    ouiNon: (cle: C, libelle: string, o: Reglages = {}) => champ(cle, 'choix', libelle, '', SANS_BORNES, { ...o, options: OUI_NON, proposition: (s) => (lire(s, cle) === null ? NON : null) }),
  };
}

const lentille = <G extends 'menage' | 'logementAAcquerir' | Projet>(groupe: G, onglet: Onglet) =>
  fabrique<keyof Saisie[G] & Cles>({
    id: (cle) => `${groupe}.${cle}` as IdChamp,
    onglet,
    lire: (s, cle) => (s[groupe] as Readonly<Record<string, Valeur>>)[cle] ?? null,
    ecrire: (s, cle, v) => ({ ...s, [groupe]: { ...s[groupe], [cle]: v } }),
  });

const lentilleLocatif = (rang: number) =>
  fabrique<keyof Locatif>({
    id: (cle) => `locatifs.${rang}.${cle}`,
    onglet: 'locatifs',
    lire: (s, cle) => s.locatifs?.[rang]?.[cle] ?? null,
    ecrire: (s, cle, v) => ({ ...s, locatifs: s.locatifs?.map((l, i) => (i === rang ? { ...l, [cle]: v } : l)) ?? null }),
  });

export const ENVELOPPES: Record<Enveloppe, string> = { pea: 'PEA', 'assurance-vie': 'Assurance vie', 'compte-titres': 'Compte-titres' };

export const REGIMES: Record<RegimeFiscal, string> = { 'micro-foncier': 'Nu, micro-foncier', 'reel-foncier': 'Nu, réel', 'micro-bic': 'Meublé, micro-BIC', 'lmnp-reel': 'Meublé, LMNP réel' };

export const AGES_DEPART_A_LA_RETRAITE = { min: 55, max: 70 } as const;
export const DUREES_RETRAITE = { min: 10, max: 40 } as const;

const TRANCHES = ['0', '11', '30', '41', '45'].map((v) => ({ value: v, label: `${v}%` }));

export const BAREME = dernierBareme(BAREMES);

export const MODES: Record<ModeRetraite, string> = { rente: 'Rente', 'capital-preserve': 'Capital préservé' };

const MODE_PROPOSE: ModeRetraite = 'rente';

const PRECISIONS_MODES: Record<ModeRetraite, string> = {
  rente: 'Vous dépensez tous vos placements au cours de la retraite',
  'capital-preserve': 'Vous ne dépensez que les gains au-delà de l’inflation. Une baisse des marchés réduit votre capital',
};

const enOptions = (libelles: Readonly<Record<string, string>>): readonly Option[] => Object.entries(libelles).map(([value, label]) => ({ value, label }));

const estEnveloppe = (v: Valeur): v is Enveloppe => typeof v === 'string' && Object.hasOwn(ENVELOPPES, v);

export const anneesAvantRetraite = (enveloppe: Valeur) => (estEnveloppe(enveloppe) ? delaiAvantRetraite(enveloppe, BAREME) : 1);

export const departALaRetraiteMinimal = (age: number, enveloppe: Valeur, avecDemenagement: boolean) => age + (avecDemenagement ? 1 : 0) + anneesAvantRetraite(enveloppe);

const estMode = (v: Valeur): v is ModeRetraite => typeof v === 'string' && Object.hasOwn(MODES, v);

const precisionMode = ({ menage: { mode } }: Saisie) => {
  const choisi = mode ?? MODE_PROPOSE;
  return estMode(choisi) ? PRECISIONS_MODES[choisi] : null;
};

const ageSaisi = ({ menage: { age } }: Saisie) => (typeof age === 'number' ? age : null);

const peaPropose = (s: Saisie): Valeur => {
  const [age, depart] = [ageSaisi(s), typeof s.menage.departALaRetraite === 'number' ? s.menage.departALaRetraite : AGES_DEPART_A_LA_RETRAITE.max];
  return age === null || depart >= departALaRetraiteMinimal(age, 'pea', demenage(s)) ? 'pea' : null;
};

const departALaRetraitePropose = (s: Saisie): Valeur => {
  const [age, { departALaRetraite }] = [ageSaisi(s), REFERENCES];
  return age === null || departALaRetraite >= departALaRetraiteMinimal(age, s.menage.enveloppe ?? peaPropose(s), demenage(s)) ? departALaRetraite : null;
};

const menage = lentille('menage', 'menage');
const logementAAcquerir = lentille('logementAAcquerir', 'logement');
const depart = lentille('depart', 'logement');
const logementPlusGrand = lentille('logementPlusGrand', 'logement');

export const conditionPea = (avecDemenagement: boolean) => `Un PEA demande au moins ${BAREME.anneesExonerationPea.valeur}\u00a0ans ${avecDemenagement ? 'entre le déménagement et' : 'avant'} la retraite`;

const PRECAUTION_RECOMMANDEE = 'Il est recommandé d’avoir 3 à 6 mois de dépenses courantes de côté.';

const textesPrecaution = (utilisable: boolean): Required<Pick<Reglages, 'aide' | 'precision'>> =>
  utilisable
    ? {
        aide: [PRECAUTION_RECOMMANDEE, 'Cette somme reste sur un livret\u202f: elle n’est pas investie.', 'Si votre épargne ne suffit pas pour un achat, elle complète l’apport du seul montant manquant. Elle est ensuite reconstituée avant tout nouveau placement.'],
        precision: 'Complète un apport insuffisant, puis se reconstitue',
      }
    : { aide: [PRECAUTION_RECOMMANDEE, 'Cette somme reste sur un livret\u202f: elle n’est ni investie, ni utilisée comme apport.'], precision: 'Jamais utilisée comme apport' };

const avecEffet = (s: Saisie, champs: readonly Champ[]) => champs.filter((c) => aUnEffet(s, c.id));

export function champsMenage(s: Saisie): readonly Champ[] {
  const deux = aDeux(s);
  const aidePea = `${conditionPea(demenage(s))}.`;
  return avecEffet(s, [
    menage.choix('personnes', 'Acheteurs', [{ value: '1', label: 'Une personne' }, { value: '2', label: 'Deux personnes' }], { question: q('Combien êtes-vous à acheter') }),
    menage.nombre('age', deux ? 'Âge moyen' : 'Âge', 'ans', 18, 69, { entier: true, question: deux ? q('Quel âge avez-vous en moyenne') : q('Quel âge avez-vous') }),
    menage.nombre('revenu1', deux ? 'Premier revenu avant impôt' : 'Revenu avant impôt', '€/mois', 0, 50000, {
      question: q('Combien gagnez-vous par mois, net avant impôt'),
      aide: ['Le « net à payer avant impôt sur le revenu » de votre fiche de paie, avant le prélèvement à la source.', 'C’est le montant que les banques retiennent pour calculer votre taux d’endettement.'],
    }),
    menage.nombre('revenu2', 'Second revenu avant impôt', '€/mois', 0, 50000, { question: q('Et la deuxième personne, net avant impôt') }),
    menage.choix('tranche', 'Tranche d’imposition', TRANCHES, { question: q('Quelle est votre tranche marginale d’imposition'), aide: ['Elle figure sur votre avis d’impôt. Elle sert à calculer l’impôt sur les loyers et les placements.'] }),
    menage.nombre('epargne', 'Épargne', '€', 0, 5000000, { question: q('Combien avez-vous d’épargne'), aide: ['Tous vos livrets et placements, épargne de précaution comprise.'] }),
    menage.nombre('precaution', 'Épargne de précaution', '€', 0, 1000000, {
      question: q('Quelle épargne de précaution gardez-vous'),
      ...textesPrecaution(epargnePrecautionUtilisable(s)),
    }),
    menage.ouiNon('epargnePrecautionUtilisable', 'Utiliser l’épargne de précaution si l’apport ne suffit pas', { precision: 'Peut avancer un achat, mais réduit souvent le patrimoine final' }),
    menage.nombre('budget', 'Budget logement et épargne', '€/mois', 0, 100000, { question: q('Combien pouvez-vous consacrer chaque mois au logement et à l’épargne'), aide: ['Loyer ou mensualité, charges et épargne compris.'] }),
    menage.nombre('pension', 'Pension de retraite', '€/mois', 0, 30000, {
      question: deux ? q('Quelles pensions de retraite toucherez-vous par mois, à deux') : q('Quelle pension de retraite toucherez-vous par mois'),
      aide: [
        'Après impôt.',
        'En euros constants\u202f: au pouvoir d’achat d’aujourd’hui, sans ajouter l’inflation.',
        'Avant de payer le logement et les frais courants. Le simulateur déduit lui-même le coût du logement.',
        'Votre estimation est sur info-retraite.fr.',
      ],
    }),
    menage.nombre('departALaRetraite', 'Départ à la retraite', 'ans', AGES_DEPART_A_LA_RETRAITE.min, AGES_DEPART_A_LA_RETRAITE.max, {
      essentiel: false,
      entier: true,
      question: q(deux ? 'À quel âge moyen partirez-vous à la retraite' : 'À quel âge partirez-vous à la retraite'),
      aide: [
        ...(departALaRetraitePropose(s) === null ? [`L’âge légal, ${REFERENCES.departALaRetraite}\u00a0ans, est trop proche de votre âge pour être proposé${demenage(s) ? ' avec un déménagement' : ''}.`] : []),
        aidePea,
      ],
      proposition: departALaRetraitePropose,
    }),
    menage.nombre('duree', 'Durée de la retraite', 'ans', DUREES_RETRAITE.min, DUREES_RETRAITE.max, { essentiel: false, entier: true, proposition: toujours(REFERENCES.dureeRetraite) }),
    menage.choix('mode', 'Revenu du patrimoine', enOptions(MODES), { essentiel: false, precision: precisionMode(s), proposition: toujours(MODE_PROPOSE) }),
    menage.choix('enveloppe', 'Placement boursier', enOptions(ENVELOPPES), { essentiel: false, question: q('Où placez-vous votre épargne en bourse'), aide: [aidePea], precision: `PEA exonéré d’impôt après ${BAREME.anneesExonerationPea.valeur}\u00a0ans`, proposition: peaPropose }),
  ]);
}

export function champMenage(s: Saisie, cle: keyof Menage): Champ {
  const c = champsMenage(s).find((x) => x.id === `menage.${cle}`);
  if (!c) throw new Error(`champ absent\u202f: menage.${cle}`);
  return c;
}

const OPTIONS_VILLES = Object.keys(VILLES).map((v) => ({ value: v, label: v }));

type LogementSaisi = { readonly ville: Valeur; readonly surface: Valeur };
type LireBien = (s: Saisie) => LogementSaisi;

const SURFACES = { min: 9, max: 400 } as const;
const SURFACES_PLUS_GRAND = { min: SURFACES.min, max: 500 } as const;

const surfaceDe = ({ surface }: LogementSaisi) => (typeof surface === 'number' && surface >= SURFACES_PLUS_GRAND.min && surface <= SURFACES_PLUS_GRAND.max ? surface : null);

const auM2 = (bien: LireBien, mesure: (ville: VilleType) => number, arrondi: number) => (s: Saisie): Valeur => {
  const { ville } = bien(s);
  const surface = surfaceDe(bien(s));
  const type = typeof ville === 'string' ? VILLES[ville] : undefined;
  return type === undefined || surface === null ? null : Math.round((mesure(type) * surface) / arrondi) * arrondi;
};

const parM2 = (bien: LireBien, reference: number) => (s: Saisie) => {
  const surface = surfaceDe(bien(s));
  return surface !== null ? Math.round((reference * surface) / 10) * 10 : null;
};

const logementAAcquerirDe: LireBien = (s) => s.logementAAcquerir;

const departDe: LireBien = (s) => ({ ville: s.depart.ville, surface: s.depart.surface ?? s.logementAAcquerir.surface });

const logementPlusGrandDe: LireBien = (s) => ({ ville: s.logementAAcquerir.ville, surface: s.logementPlusGrand.surface ?? s.logementAAcquerir.surface });

const locatifDe =
  (rang: number): LireBien =>
  (s) =>
    s.locatifs?.[rang] ?? { ville: null, surface: null };

const nombreEffectif = (s: Saisie, c: Champ) => {
  const v = valeurEffective(s, c);
  return typeof v === 'number' ? v : null;
};

const tousNombres = <C extends string>(valeurs: Readonly<Record<C, Valeur>>) => (Object.values(valeurs).every((v) => typeof v === 'number') ? (valeurs as Readonly<Record<C, number>>) : null);

const SANS_MAJORATION = Infinity;

const coutSansGarantie = (s: Saisie, prix: Champ, formalites: Champ) => {
  const [p, f] = [nombreEffectif(s, prix), nombreEffectif(s, formalites)];
  return p === null || f === null ? null : Math.floor(coutAchat({ prix: p, fraisFormalites: f, fraisGarantie: 0, locatif: false, annee: SANS_MAJORATION }, BAREME));
};

const fraisNotaireAchatImmediat = (s: Saisie, prix: Champ, formalites: Champ, locatif: boolean) => {
  const [p, f] = [nombreEffectif(s, prix), nombreEffectif(s, formalites)];
  return p === null || f === null ? null : coutAchat({ prix: p, fraisFormalites: f, fraisGarantie: 0, locatif, annee: BAREME.majorationDepartementale.derniereAnnee }, BAREME) - p;
};

const garantiePour = (resteAFinancer: number) => Math.round(fraisDeGarantie(REGLE_GARANTIE, resteAFinancer) / 10) * 10;

const AVANCE: Reglages = { essentiel: false };

type Atelier<C extends Cles> = Pick<ReturnType<typeof fabrique<C>>, 'nombre'>;

type BienLoue = { readonly loyer: Champ; readonly mobilier: (s: Saisie) => Valeur; readonly mobilierFacultatif: (s: Saisie) => boolean };

function champsPret(a: Atelier<'apport' | 'taux' | 'dureePret' | 'assurance' | 'garantie' | 'formalites'>, prix: Champ, loue: BienLoue | null) {
  const formalites = a.nombre('formalites', 'Formalités du notaire', '€', 0, 20000, { ...AVANCE, proposition: toujours(REFERENCES.formalites) });
  const garantieAvec = (s: Saisie, resteAFinancer: number) => {
    const saisie = garantie.valeur(s);
    if (typeof saisie === 'number') return saisie;
    return resteAFinancer <= 0 ? 0 : garantiePour(resteAFinancer);
  };
  const estFinancable = (s: Saisie, cout: number, somme: number) => {
    const lus = tousNombres({
      montant: nombreEffectif(s, prix),
      fraisNotaire: fraisNotaireAchatImmediat(s, prix, formalites, loue !== null),
      tauxPret: nombreEffectif(s, taux),
      annees: nombreEffectif(s, duree),
      tauxAssurance: nombreEffectif(s, assurance),
      loyerMensuel: loue ? nombreEffectif(s, loue.loyer) : 0,
      revenu1: s.menage.revenu1,
      revenu2: aDeux(s) ? s.menage.revenu2 : 0,
    });
    if (lus === null) return true;
    const pret = { tauxAnnuel: lus.tauxPret / 100, dureeMois: 12 * lus.annees, assurances: [{ taux: lus.tauxAssurance / 100, quotite: 1 }] };
    const garantiePayee = garantieFixe(garantieAvec(s, cout - somme));
    const financement = financer({ pret, prix: lus.montant, fraisNotaire: lus.fraisNotaire, garantie: garantiePayee, apport: somme, epargneUtilisable: somme, revenusMensuels: lus.revenu1 + lus.revenu2, loyerMensuel: lus.loyerMensuel, encours: SANS_ENCOURS }, BAREME);
    return !('raison' in financement);
  };
  const apportCouvrantLesFrais = (s: Saisie, cout: number) => {
    const [p, notaire] = [nombreEffectif(s, prix), fraisNotaireAchatImmediat(s, prix, formalites, loue !== null)];
    if (p === null || notaire === null) return 0;
    const couvrir = (somme: number) => notaire + garantieAvec(s, cout - somme);
    const premier = couvrir(notaire + fraisMaxDeGarantie(REGLE_GARANTIE, p));
    return Math.ceil(Math.max(premier, couvrir(premier)));
  };
  const apport: Champ = a.nombre('apport', 'Apport', '€', 0, 10000000, {
    proposition: (s) => {
      const { epargne, precaution } = s.menage;
      const cout = coutSansGarantie(s, prix, formalites);
      if (typeof epargne !== 'number' || typeof precaution !== 'number' || precaution > epargne || cout === null) return null;
      const mobilier = loue?.mobilier(s) ?? 0;
      if (typeof mobilier !== 'number') return null;
      const apresMobilier = (reserve: number) => {
        const disponible = Math.max(0, epargne - precaution - reserve);
        if (!epargnePrecautionUtilisable(s)) return Math.min(cout, disponible);
        return Math.min(cout, Math.max(disponible, Math.min(epargne - reserve, apportCouvrantLesFrais(s, cout))));
      };
      const propose = apresMobilier(mobilier);
      return loue?.mobilierFacultatif(s) && !estFinancable(s, cout, propose) ? apresMobilier(0) : propose;
    },
  });
  const garantie: Champ = a.nombre('garantie', 'Frais de garantie', '€', 0, 200000, {
    ...AVANCE,
    precision: 'Pour un achat dès maintenant, recalculés pour un achat différé',
    proposition: (s) => {
      const [cout, a0] = [coutSansGarantie(s, prix, formalites), nombreEffectif(s, apport)];
      if (cout === null || a0 === null) return null;
      return a0 >= cout ? 0 : garantiePour(cout - a0);
    },
  });
  const taux = a.nombre('taux', 'Taux du prêt', '%/an', 0, 15, { ...AVANCE, proposition: toujours(REFERENCES.tauxPret) });
  const duree = a.nombre('dureePret', 'Durée du prêt', 'ans', 5, 25, { ...AVANCE, entier: true, proposition: toujours(REFERENCES.dureePret) });
  const assurance = a.nombre('assurance', 'Assurance emprunteur', '%/an', 0, 2, { ...AVANCE, proposition: toujours(REFERENCES.assuranceEmprunteur) });
  return { apport, taux, pret: [taux, duree, assurance, garantie, formalites] };
}

const champSurface = (a: Atelier<'surface'>, question: string, { bornes = SURFACES, aide = [] }: Partial<Pick<Champ, 'bornes' | 'aide'>> = {}) => a.nombre('surface', 'Surface', 'm²', bornes.min, bornes.max, { question: q(question), aide });
const champPrix = (a: Atelier<'prix'>, bien: LireBien) => a.nombre('prix', 'Prix d’achat', '€', 10000, 10000000, { proposition: auM2(bien, (v) => v.prixM2, 1000) });
const champLoyer = (a: Atelier<'loyer'>, bien: LireBien, libelle: string) => a.nombre('loyer', libelle, '€/mois', 50, 30000, { precision: 'Hors charges', proposition: auM2(bien, (v) => v.loyerM2, 10) });
const champTaxe = (a: Atelier<'taxe'>, bien: LireBien) => a.nombre('taxe', 'Taxe foncière', '€/an', 0, 50000, { ...AVANCE, precision: 'Total de l’avis, ordures ménagères comprises', proposition: auM2(bien, (v) => v.taxeM2 + v.orduresM2, 10) });
const champCopropriete = (a: Atelier<'copropriete'>, bien: LireBien) => a.nombre('copropriete', 'Copropriété', '€/an', 0, 50000, { ...AVANCE, proposition: parM2(bien, REFERENCES.coproprieteM2) });
const champEntretien = (a: Atelier<'entretien'>, bien: LireBien, reference: number) => a.nombre('entretien', 'Entretien', '€/an', 0, 50000, { ...AVANCE, precision: 'Petits travaux', proposition: parM2(bien, reference) });

const chargesProposees = (bien: LireBien) => (s: Saisie) => {
  const surface = surfaceDe(bien(s));
  const [charges, assurance] = [REFERENCES.chargesLocataireM2, REFERENCES.assuranceLocataire];
  return surface !== null ? Math.round((charges * surface + assurance) / 12) : null;
};

const champsLogement = (a: Atelier<'charges' | 'taxe' | 'copropriete' | 'entretien' | 'assuranceHabitation'>, bien: LireBien): readonly Champ[] => [
  a.nombre('charges', 'Charges du locataire', '€/mois', 0, 5000, { ...AVANCE, precision: 'Charges locatives et assurance habitation', proposition: chargesProposees(bien) }),
  champTaxe(a, bien),
  champCopropriete(a, bien),
  champEntretien(a, bien, REFERENCES.entretienM2),
  a.nombre('assuranceHabitation', 'Assurance habitation', '€/an', 0, 10000, { ...AVANCE, proposition: toujours(REFERENCES.assuranceProprietaire) }),
];

function champsMiseEnLocation(a: Atelier<'copropriete' | 'recuperables' | 'assuranceBailleur' | 'relocation' | 'bail'>, bien: LireBien) {
  const copropriete = champCopropriete(a, bien);
  const auPlusLaCopropriete = (s: Saisie) => {
    const [charges, plafond] = [parM2(bien, REFERENCES.chargesLocataireM2)(s), nombreEffectif(s, copropriete)];
    return charges === null || plafond === null ? null : Math.min(charges, plafond);
  };
  const recuperables = a.nombre('recuperables', 'Charges récupérables', '€/an', 0, 50000, { ...AVANCE, precision: 'Au plus la copropriété', proposition: auPlusLaCopropriete });
  const champs = [
    recuperables,
    a.nombre('assuranceBailleur', 'Assurance du bailleur', '€/an', 0, 10000, { ...AVANCE, proposition: toujours(REFERENCES.assuranceBailleur) }),
    a.nombre('relocation', 'Frais à chaque locataire', '€', 0, 20000, { ...AVANCE, proposition: parM2(bien, REFERENCES.relocationM2) }),
    a.nombre('bail', 'Durée d’un bail', 'ans', 1, 30, { ...AVANCE, entier: true, proposition: toujours(DUREE_BAIL) }),
  ];
  return { recuperables, champs };
}

const ATTENTE_ANNEES = 3;

const PRIX_A_ACQUERIR = champPrix(logementAAcquerir, logementAAcquerirDe);

export function champsLogementAAcquerir(s: Saisie): readonly Champ[] {
  const prix = PRIX_A_ACQUERIR;
  const { apport, taux, pret } = champsPret(logementAAcquerir, prix, null);
  return avecEffet(s, [
    logementAAcquerir.choix('ville', 'Ville type', OPTIONS_VILLES, {
      question: q('Dans quelle ville voulez-vous acheter'),
      aide: ['Le logement à acquérir est comparé à la location du même logement.', 'Un déménagement prévu plus tard se décrit à part.'],
    }),
    champSurface(logementAAcquerir, 'Quelle surface vous faut-il'),
    prix,
    champLoyer(logementAAcquerir, logementAAcquerirDe, 'Loyer du même logement'),
    apport,
    ...champsLogement(logementAAcquerir, logementAAcquerirDe),
    ...pret,
    logementAAcquerir.nombre('attente', 'Attente avant un achat différé', 'ans', 1, 40, { ...AVANCE, entier: true, proposition: toujours(ATTENTE_ANNEES) }),
    logementAAcquerir.nombre('tauxFutur', 'Taux d’un achat différé', '%/an', 0, 15, {
      ...AVANCE,
      proposition: (x) => nombreEffectif(x, taux),
    }),
    ...champsMiseEnLocation(logementAAcquerir, logementAAcquerirDe).champs,
  ]);
}

const surfaceInchangee = (s: Saisie, c: Champ, si: (s: Saisie) => boolean | null): Champ => ({
  ...c,
  deduit: si(s) !== false,
  proposition: (x) => {
    const { surface } = x.logementAAcquerir;
    return c.valeur(x) !== null || surface === null || refus(c, surface) !== null || !si(x) ? null : surface;
  },
});

function champAge(s: Saisie, a: Atelier<'age'>, libelle: string, question: string) {
  const [retraite, enveloppe] = [champMenage(s, 'departALaRetraite'), champMenage(s, 'enveloppe')];
  const ageMaximal = (x: Saisie) => {
    const d = nombreEffectif(x, retraite);
    const limite = d === null ? null : d - anneesAvantRetraite(valeurEffective(x, enveloppe));
    const age = ageSaisi(x);
    return limite === null || (age !== null && limite <= age) ? null : limite;
  };
  const limite = ageMaximal(s);
  return a.nombre('age', libelle, 'ans', 19, 69, {
    entier: true,
    question: q(question),
    aide: limite === null ? [] : [`Au plus tard à ${limite}\u00a0ans, pour un départ à la retraite à ${nombreEffectif(s, retraite)}\u00a0ans.`],
    proposition: ageMaximal,
  });
}

const villeChangee = ({ depart: { ville }, logementAAcquerir: avant }: Saisie) => (ville === null || avant.ville === null ? null : ville !== avant.ville);

export function champsDepart(s: Saisie): readonly Champ[] {
  return avecEffet(s, [
    depart.ouiNon('prevu', 'Départ prévu', { precision: 'Vivre dans une autre ville, à tout âge' }),
    champAge(s, depart, 'Âge au départ', aDeux(s) ? 'À quel âge moyen partirez-vous vivre ailleurs' : 'À quel âge partirez-vous vivre ailleurs'),
    depart.choix('ville', 'Ville', OPTIONS_VILLES, { question: q('Dans quelle ville habiterez-vous ensuite') }),
    surfaceInchangee(s, champSurface(depart, 'Quelle surface vous faudra-t-il'), villeChangee),
    champPrix(depart, departDe),
    champLoyer(depart, departDe, 'Loyer du même logement'),
    ...champsLogement(depart, departDe),
  ]);
}

function prixSaisiPlusCher(s: Saisie): boolean | null {
  const [avant, apres] = [nombreEffectif(s, PRIX_A_ACQUERIR), s.logementPlusGrand.prix];
  if (apres === null) return false;
  return avant === null || typeof apres !== 'number' ? null : apres > avant;
}

export function champsLogementPlusGrand(s: Saisie): readonly Champ[] {
  return avecEffet(s, [
    logementPlusGrand.ouiNon('prevu', 'Logement plus grand prévu', { precision: 'Plus grand ou plus cher, dans la même ville' }),
    champAge(s, logementPlusGrand, 'Âge au déménagement', aDeux(s) ? 'À quel âge moyen prendrez-vous un logement plus grand' : 'À quel âge prendrez-vous un logement plus grand'),
    surfaceInchangee(s, champSurface(logementPlusGrand, 'Quelle surface vous faudra-t-il', { bornes: SURFACES_PLUS_GRAND, aide: ['Dans la même ville que le logement à acquérir.'] }), prixSaisiPlusCher),
    champPrix(logementPlusGrand, logementPlusGrandDe),
    champLoyer(logementPlusGrand, logementPlusGrandDe, 'Loyer du même logement'),
    ...champsLogement(logementPlusGrand, logementPlusGrandDe),
  ]);
}

const OPTIONS_REGIMES = [{ value: REGIME_AUTOMATIQUE, label: 'Automatique' }, ...REGIMES_FISCAUX.map((r) => ({ value: r, label: REGIMES[r] }))];

const cfeProposee = (bien: LireBien, loyer: Champ, recuperables: Champ) => (s: Saisie): Valeur => {
  const { ville } = bien(s);
  const montants = typeof ville === 'string' ? VILLES[ville]?.cfe : undefined;
  const [l, r] = [nombreEffectif(s, loyer), nombreEffectif(s, recuperables)];
  const { vacance } = s.marche;
  if (!montants || l === null || r === null || typeof vacance !== 'number') return null;
  const recettes = (12 * l + r) * (1 - vacance);
  return montants[RECETTES_CFE.findIndex((plafond) => recettes <= plafond)] ?? null;
};

function nomsLocatifs(s: Saisie): readonly string[] {
  const pris = new Set(biensLocatifs(s).flatMap(({ nom }) => (nom === null ? [] : [String(nom).trim()])));
  return biensLocatifs(s).map(({ nom }, i) => {
    if (nom !== null) return String(nom).trim();
    let n = i + 1;
    while (pris.has(`Bien locatif ${n}`)) n++;
    pris.add(`Bien locatif ${n}`);
    return `Bien locatif ${n}`;
  });
}

export const nomLocatif = (s: Saisie, rang: number) => nomsLocatifs(s)[rang] ?? `Bien locatif ${rang + 1}`;

export function champsLocatif(s: Saisie, rang: number): readonly Champ[] {
  const a = lentilleLocatif(rang);
  const bien = locatifDe(rang);
  const prix = champPrix(a, bien);
  const loyer = champLoyer(a, bien, 'Loyer perçu');
  const { apport, pret } = champsPret(a, prix, { loyer, mobilier: (x) => (peutEtreMeuble(x, rang) ? x.marche.mobilier : 0), mobilierFacultatif: (x) => regimeAutomatique(x, rang) });
  const { recuperables, champs: miseEnLocation } = champsMiseEnLocation(a, bien);
  return avecEffet(s, [
    a.texte('nom', 'Nom', { proposition: (x) => (x.locatifs?.[rang]?.nom === null ? nomLocatif(x, rang) : null) }),
    a.choix('ville', 'Ville type', OPTIONS_VILLES, {
      question: q('Dans quelle ville achèteriez-vous le bien à louer'),
      aide: [...(biensLocatifs(s).length > 1 ? [`Cet écran porte sur « ${nomLocatif(s, rang)} ».`] : []), 'Le reste du bien se modifie dans la Saisie, où vous pouvez en ajouter d’autres.'],
    }),
    champSurface(a, 'Quelle surface aurait-il'),
    prix,
    loyer,
    apport,
    a.choix('regime', 'Régime fiscal', OPTIONS_REGIMES, { proposition: toujours(REGIME_AUTOMATIQUE), precision: 'Automatique\u202f: le plus avantageux par scénario' }),
    champTaxe(a, bien),
    a.nombre('cfe', 'Cotisation foncière (CFE)', '€/an', 0, 50000, {
      ...AVANCE,
      question: q('Quelle cotisation foncière (CFE) paieriez-vous par an pour ce bien'),
      aide: ['Ses loyers dépassent les recettes pour lesquelles une valeur est proposée.', 'Seule la location meublée la doit\u202f: le régime fiscal se choisit dans la Saisie.'],
      proposition: cfeProposee(bien, loyer, recuperables),
    }),
    champCopropriete(a, bien),
    champEntretien(a, bien, REFERENCES.entretienBailleurM2),
    ...pret,
    ...miseEnLocation,
    a.nombre('terrain', 'Part du terrain', '%', 0, 90, { ...AVANCE, precision: 'Pas d’amortissement pour le terrain', proposition: toujours(REFERENCES.terrain) }),
  ]);
}

const reponseLocatifs = fabrique<'prevu'>({
  id: (cle) => `locatifs.${cle}`,
  onglet: 'locatifs',
  lire: ({ locatifs }) => (locatifs === null ? null : locatifs.length > 0 ? OUI : NON),
  ecrire: (s, _, v) => {
    if (v !== OUI) return { ...s, locatifs: v === NON ? [] : null };
    return biensLocatifs(s).length > 0 ? s : ajouterLocatif(s);
  },
});

export const LOCATIF_PREVU = reponseLocatifs.ouiNon('prevu', 'Bien locatif prévu', { question: q('Envisagez-vous d’acheter un bien pour le louer') });

export const champsDe = (s: Saisie): readonly Champ[] => [...champsMenage(s), ...champsLogementAAcquerir(s), ...champsDepart(s), ...champsLogementPlusGrand(s), ...biensLocatifs(s).flatMap((_, i) => champsLocatif(s, i))];
