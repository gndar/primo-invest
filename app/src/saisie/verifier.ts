import { euros } from '../format';
import { coutAchat, periodeEvenementMarche, REGIMES_MEUBLES, type RegimeFiscal, type Periode } from '../moteur/simuler';
import { AGES_DEPART_A_LA_RETRAITE, anneesAvantRetraite, BAREME, champMenage, champsDe, conditionPea, departALaRetraiteMinimal, DUREES_RETRAITE, nomLocatif, valeurEffective, type Champ, type IdChamp, type Onglet } from './champs';
import { champsMarcheUtiles, type IdMarche } from './champsMarche';
import { refus } from './controle';
import { aDeux, estPrevu } from './effet';
import type { EvenementMarcheSaisi } from './marche';
import { biensLocatifs, estProjet, LOCATIFS_MAX, PROJETS, type Menage, type Projet, type Saisie } from './saisie';

export const NOM_RESIDENCE = 'Résidence principale';
export const NOMS_PROJETS: Record<Projet, string> = { depart: 'Logement après le départ', logementPlusGrand: 'Logement plus grand' };

export type IdErreur = IdChamp | IdMarche | 'locatifs';

export type Erreur = { readonly id: IdErreur; readonly onglet: Onglet; readonly libelle: string; readonly message: string; readonly manquant: boolean };

export const ID_EVENEMENTS_MARCHE: IdMarche = 'marche.evenementsMarche';

const ans = (n: number) => `${n}\u00a0an${n > 1 ? 's' : ''}`;

const finSimulation = (anneeDepart: number, age: number, departALaRetraite: number, duree: number) => anneeDepart + departALaRetraite - age + duree - 1;

export type Fenetre = Periode;

type Bornes = { readonly min: number; readonly max: number };

const nombresMenage = (s: Saisie) => {
  const lire = (cle: keyof Menage) => {
    const c = champMenage(s, cle);
    const v = valeurEffective(s, c);
    return typeof v === 'number' && refus(c, v) === null ? v : null;
  };
  return { age: lire('age'), departALaRetraite: lire('departALaRetraite'), duree: lire('duree'), avance: anneesAvantRetraite(valeurEffective(s, champMenage(s, 'enveloppe'))) };
};

export function fenetreDe(s: Saisie, anneeDepart: number): Fenetre | null {
  const { age, departALaRetraite, duree } = nombresMenage(s);
  return age === null || departALaRetraite === null || duree === null || departALaRetraite <= age ? null : { debut: anneeDepart, fin: finSimulation(anneeDepart, age, departALaRetraite, duree) };
}

export type LimitesRetraite = { readonly departALaRetraite: Bornes; readonly duree: Bornes };

export function limitesRetraite(s: Saisie, anneeDepart: number): LimitesRetraite {
  const { age, departALaRetraite, duree, avance } = nombresMenage(s);
  if (age === null || departALaRetraite === null || duree === null) return { departALaRetraite: AGES_DEPART_A_LA_RETRAITE, duree: DUREES_RETRAITE };
  const anneesJusquaFinEvenementsMarche = Math.max(anneeDepart, ...s.marche.evenementsMarche.map((e) => periodeEvenementMarche(e).fin)) - anneeDepart + 1;
  const demenagement = Math.max(age, ...PROJETS.filter((p) => estPrevu(s, p)).map((p) => (typeof s[p].age === 'number' ? s[p].age : age + 1)));
  return {
    departALaRetraite: { min: Math.max(AGES_DEPART_A_LA_RETRAITE.min, demenagement + avance, anneesJusquaFinEvenementsMarche - duree + age), max: AGES_DEPART_A_LA_RETRAITE.max },
    duree: { min: Math.max(DUREES_RETRAITE.min, anneesJusquaFinEvenementsMarche - (departALaRetraite - age)), max: DUREES_RETRAITE.max },
  };
}

function erreurEvenementsMarche(evenementsMarche: readonly EvenementMarcheSaisi[], debut: number, fin: number): string | null {
  const periodes = evenementsMarche.map(periodeEvenementMarche);
  if (periodes.some((p) => !Number.isInteger(p.debut) || !Number.isInteger(p.fin) || p.fin < p.debut)) return 'Événement de marché sans année';
  if (periodes.some((p) => p.debut < debut || p.fin > fin)) return `Événement de marché hors de la période de ${debut} à ${fin}`;
  return periodes.some((p, i) => periodes.some((x, j) => j > i && x.debut <= p.fin && p.debut <= x.fin)) ? 'Deux événements de marché la même année' : null;
}

const groupeDe = (id: IdErreur) => id.split('.')[0] ?? id;

function contexte(s: Saisie, id: IdErreur): string {
  if (id === 'depart.prevu' || id === 'depart.age' || id === 'logementPlusGrand.prevu') return '';
  if (id === 'logementPlusGrand.age') return ' dans le logement plus grand';
  if (id.startsWith('depart.')) return ' du logement après le départ';
  if (id.startsWith('logementPlusGrand.')) return ' du logement plus grand';
  if (id.startsWith('marche.evenementsMarche.')) return ' l’année du krach';
  const rang = /^locatifs\.(\d+)\./.exec(id)?.[1];
  return rang === undefined ? '' : ` de « ${nomLocatif(s, Number(rang))} »`;
}

export type SaisieCalculee = { readonly saisie: Saisie; readonly projetsIncomplets: readonly Projet[] };

export function ecarterProjetsIncomplets(s: Saisie, anneeDepart: number): SaisieCalculee {
  const prevus = PROJETS.filter((p) => estPrevu(s, p));
  for (const projetsIncomplets of [[], ...prevus.toReversed().map((p) => [p]), prevus]) {
    const saisie = projetsIncomplets.reduce<Saisie>((x, p) => ({ ...x, [p]: { ...x[p], prevu: null } }), s);
    if (verifier(saisie, anneeDepart).length === 0) return { saisie, projetsIncomplets };
  }
  return { saisie: s, projetsIncomplets: [] };
}

export function verifier(s: Saisie, anneeDepart: number): readonly Erreur[] {
  const champs = new Map(champsDe(s).map((c) => [c.id, c]));
  const erreurs = new Map<IdErreur, Erreur>();
  const signaler = ({ id, onglet, libelle }: Pick<Erreur, 'id' | 'onglet' | 'libelle'>, message: string, manquant = false) => {
    if (!erreurs.has(id)) erreurs.set(id, { id, onglet, libelle: `${libelle}${contexte(s, id)}`, message, manquant });
  };
  const manquer = (c: Champ) => signaler(c, 'À renseigner', true);
  const nonDeduits: Champ[] = [];
  for (const c of champs.values()) {
    const v = valeurEffective(s, c);
    const message = v === null ? null : refus(c, v);
    if (v === null && c.deduit) nonDeduits.push(c);
    else if (v === null) manquer(c);
    else if (message !== null) signaler(c, message);
  }
  for (const c of champsMarcheUtiles(s, fenetreDe(s, anneeDepart))) {
    const v = c.valeur(s.marche);
    const message = v === null ? 'À renseigner' : refus(c, v);
    if (message !== null) signaler({ ...c, onglet: 'marche' }, message, v === null);
  }
  const refuser = (id: IdChamp, message: string) => {
    const c = champs.get(id);
    if (!c) throw new Error(`champ inconnu\u202f: ${id}`);
    signaler(c, message);
  };
  const valide = (id: IdChamp) => {
    const c = champs.get(id);
    return c && !erreurs.has(id) ? valeurEffective(s, c) : null;
  };
  const croiser = (ids: readonly IdChamp[], controle: (...v: readonly number[]) => void) => {
    const valeurs = ids.map(valide);
    if (valeurs.every((v) => typeof v === 'number')) controle(...valeurs);
  };

  const personnes = valide('menage.personnes');
  croiser(['menage.epargne', 'menage.precaution'], (epargne = 0, precaution = 0) => {
    if (precaution > epargne) refuser('menage.precaution', `Au plus votre épargne, ${euros(epargne)}`);
    const plafond = (BAREME.plafondLivretA.valeur + BAREME.plafondLdds.valeur) * Number(personnes ?? 1);
    if (personnes !== null && precaution > plafond) refuser('menage.precaution', `Au plus ${euros(plafond)}, plafond du Livret A et du LDDS`);
  });
  if (personnes !== null) {
    croiser(['menage.budget', 'menage.revenu1', ...(aDeux(s) ? (['menage.revenu2'] as const) : [])], (budget = 0, ...revenus) => {
      const total = revenus.reduce((a, b) => a + b, 0);
      if (budget > total) refuser('menage.budget', `Au plus vos revenus, ${euros(total)} par mois`);
    });
  }
  const enveloppe = valide('menage.enveloppe');
  croiser(['menage.age'], (age = 0) => {
    if (departALaRetraiteMinimal(age, null, true) <= AGES_DEPART_A_LA_RETRAITE.max) return;
    for (const p of PROJETS) if (estPrevu(s, p)) refuser(`${p}.prevu`, `À ${ans(age)}, répondez « Non »\u202f: un déménagement doit précéder la retraite, à ${ans(AGES_DEPART_A_LA_RETRAITE.max)} au plus`);
  });
  const projets = PROJETS.filter((p) => estPrevu(s, p) && !erreurs.has(`${p}.prevu`));
  const demenagementPossible = projets.length > 0;
  croiser(['menage.age', 'menage.departALaRetraite'], (age = 0, departALaRetraite = 0) => {
    const minimum = departALaRetraiteMinimal(age, null, demenagementPossible);
    if (departALaRetraite < minimum) refuser('menage.departALaRetraite', `Au moins ${ans(minimum - age)} après votre âge actuel${demenagementPossible ? ' avec un déménagement' : ''}`);
    else if (departALaRetraite < departALaRetraiteMinimal(age, enveloppe, demenagementPossible)) refuser('menage.enveloppe', conditionPea(demenagementPossible));
  });
  for (const p of projets) {
    const placement = valide('menage.enveloppe');
    const avance = anneesAvantRetraite(placement);
    croiser([`${p}.age`, 'menage.age'], (demenagement = 0, age = 0) => {
      if (demenagement <= age) refuser(`${p}.age`, `Après votre âge actuel, ${ans(age)}`);
    });
    croiser([`${p}.age`, 'menage.departALaRetraite'], (demenagement = 0, departALaRetraite = 0) => {
      if (demenagement > departALaRetraite - avance) refuser(`${p}.age`, `Au moins ${ans(avance)} avant la retraite${placement === 'pea' ? ' avec un PEA' : ''}`);
    });
  }
  croiser(['depart.surface', 'logementAAcquerir.surface'], (apres = 0, avant = 0) => {
    const ville = valide('depart.ville');
    if (apres === avant && ville !== null && ville === valide('logementAAcquerir.ville')) refuser('depart.surface', 'Changez la ville ou la surface\u202f: elles sont identiques à celles du logement à acquérir');
  });
  croiser(['logementPlusGrand.surface', 'logementAAcquerir.surface', 'logementPlusGrand.prix', 'logementAAcquerir.prix'], (surface = 0, surfaceAvant = 0, prix = 0, prixAvant = 0) => {
    if (surface <= surfaceAvant && prix <= prixAvant) refuser('logementPlusGrand.surface', 'Augmentez la surface ou le prix\u202f: ce logement n’est ni plus grand ni plus cher que le logement à acquérir');
  });
  for (const [groupe, locatif] of [['logementAAcquerir', false] as const, ...biensLocatifs(s).map((_, i) => [`locatifs.${i}` as const, true] as const)]) {
    croiser([`${groupe}.apport`, `${groupe}.prix`, `${groupe}.garantie`, `${groupe}.formalites`], (apport = 0, prix = 0, fraisGarantie = 0, fraisFormalites = 0) => {
      const cout = coutAchat({ prix, fraisGarantie, fraisFormalites, locatif, annee: anneeDepart }, BAREME);
      if (apport > cout) refuser(`${groupe}.apport`, `Au plus le coût de l’achat, ${euros(Math.floor(cout))}`);
    });
    croiser([`${groupe}.recuperables`, `${groupe}.copropriete`], (recuperables = 0, copropriete = 0) => {
      if (recuperables > copropriete) refuser(`${groupe}.recuperables`, `Au plus la copropriété, ${euros(copropriete)}`);
    });
  }
  biensLocatifs(s).forEach((_, i) => {
    const regime = valide(`locatifs.${i}.regime`);
    const vacance = erreurs.has('marche.vacance') ? null : s.marche.vacance;
    croiser([`locatifs.${i}.loyer`, `locatifs.${i}.recuperables`], (loyer = 0, recuperables = 0) => {
      if (typeof vacance !== 'number') return;
      const meuble = REGIMES_MEUBLES.includes(regime as RegimeFiscal);
      const plafond = regime === 'micro-foncier' ? BAREME.plafondMicroFoncier.valeur : regime === 'micro-bic' ? BAREME.plafondMicroBic.valeur : Infinity;
      const recettes = (12 * loyer + (meuble ? recuperables : 0)) * (1 - vacance);
      if (recettes > plafond) refuser(`locatifs.${i}.regime`, `Réservé aux ${meuble ? 'recettes' : 'loyers'} de ${euros(plafond)} par an au plus, ici ${euros(Math.ceil(recettes))}`);
    });
  });
  const noms = [NOM_RESIDENCE, ...Object.values(NOMS_PROJETS)];
  biensLocatifs(s).forEach((_, i) => {
    const nom = String(valide(`locatifs.${i}.nom`) ?? '').trim();
    if (noms.includes(nom)) refuser(`locatifs.${i}.nom`, 'Nom déjà utilisé');
    if (nom !== '') noms.push(nom);
  });
  if (biensLocatifs(s).length > LOCATIFS_MAX) signaler({ id: 'locatifs', onglet: 'locatifs', libelle: 'Biens locatifs' }, `${LOCATIFS_MAX} biens locatifs au plus`);
  croiser(['menage.age', 'menage.departALaRetraite', 'menage.duree'], (age = 0, departALaRetraite = 0, duree = 0) => {
    const message = erreurEvenementsMarche(s.marche.evenementsMarche, anneeDepart, finSimulation(anneeDepart, age, departALaRetraite, duree));
    if (message !== null) signaler({ id: ID_EVENEMENTS_MARCHE, onglet: 'marche', libelle: 'Événement de marché' }, message);
  });
  const enErreur = [...erreurs.keys()].map(groupeDe);
  const decouleDUneErreur = (c: Champ) => enErreur.some((g) => !estProjet(g) || g === groupeDe(c.id));
  nonDeduits.filter((c) => !decouleDUneErreur(c)).forEach(manquer);
  return [...erreurs.values()];
}
