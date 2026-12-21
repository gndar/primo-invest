import { anneesAvantRetraite as delaiAvantRetraite, BAREMES, coutAchat, dernierBareme, REGIMES_FISCAUX, REGIMES_MEUBLES, type Enveloppe, type ModeRetraite, type RegimeFiscal, type ValeurSourcee } from '../moteur/simuler';
import { euros, nombreExact, taux as pourcent } from '../format';
import { refus } from './controle';
import { DUREE_BAIL, REFERENCES, type Reference } from './references';
import type { Locatif, Menage, Residence, Saisie, Suivante, Valeur } from './saisie';
import { RECETTES_CFE, VILLES } from './villes';

export type Onglet = 'menage' | 'residence' | 'locatifs' | 'marche';

export type Proposition = { readonly valeur: number | string; readonly origine: string; readonly sources: readonly ValeurSourcee[] };

export type Option = { readonly value: string; readonly label: string };

export type IdChamp = `menage.${keyof Menage}` | `residence.${keyof Residence}` | `suivante.${keyof Suivante}` | `locatifs.${number}.${keyof Locatif}`;

export type Champ = {
  readonly id: IdChamp;
  readonly onglet: Onglet;
  readonly libelle: string;
  readonly question: string;
  readonly aide: readonly string[];
  readonly suffixe: string;
  readonly type: 'nombre' | 'choix' | 'texte';
  readonly bornes: { readonly min: number; readonly max: number };
  readonly entier: boolean;
  readonly options: readonly Option[];
  readonly essentiel: boolean;
  readonly deduit: boolean;
  readonly valeur: (s: Saisie) => Valeur;
  readonly proposition: (s: Saisie) => Proposition | null;
  readonly ecrire: (s: Saisie, v: Valeur) => Saisie;
};

type Reglages = Partial<Pick<Champ, 'question' | 'aide' | 'essentiel' | 'proposition' | 'entier' | 'options'>>;

type Cles = keyof Menage | keyof Residence | keyof Suivante | keyof Locatif;

const q = (t: string) => `${t}\u202f?`;

const rien = () => null;
const convenue = (valeur: number | string, origine = 'Convention du simulateur') => (): Proposition => ({ valeur, origine, sources: [] });
const sourcee = (r: Reference) => (): Proposition => ({ valeur: r.valeur, origine: r.libelle, sources: [r] });

export const valeurEffective = (s: Saisie, c: Champ): Valeur => c.valeur(s) ?? c.proposition(s)?.valeur ?? null;

type Lentille<C extends string> = { readonly id: (cle: C) => IdChamp; readonly onglet: Onglet; readonly lire: (s: Saisie, cle: C) => Valeur; readonly ecrire: (s: Saisie, cle: C, v: Valeur) => Saisie };

const SANS_BORNES = { min: 0, max: 0 };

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
  };
}

const lentille = <G extends 'menage' | 'residence' | 'suivante'>(groupe: G, onglet: Onglet) =>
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
    lire: (s, cle) => s.locatifs[rang]?.[cle] ?? null,
    ecrire: (s, cle, v) => ({ ...s, locatifs: s.locatifs.map((l, i) => (i === rang ? { ...l, [cle]: v } : l)) }),
  });

export const ENVELOPPES: Record<Enveloppe, string> = { pea: 'PEA', 'assurance-vie': 'Assurance vie', 'compte-titres': 'Compte-titres' };

export const REGIMES: Record<RegimeFiscal, string> = { 'micro-foncier': 'Nu, micro-foncier', 'reel-foncier': 'Nu, réel', 'micro-bic': 'Meublé, micro-BIC', 'lmnp-reel': 'Meublé, LMNP réel' };

export const REGIME_AUTOMATIQUE = 'automatique';

export const AGES_DEPART = { min: 55, max: 70 } as const;
export const DUREES_RETRAITE = { min: 10, max: 40 } as const;

const TRANCHES = ['0', '11', '30', '41', '45'].map((v) => ({ value: v, label: `${v}%` }));

export const BAREME = dernierBareme(BAREMES);

export const MODES: Record<ModeRetraite, string> = { rente: 'Rente', 'capital-preserve': 'Capital préservé' };

const enOptions = (libelles: Readonly<Record<string, string>>): readonly Option[] => Object.entries(libelles).map(([value, label]) => ({ value, label }));

const estEnveloppe = (v: Valeur): v is Enveloppe => typeof v === 'string' && Object.hasOwn(ENVELOPPES, v);

export const anneesAvantRetraite = (enveloppe: Valeur) => (estEnveloppe(enveloppe) ? delaiAvantRetraite(enveloppe, BAREME) : 1);

const ageSaisi = ({ menage: { age } }: Saisie) => (typeof age === 'number' ? age : null);

const peaPropose = (s: Saisie): Proposition | null => {
  const [age, depart] = [ageSaisi(s), typeof s.menage.depart === 'number' ? s.menage.depart : AGES_DEPART.max];
  return age === null || depart >= age + anneesAvantRetraite('pea') ? { valeur: 'pea', origine: 'Exonéré d’impôt après 5 ans', sources: [] } : null;
};

const departPropose = (s: Saisie): Proposition | null => {
  const [age, { depart }] = [ageSaisi(s), REFERENCES];
  const avance = anneesAvantRetraite(s.menage.enveloppe ?? peaPropose(s)?.valeur ?? null);
  return age === null || depart.valeur >= age + avance ? { valeur: depart.valeur, origine: depart.libelle, sources: [depart] } : null;
};

const menage = lentille('menage', 'menage');
const residence = lentille('residence', 'residence');
const suivante = lentille('suivante', 'residence');

const AIDE_PEA = `Un PEA demande au moins ${BAREME.anneesExonerationPea.valeur}\u00a0ans avant la retraite.`;
const NET_IMPOSABLE = 'avant le prélèvement à la source.';

export function champsMenage(s: Saisie): readonly Champ[] {
  const deux = s.menage.personnes === '2';
  return [
    menage.choix('personnes', 'Personnes', [{ value: '1', label: 'Une personne' }, { value: '2', label: 'Deux personnes' }], { question: q('Combien êtes-vous à acheter') }),
    menage.nombre('age', deux ? 'Âge moyen' : 'Âge', 'ans', 18, 69, { entier: true, question: deux ? q('Quel âge avez-vous en moyenne') : q('Quel âge avez-vous') }),
    menage.nombre('revenu1', deux ? 'Premier revenu avant impôt' : 'Revenu avant impôt', '€/mois', 0, 50000, {
      question: q('Combien gagnez-vous par mois, net avant impôt'),
      aide: [`Le « net à payer avant impôt sur le revenu » de votre fiche de paie, ${NET_IMPOSABLE}`, 'C’est le montant que les banques retiennent pour calculer votre taux d’endettement.'],
    }),
    ...(deux
      ? [menage.nombre('revenu2', 'Second revenu avant impôt', '€/mois', 0, 50000, { question: q('Et la deuxième personne, net avant impôt'), aide: [`Le « net à payer avant impôt sur le revenu » de sa fiche de paie, ${NET_IMPOSABLE}`] })]
      : []),
    menage.choix('tranche', 'Tranche d’imposition', TRANCHES, { question: q('Quelle est votre tranche marginale d’imposition'), aide: ['Elle figure sur votre avis d’impôt. Elle sert à calculer l’impôt sur les loyers et les placements.'] }),
    menage.nombre('epargne', 'Épargne', '€', 0, 5000000, { question: q('Combien avez-vous d’épargne'), aide: ['Tous vos livrets et placements, épargne de précaution comprise.'] }),
    menage.nombre('precaution', 'Épargne de précaution', '€', 0, 1000000, {
      question: q('Quelle épargne de précaution gardez-vous'),
      aide: ['Il est recommandé d’avoir 3 à 6 mois de dépenses courantes de côté.', 'Cette somme reste sur un livret\u202f: elle n’est ni investie, ni utilisée comme apport.'],
    }),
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
    menage.nombre('depart', 'Départ à la retraite', 'ans', AGES_DEPART.min, AGES_DEPART.max, {
      essentiel: false,
      entier: true,
      question: q(deux ? 'À quel âge moyen partirez-vous à la retraite' : 'À quel âge partirez-vous à la retraite'),
      aide: [`L’âge légal, ${REFERENCES.depart.valeur}\u00a0ans, est trop proche de votre âge pour être proposé.`, AIDE_PEA],
      proposition: departPropose,
    }),
    menage.nombre('duree', 'Durée de la retraite', 'ans', DUREES_RETRAITE.min, DUREES_RETRAITE.max, { essentiel: false, entier: true, proposition: sourcee(REFERENCES.dureeRetraite) }),
    menage.choix('mode', 'Revenu du patrimoine', enOptions(MODES), { essentiel: false, proposition: convenue('rente') }),
    menage.choix('enveloppe', 'Placement boursier', enOptions(ENVELOPPES), { essentiel: false, question: q('Où placez-vous votre épargne en bourse'), aide: [AIDE_PEA], proposition: peaPropose }),
  ];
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

const surfaceDe = ({ surface }: LogementSaisi) => (typeof surface === 'number' && surface >= SURFACES.min && surface <= SURFACES.max ? surface : null);

const auM2 = (bien: LireBien, mesure: 'prixM2' | 'loyerM2' | 'taxeM2', arrondi: number) => (s: Saisie): Proposition | null => {
  const { ville } = bien(s);
  const surface = surfaceDe(bien(s));
  const reference = typeof ville === 'string' ? VILLES[ville]?.[mesure] : undefined;
  if (!reference || surface === null) return null;
  return { valeur: Math.round((reference.valeur * surface) / arrondi) * arrondi, origine: `${ville}, ${nombreExact(reference.valeur)}€/m², ${reference.precision}`, sources: [reference] };
};

const parM2 = (bien: LireBien, reference: Reference) => (s: Saisie): Proposition | null => {
  const surface = surfaceDe(bien(s));
  return surface !== null ? { valeur: Math.round((reference.valeur * surface) / 10) * 10, origine: `${reference.libelle}, ${nombreExact(reference.valeur)}€/m²`, sources: [reference] } : null;
};

const residenceDe: LireBien = (s) => s.residence;

const suivanteDe: LireBien = (s) => ({ ville: s.suivante.ville ?? s.residence.ville, surface: s.suivante.surface ?? s.residence.surface });

const locatifDe =
  (rang: number): LireBien =>
  (s) =>
    s.locatifs[rang] ?? { ville: null, surface: null };

export const demenage = (s: Saisie) => {
  const [avant, apres] = [residenceDe(s), suivanteDe(s)];
  return (['ville', 'surface'] as const).some((c) => avant[c] !== null && apres[c] !== null && avant[c] !== apres[c]);
};

export const peutEtreMeuble = ({ regime }: Locatif) => regime === null || regime === REGIME_AUTOMATIQUE || REGIMES_MEUBLES.includes(regime as RegimeFiscal);

const nombreEffectif = (s: Saisie, c: Champ) => {
  const v = valeurEffective(s, c);
  return typeof v === 'number' ? v : null;
};

const SANS_MAJORATION = Infinity;

const coutSansGarantie = (s: Saisie, prix: Champ, formalites: Champ) => {
  const [p, f] = [nombreEffectif(s, prix), nombreEffectif(s, formalites)];
  return p === null || f === null ? null : Math.floor(coutAchat({ prix: p, fraisFormalites: f, fraisGarantie: 0, locatif: false, annee: SANS_MAJORATION }, BAREME));
};

const AVANCE: Reglages = { essentiel: false };

type Atelier<C extends Cles> = Pick<ReturnType<typeof fabrique<C>>, 'nombre'>;

function champsPret(a: Atelier<'apport' | 'taux' | 'dureePret' | 'assurance' | 'garantie' | 'formalites'>, prix: Champ, mobilier: (s: Saisie) => Valeur) {
  const formalites = a.nombre('formalites', 'Formalités du notaire', '€', 0, 20000, { ...AVANCE, proposition: sourcee(REFERENCES.formalites) });
  const apport: Champ = a.nombre('apport', 'Apport', '€', 0, 10000000, {
    proposition: (s) => {
      const { epargne, precaution } = s.menage;
      const cout = coutSansGarantie(s, prix, formalites);
      if (typeof epargne !== 'number' || typeof precaution !== 'number' || precaution > epargne || cout === null) return null;
      const meubles = mobilier(s);
      if (typeof meubles !== 'number') return null;
      const disponible = Math.max(0, epargne - precaution - meubles);
      if (disponible >= cout) return { valeur: cout, origine: 'Achat sans emprunt', sources: [] };
      return { valeur: disponible, origine: meubles > 0 ? 'Épargne moins précaution et mobilier' : 'Épargne moins précaution', sources: [] };
    },
  });
  const garantie = a.nombre('garantie', 'Frais de garantie', '€', 0, 200000, {
    ...AVANCE,
    proposition: (s) => {
      const [cout, a0] = [coutSansGarantie(s, prix, formalites), nombreEffectif(s, apport)];
      if (cout === null || a0 === null) return null;
      if (a0 >= cout) return { valeur: 0, origine: 'Achat sans emprunt', sources: [] };
      const { garantieFixe, garantieTaux } = REFERENCES;
      const frais = (garantieFixe.valeur + garantieTaux.valeur * (cout - a0)) / (1 - garantieTaux.valeur);
      return { valeur: Math.round(frais / 10) * 10, origine: `${garantieFixe.libelle}, ${euros(garantieFixe.valeur)} et ${pourcent(garantieTaux.valeur)} de l’emprunt`, sources: [garantieFixe] };
    },
  });
  const taux = a.nombre('taux', 'Taux du prêt', '%/an', 0, 15, { ...AVANCE, proposition: sourcee(REFERENCES.tauxPret) });
  const pret = [
    taux,
    a.nombre('dureePret', 'Durée du prêt', 'ans', 5, 25, { ...AVANCE, entier: true, proposition: sourcee(REFERENCES.dureePret) }),
    a.nombre('assurance', 'Assurance emprunteur', '%/an', 0, 2, { ...AVANCE, proposition: sourcee(REFERENCES.assuranceEmprunteur) }),
    garantie,
    formalites,
  ];
  return { apport, taux, pret };
}

const champPrix = (a: Atelier<'prix'>, bien: LireBien) => a.nombre('prix', 'Prix d’achat', '€', 10000, 10000000, { proposition: auM2(bien, 'prixM2', 1000) });
const champLoyer = (a: Atelier<'loyer'>, bien: LireBien, libelle: string) => a.nombre('loyer', libelle, '€/mois', 50, 30000, { proposition: auM2(bien, 'loyerM2', 10) });
const champTaxe = (a: Atelier<'taxe'>, bien: LireBien) => a.nombre('taxe', 'Taxe foncière', '€/an', 0, 50000, { ...AVANCE, proposition: auM2(bien, 'taxeM2', 10) });
const champCopropriete = (a: Atelier<'copropriete'>, bien: LireBien) => a.nombre('copropriete', 'Copropriété', '€/an', 0, 50000, { ...AVANCE, proposition: parM2(bien, REFERENCES.coproprieteM2) });
const champEntretien = (a: Atelier<'entretien'>, bien: LireBien, r: Reference) => a.nombre('entretien', 'Entretien', '€/an', 0, 50000, { ...AVANCE, proposition: parM2(bien, r) });

const chargesProposees = (bien: LireBien) => (s: Saisie): Proposition | null => {
  const surface = surfaceDe(bien(s));
  const [charges, assurance] = [REFERENCES.chargesLocataireM2, REFERENCES.assuranceLocataire];
  return surface !== null ? { valeur: Math.round((charges.valeur * surface + assurance.valeur) / 12), origine: 'Charges locatives et assurance habitation', sources: [charges, assurance] } : null;
};

const champsLogement = (a: Atelier<'charges' | 'taxe' | 'copropriete' | 'entretien' | 'assuranceHabitation'>, bien: LireBien): readonly Champ[] => [
  a.nombre('charges', 'Charges du locataire', '€/mois', 0, 5000, { ...AVANCE, proposition: chargesProposees(bien) }),
  champTaxe(a, bien),
  champCopropriete(a, bien),
  champEntretien(a, bien, REFERENCES.entretienM2),
  a.nombre('assuranceHabitation', 'Assurance habitation', '€/an', 0, 10000, { ...AVANCE, proposition: sourcee(REFERENCES.assuranceProprietaire) }),
];

function champsMiseEnLocation(a: Atelier<'copropriete' | 'recuperables' | 'assuranceBailleur' | 'relocation' | 'bail'>, bien: LireBien) {
  const copropriete = champCopropriete(a, bien);
  const auPlusLaCopropriete = (s: Saisie): Proposition | null => {
    const [charges, plafond] = [parM2(bien, REFERENCES.chargesLocataireM2)(s), nombreEffectif(s, copropriete)];
    if (charges === null || plafond === null) return null;
    return Number(charges.valeur) > plafond ? { ...charges, valeur: plafond, origine: 'Plafonnées à la copropriété' } : charges;
  };
  const recuperables = a.nombre('recuperables', 'Charges récupérables', '€/an', 0, 50000, { ...AVANCE, proposition: auPlusLaCopropriete });
  const champs = [
    recuperables,
    a.nombre('assuranceBailleur', 'Assurance du bailleur', '€/an', 0, 10000, { ...AVANCE, proposition: sourcee(REFERENCES.assuranceBailleur) }),
    a.nombre('relocation', 'Frais à chaque locataire', '€', 0, 20000, { ...AVANCE, proposition: parM2(bien, REFERENCES.relocationM2) }),
    a.nombre('bail', 'Durée d’un bail', 'ans', 1, 30, { ...AVANCE, entier: true, proposition: sourcee(DUREE_BAIL) }),
  ];
  return { recuperables, champs };
}

const ATTENTE_ANNEES = 3;

export function champsResidence(s: Saisie): readonly Champ[] {
  const prix = champPrix(residence, residenceDe);
  const { apport, taux, pret } = champsPret(residence, prix, () => 0);
  return [
    residence.choix('ville', 'Ville type', OPTIONS_VILLES, {
      question: q('Dans quelle ville comparer location et achat'),
      aide: ['Votre ville actuelle ou celle dans laquelle vous comptez vous installer bientôt. La ville de résidence de votre retraite est un paramètre à changer plus tard.'],
    }),
    residence.nombre('surface', 'Surface', 'm²', SURFACES.min, SURFACES.max, { question: q('Quelle surface vous faut-il aujourd’hui') }),
    prix,
    champLoyer(residence, residenceDe, 'Loyer du même logement'),
    apport,
    ...champsLogement(residence, residenceDe),
    ...pret,
    residence.nombre('attente', 'Attente avant un achat différé', 'ans', 1, 40, { ...AVANCE, entier: true, proposition: convenue(ATTENTE_ANNEES) }),
    residence.nombre('tauxFutur', 'Taux d’un achat différé', '%/an', 0, 15, {
      ...AVANCE,
      proposition: (x) => {
        const v = nombreEffectif(x, taux);
        return v === null ? null : { valeur: v, origine: 'Taux du prêt', sources: [] };
      },
    }),
    ...(demenage(s) ? champsMiseEnLocation(residence, residenceDe).champs : []),
  ];
}

export function champsSuivante(s: Saisie): readonly Champ[] {
  const commeActuel = (c: Champ, cle: 'ville' | 'surface', origine: string): Champ => ({
    ...c,
    deduit: true,
    proposition: (x) => {
      const valeur = x.residence[cle];
      return valeur === null || refus(c, valeur) !== null ? null : { valeur, origine, sources: [] };
    },
    ecrire: (x, v) => c.ecrire(x, v === x.residence[cle] ? null : v),
  });
  const logement = [
    commeActuel(suivante.choix('ville', 'Ville', OPTIONS_VILLES), 'ville', 'Ville actuelle'),
    commeActuel(suivante.nombre('surface', 'Surface', 'm²', SURFACES.min, SURFACES.max), 'surface', 'Surface actuelle'),
  ];
  if (!demenage(s)) return logement;
  const [depart, enveloppe] = [champMenage(s, 'depart'), champMenage(s, 'enveloppe')];
  return [
    ...logement,
    suivante.nombre('age', 'Âge au déménagement', 'ans', 19, 69, {
      entier: true,
      proposition: (x) => {
        const d = nombreEffectif(x, depart);
        const avance = anneesAvantRetraite(valeurEffective(x, enveloppe));
        const age = ageSaisi(x);
        return d === null || (age !== null && d - avance <= age) ? null : { valeur: d - avance, origine: `${avance} an${avance > 1 ? 's' : ''} avant la retraite`, sources: [] };
      },
    }),
    champPrix(suivante, suivanteDe),
    champLoyer(suivante, suivanteDe, 'Loyer du même logement'),
    ...champsLogement(suivante, suivanteDe),
  ];
}

const OPTIONS_REGIMES = [{ value: REGIME_AUTOMATIQUE, label: 'Automatique' }, ...REGIMES_FISCAUX.map((r) => ({ value: r, label: REGIMES[r] }))];

const cfeProposee = (bien: LireBien, loyer: Champ, recuperables: Champ) => (s: Saisie): Proposition | null => {
  const { ville } = bien(s);
  const estimation = typeof ville === 'string' ? VILLES[ville]?.cfe : undefined;
  const [l, r] = [nombreEffectif(s, loyer), nombreEffectif(s, recuperables)];
  const { vacance } = s.marche;
  if (!estimation || l === null || r === null || typeof vacance !== 'number') return null;
  const recettes = (12 * l + r) * (1 - vacance);
  const tranche = RECETTES_CFE.findIndex((plafond) => recettes <= plafond);
  const [montant, plafond] = [estimation.montants[tranche], RECETTES_CFE[tranche]];
  if (montant === undefined || plafond === undefined) return null;
  const { territoire, source, date } = estimation;
  return { valeur: montant, origine: `Estimation, ${territoire}, jusqu’à ${euros(plafond)} de recettes`, sources: [{ valeur: montant, source, date }] };
};

function nomsLocatifs(s: Saisie): readonly string[] {
  const pris = new Set(s.locatifs.flatMap(({ nom }) => (nom === null ? [] : [String(nom).trim()])));
  return s.locatifs.map(({ nom }, i) => {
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
  const meublable = (x: Saisie) => {
    const l = x.locatifs[rang];
    return l !== undefined && peutEtreMeuble(l);
  };
  const { apport, pret } = champsPret(a, prix, (x) => (meublable(x) ? x.marche.mobilier : 0));
  const loyer = champLoyer(a, bien, 'Loyer perçu');
  const { recuperables, champs: miseEnLocation } = champsMiseEnLocation(a, bien);
  return [
    a.texte('nom', 'Nom', { proposition: (x) => ({ valeur: nomLocatif(x, rang), origine: 'Nom proposé', sources: [] }) }),
    a.choix('ville', 'Ville type', OPTIONS_VILLES),
    a.nombre('surface', 'Surface', 'm²', SURFACES.min, SURFACES.max),
    prix,
    loyer,
    apport,
    a.choix('regime', 'Régime fiscal', OPTIONS_REGIMES, { proposition: convenue(REGIME_AUTOMATIQUE, 'Le plus avantageux par scénario, nu seulement pour un achat différé') }),
    champTaxe(a, bien),
    ...(meublable(s) ? [a.nombre('cfe', 'Cotisation foncière (CFE)', '€/an', 0, 50000, { ...AVANCE, proposition: cfeProposee(bien, loyer, recuperables) })] : []),
    champCopropriete(a, bien),
    champEntretien(a, bien, REFERENCES.entretienBailleurM2),
    ...pret,
    ...miseEnLocation,
    a.nombre('terrain', 'Part du terrain', '%', 0, 90, { ...AVANCE, proposition: sourcee(REFERENCES.terrain) }),
  ];
}

export const champsDe = (s: Saisie): readonly Champ[] => [...champsMenage(s), ...champsResidence(s), ...champsSuivante(s), ...s.locatifs.flatMap((_, i) => champsLocatif(s, i))];
