import { TAUX_KRACH, valeursDuProfil, type NomProfil } from '../moteur/simuler';
import { NOMS_PROFILS, PROFIL_PAR_DEFAUT, TAUX_DU_PROFIL, type EvenementMarcheSaisi } from '../saisie/marche';
import { NON, OUI } from '../saisie/effet';
import { LOCATIF_VIDE, SAISIE_VIDE, type Projet, type Saisie } from '../saisie/saisie';

const VERSION = 7;

export const TAILLE_MAX = 64 * 1024;

export const TROP_VOLUMINEUX = 'Contenu trop volumineux';

export type Refus = { readonly refus: string };

export type Lecture = { readonly saisie: Saisie } | Refus;

const EVENEMENTS_MARCHE: { readonly [T in EvenementMarcheSaisi['type']]: Required<Extract<EvenementMarcheSaisi, { type: T }>> } = {
  krach: { type: 'krach', annee: 0, rendementPlacements: null, haussePrixImmobilier: null },
  stagnation: { type: 'stagnation', debut: 0, duree: 0 },
  'crise-japonaise': { type: 'crise-japonaise', debut: 0 },
};

const libres = (o: object) => Object.fromEntries(Object.keys(o).map((c) => [c, null]));

class OuNull {
  readonly modele: unknown;
  constructor(modele: unknown) {
    this.modele = modele;
  }
}

const MODELE = { ...SAISIE_VIDE, locatifs: new OuNull([LOCATIF_VIDE]), marche: { ...libres(SAISIE_VIDE.marche), profil: new Set(NOMS_PROFILS), valeurs: libres(SAISIE_VIDE.marche.valeurs), evenementsMarche: Object.values(EVENEMENTS_MARCHE) } };

const estObjet = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === 'object' && v !== null && !Array.isArray(v);

function ecart(modele: unknown, v: unknown, chemin: string): string | null {
  const inattendue = `Valeur inattendue\u202f: ${chemin}`;
  if (modele === null) return v === null || typeof v === 'string' || Number.isFinite(v) ? null : inattendue;
  if (typeof modele === 'number') return Number.isFinite(v) ? null : inattendue;
  if (modele instanceof OuNull) return v === null ? null : ecart(modele.modele, v, chemin);
  if (modele instanceof Set) return modele.has(v) ? null : inattendue;
  if (Array.isArray(modele)) {
    if (!Array.isArray(v)) return inattendue;
    return premier(v.keys(), (i) => {
      const ecarts = modele.map((m) => ecart(m, v[i], `${chemin}.${i}`));
      if (ecarts.includes(null)) return null;
      return ecarts.length === 1 ? (ecarts[0] ?? null) : `${inattendue}.${i}`;
    });
  }
  if (!estObjet(modele)) return v === modele ? null : inattendue;
  if (!estObjet(v)) return inattendue;
  if (Object.keys(v).some((c) => !Object.hasOwn(modele, c))) return `Champ inconnu dans ${chemin || 'le contenu'}`;
  return premier(Object.keys(modele), (c) => {
    const suite = chemin ? `${chemin}.${c}` : c;
    return Object.hasOwn(v, c) ? ecart(modele[c], v[c], suite) : `Champ manquant\u202f: ${suite}`;
  });
}

function premier<T>(elements: Iterable<T>, ecartDe: (e: T) => string | null): string | null {
  for (const e of elements) {
    const trouve = ecartDe(e);
    if (trouve !== null) return trouve;
  }
  return null;
}

const tropVolumineux = (texte: string) => new Blob([texte]).size > TAILLE_MAX;

type Contenu = Readonly<Record<string, unknown>>;

function convertir(contenu: Contenu, version: number, saisieConvertie: (saisie: Contenu) => Contenu): Contenu {
  const { saisie } = contenu;
  return { ...contenu, version, ...(estObjet(saisie) ? { saisie: saisieConvertie(saisie) } : {}) };
}

const convertirMarche = (contenu: Contenu, version: number, marcheConverti: (marche: Contenu) => Contenu) =>
  convertir(contenu, version, (saisie) => (estObjet(saisie.marche) ? { ...saisie, marche: marcheConverti(saisie.marche) } : saisie));

const depuisVersion1 = (contenu: Contenu) =>
  convertirMarche(contenu, 2, ({ stressTests, ...marche }) => ({ ...marche, evenementsMarche: Object.hasOwn(marche, 'evenementsMarche') ? undefined : stressTests }));

function krachDepuisVersion2(e: unknown): unknown {
  if (!estObjet(e) || e.type !== 'krach') return e;
  return Object.keys(TAUX_KRACH).some((cle) => Object.hasOwn(e, cle)) ? undefined : { ...e, ...TAUX_KRACH };
}

const depuisVersion2 = (contenu: Contenu) =>
  convertirMarche(contenu, 3, (marche) => ({ ...marche, evenementsMarche: Array.isArray(marche.evenementsMarche) ? marche.evenementsMarche.map(krachDepuisVersion2) : marche.evenementsMarche }));

function profilDeduit(valeurs: Contenu): NomProfil {
  const communs = (nom: NomProfil) => TAUX_DU_PROFIL.filter((cle) => valeursDuProfil(nom)[cle] === valeurs[cle]).length;
  const maximum = Math.max(...NOMS_PROFILS.map(communs));
  const [proche, autre] = NOMS_PROFILS.filter((nom) => communs(nom) === maximum);
  return proche && !autre ? proche : PROFIL_PAR_DEFAUT;
}

const depuisVersion3 = (contenu: Contenu) =>
  convertirMarche(contenu, 4, (marche) => ({ ...marche, profil: Object.hasOwn(marche, 'profil') ? undefined : profilDeduit(estObjet(marche.valeurs) ? marche.valeurs : {}) }));

function demenagementDeduit(residence: unknown, suivante: Contenu): typeof OUI | null {
  const avant = estObjet(residence) ? residence : {};
  return ['ville', 'surface'].some((cle) => (suivante[cle] ?? null) !== null && suivante[cle] !== avant[cle]) ? OUI : null;
}

const locatifsSansReponse = (locatifs: unknown) => (Array.isArray(locatifs) && locatifs.length === 0 ? null : (locatifs ?? undefined));

const depuisVersion4 = (contenu: Contenu) =>
  convertir(contenu, 5, ({ residence, suivante, locatifs, ...saisie }) => ({
    ...saisie,
    locatifs: locatifsSansReponse(locatifs),
    logementAAcquerir: Object.hasOwn(saisie, 'logementAAcquerir') ? undefined : residence,
    logementALaRetraite:
      estObjet(suivante) && !Object.hasOwn(saisie, 'logementALaRetraite') ? { ...suivante, demenagement: Object.hasOwn(suivante, 'demenagement') ? undefined : demenagementDeduit(residence, suivante) } : undefined,
  }));

function projetDeduit(logementAAcquerir: unknown, { ville, surface }: Contenu): Projet {
  const avant = estObjet(logementAAcquerir) ? logementAAcquerir : {};
  const sansDestination = ville === null && surface === null;
  return sansDestination || (ville !== null && ville !== avant.ville) ? 'depart' : 'logementPlusGrand';
}

function projetsDepuisVersion5(logementAAcquerir: unknown, ancien: Contenu): Contenu {
  const { demenagement, ville, ...logement } = ancien;
  const projet = projetDeduit(logementAAcquerir, ancien);
  const autre = demenagement === NON ? NON : null;
  const decrit = { ...logement, ...(projet === 'depart' && Object.hasOwn(ancien, 'ville') ? { ville } : {}), prevu: Object.hasOwn(ancien, 'prevu') ? undefined : demenagement };
  return { depart: { ...SAISIE_VIDE.depart, prevu: autre }, logementPlusGrand: { ...SAISIE_VIDE.logementPlusGrand, prevu: autre }, [projet]: decrit };
}

const menageDepuisVersion5 = ({ depart, ...menage }: Contenu): Contenu => ({ ...menage, departALaRetraite: Object.hasOwn(menage, 'departALaRetraite') ? undefined : depart });

const depuisVersion5 = (contenu: Contenu) =>
  convertir(contenu, 6, ({ menage, logementALaRetraite, ...saisie }) => {
    const dejaConvertie = ['depart', 'logementPlusGrand'].some((projet) => Object.hasOwn(saisie, projet));
    return { ...saisie, menage: estObjet(menage) ? menageDepuisVersion5(menage) : menage, ...(estObjet(logementALaRetraite) && !dejaConvertie ? projetsDepuisVersion5(saisie.logementAAcquerir, logementALaRetraite) : { depart: undefined }) };
  });

const depuisVersion6 = (contenu: Contenu) =>
  convertir(contenu, 7, ({ menage, ...saisie }) => ({ ...saisie, menage: estObjet(menage) ? { ...menage, epargnePrecautionUtilisable: Object.hasOwn(menage, 'epargnePrecautionUtilisable') ? undefined : null } : menage }));

const CONVERSIONS: ReadonlyMap<unknown, (contenu: Contenu) => Contenu> = new Map([
  [1, depuisVersion1],
  [2, depuisVersion2],
  [3, depuisVersion3],
  [4, depuisVersion4],
  [5, depuisVersion5],
  [6, depuisVersion6],
]);

function versionCourante(contenu: Contenu): Contenu {
  const conversion = CONVERSIONS.get(contenu.version);
  return conversion ? versionCourante(conversion(contenu)) : contenu;
}

export function lire(texte: string): Lecture {
  if (tropVolumineux(texte)) return { refus: TROP_VOLUMINEUX };
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { refus: 'Contenu abîmé' };
  }
  if (!estObjet(brut) || !Number.isSafeInteger(brut.version)) return { refus: 'Format inconnu' };
  const contenu = versionCourante(brut);
  if (contenu.version !== VERSION) return { refus: `Version ${contenu.version} inconnue, cette application lit la version ${VERSION}` };
  const refus = ecart({ version: VERSION, saisie: MODELE }, contenu, '');
  return refus === null ? { saisie: contenu.saisie as Saisie } : { refus };
}

export function serialiser(saisie: Saisie): { readonly texte: string } | Refus {
  const refus = ecart(MODELE, saisie, 'saisie');
  if (refus !== null) return { refus };
  const texte = JSON.stringify({ version: VERSION, saisie });
  return tropVolumineux(texte) ? { refus: TROP_VOLUMINEUX } : { texte };
}
