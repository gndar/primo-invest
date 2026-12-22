import type { Acheter } from './achat';
import type { MettreEnLocation } from './location';

export type Logement = { readonly loyerMensuel: number; readonly chargesMensuelles: number };

export type Demenager =
  | { readonly type: 'demenager'; readonly annee: number; readonly logement: Logement }
  | { readonly type: 'demenager'; readonly annee: number; readonly bien: string };

export type Revendre = { readonly type: 'revendre'; readonly annee: number; readonly bien: string };

export type Evenement = Demenager | Acheter | MettreEnLocation | Revendre;

export type Parcours = {
  readonly nom: string;
  readonly evenements: readonly Evenement[];
  readonly anneeDepart: number;
  readonly retraiteDebut: number;
  readonly avecRetraite: boolean;
  readonly pea: boolean;
  readonly anneesPea: number;
};

const ORDRE: Record<Evenement['type'], number> = { revendre: 0, acheter: 1, 'mettre-en-location': 2, demenager: 3 };

export type Occupation = { readonly logement: Logement } | { readonly bien: string };

export function occupations(evenements: readonly Evenement[], depart: Logement, anneeDepart: number, annees: number): readonly Occupation[] {
  const chronologie = [...evenements].sort((a, b) => a.annee - b.annee || ORDRE[a.type] - ORDRE[b.type]);
  let occupation: Occupation = { logement: depart };
  const parAnnee: Occupation[] = [];
  for (let annee = anneeDepart; annee < anneeDepart + annees; annee++) {
    for (const e of chronologie) {
      if (e.annee !== annee) continue;
      if (e.type === 'acheter' && !estLocatif(e, evenements)) occupation = { bien: e.bien };
      else if (e.type === 'demenager') occupation = 'logement' in e ? { logement: e.logement } : { bien: e.bien };
    }
    parAnnee.push(occupation);
  }
  return parAnnee;
}

export const estLocatif = (achat: Acheter, evenements: readonly Evenement[]) =>
  evenements.some((e) => e.type === 'mettre-en-location' && e.bien === achat.bien && e.annee === achat.annee);

export function erreursParcours({ nom, evenements, anneeDepart, retraiteDebut, avecRetraite, pea, anneesPea }: Parcours): string[] {
  const erreurs: string[] = [];
  const achats = evenements.filter((e): e is Acheter => e.type === 'acheter');
  const locations = evenements.filter((e): e is MettreEnLocation => e.type === 'mettre-en-location');
  const demenagements = evenements.filter((e): e is Demenager => e.type === 'demenager');
  const reventes = evenements.filter((e): e is Revendre => e.type === 'revendre');
  for (const e of [...achats, ...locations, ...reventes]) {
    if (e.annee < anneeDepart || e.annee >= retraiteDebut) erreurs.push(`${nom} : ${e.type} en ${e.annee}, hors de ${anneeDepart}-${retraiteDebut - 1}`);
  }
  if (new Set(demenagements.map((d) => d.annee)).size < demenagements.length) erreurs.push(`${nom} : deux déménagements la même année`);
  const residences = achats.filter((a) => !estLocatif(a, evenements));
  const differes = achats.filter((a) => a.annee > anneeDepart);
  if (new Set(differes.map((a) => a.annee)).size < differes.length) erreurs.push(`${nom} : deux achats différés la même année`);
  for (const a of differes) {
    if (locations.some((l) => l.bien === a.bien && l.annee === a.annee && l.meublee)) erreurs.push(`${nom} : achat différé d’un bien loué meublé, non pris en charge`);
  }
  for (const v of reventes) {
    const achat = achats.find((a) => a.bien === v.bien);
    if (!achat || achat.annee >= v.annee) erreurs.push(`${nom} : revente de « ${v.bien} » en ${v.annee}, bien non acheté avant`);
    if (!residences.some((r) => r.annee === v.annee && r.bien !== v.bien)) erreurs.push(...erreursReventeSansRachat(nom, v, achats, residences, demenagements));
    if (evenements.some((e) => e !== v && 'bien' in e && e.bien === v.bien && e.annee >= v.annee)) erreurs.push(`${nom} : événement concernant « ${v.bien} » après sa revente`);
  }
  for (const d of demenagements) {
    if (avecRetraite && 'bien' in d && d.annee > retraiteDebut) erreurs.push(`${nom} : retour en ${d.annee}, après l’année de la retraite`);
  }
  for (const r of residences) {
    if (demenagements.filter((d) => 'bien' in d && d.bien === r.bien).length > 1) erreurs.push(`${nom} : un seul retour dans la résidence principale`);
  }
  erreurs.push(...erreursOccupation(nom, evenements, residences));
  const reouverture = Math.max(...[...differes, ...reventes].map((e) => e.annee));
  if (avecRetraite && pea && retraiteDebut - reouverture < anneesPea) {
    erreurs.push(`${nom} : retraite moins de ${anneesPea} ans après un achat différé ou une revente avec un PEA`);
  }
  return erreurs;
}

function erreursReventeSansRachat(nom: string, v: Revendre, achats: readonly Acheter[], residences: readonly Acheter[], demenagements: readonly Demenager[]): string[] {
  if (!demenagements.some((d) => 'logement' in d && d.annee === v.annee)) return [`${nom} : revente de « ${v.bien} » en ${v.annee} sans rachat d’une résidence principale ni déménagement vers un logement loué la même année`];
  return [
    ...achats.filter((a) => a.annee === v.annee).map((a) => `${nom} : achat de « ${a.bien} » en ${a.annee}, l’année d’une revente sans rachat`),
    ...residences.filter((r) => r.annee > v.annee).map((r) => `${nom} : achat de « ${r.bien} » en ${r.annee}, après une revente sans rachat`),
  ];
}

function erreursOccupation(nom: string, evenements: readonly Evenement[], residences: readonly Acheter[]): string[] {
  const erreurs: string[] = [];
  const chronologie = [...evenements].sort((a, b) => a.annee - b.annee || ORDRE[a.type] - ORDRE[b.type]);
  const estResidence = (bien: string) => residences.some((r) => r.bien === bien);
  const loues = new Set<string>();
  const quittesParAchat = new Map<string, number>();
  let occupant: string | null = null;
  for (const e of chronologie) {
    if (e.type === 'revendre') {
      if (e.bien === occupant) occupant = null;
      else erreurs.push(`${nom} : revente de « ${e.bien} » en ${e.annee}, bien qui n’est pas la résidence occupée`);
    } else if (e.type === 'acheter') {
      if (!estResidence(e.bien) || residences.find((r) => r.bien === e.bien) !== e) continue;
      const quitte = occupant;
      if (quitte !== null) {
        if (evenements.some((l) => l.type === 'mettre-en-location' && l.bien === quitte && l.annee === e.annee)) quittesParAchat.set(quitte, e.annee);
        else erreurs.push(`${nom} : achat de « ${e.bien} » en ${e.annee} pendant l’occupation de « ${quitte} »`);
      }
      if (evenements.some((d) => d.type === 'demenager' && d.annee === e.annee)) erreurs.push(`${nom} : déménagement l’année de l’achat de la résidence principale`);
      occupant = e.bien;
    } else if (e.type === 'mettre-en-location') {
      if (estResidence(e.bien)) {
        const part = evenements.some((d) => d.type === 'demenager' && 'logement' in d && d.annee === e.annee);
        const libere = quittesParAchat.get(e.bien) === e.annee || (part && occupant === e.bien);
        if (!libere) erreurs.push(`${nom} : mise en location de la résidence principale sans déménagement ni achat d’une autre résidence principale la même année`);
      }
      loues.add(e.bien);
    } else if ('logement' in e) {
      if (occupant !== null && !loues.has(occupant)) erreurs.push(`${nom} : déménagement en ${e.annee} sans mise en location de la résidence principale`);
      occupant = null;
    } else {
      const location = evenements.find((l) => l.type === 'mettre-en-location' && l.bien === e.bien);
      if (!estResidence(e.bien) || !loues.has(e.bien) || !location || location.annee >= e.annee) {
        erreurs.push(`${nom} : retour dans un bien qui n’est pas une résidence principale louée`);
      }
      if (occupant !== null && !loues.has(occupant)) erreurs.push(`${nom} : déménagement en ${e.annee} sans mise en location de la résidence principale`);
      loues.delete(e.bien);
      occupant = e.bien;
    }
  }
  return erreurs;
}
