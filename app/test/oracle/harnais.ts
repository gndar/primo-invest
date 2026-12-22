import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { BAREMES } from '../../src/moteur/baremes';
import { serieHypotheses, TAUX_KRACH, type NomProfil, type EvenementMarche } from '../../src/moteur/hypotheses';
import { mensualite } from '../../src/moteur/pret';
import { simuler, type Entree, type Resultat } from '../../src/moteur/simuler';

export const FORMAT = 2;

export type Cas = {
  fichier: string;
  format: number;
  nom: string;
  fonction: string;
  entree: Record<string, unknown>;
  attendu: Record<string, string>;
};

type Krach = Extract<EvenementMarche, { type: 'krach' }>;
type EvenementDeCas = Exclude<EvenementMarche, Krach> | (Pick<Krach, 'type' | 'annee'> & Partial<Krach>);
type Marche = { profil: NomProfil; annees: number; evenementsMarche: EvenementDeCas[] };

type Obtenu = Record<string, number | string>;
type Executeur = (entree: Record<string, unknown>) => Obtenu;

const executeurs: Record<string, Executeur> = {
  mensualite: (entree) => ({ mensualite: mensualite(entree as Parameters<typeof mensualite>[0]) }),
  simuler: (entree) => aPlat(simulerUnParUn({ ...(entree as Omit<Entree, 'baremes'>), baremes: BAREMES })),
  simulerMarche: (entree) => {
    const { marche, ...reste } = entree as Omit<Entree, 'baremes' | 'hypotheses'> & { marche: Marche };
    const evenementsMarche = marche.evenementsMarche.map((e): EvenementMarche => (e.type === 'krach' ? { ...TAUX_KRACH, ...e } : e));
    const hypotheses = serieHypotheses({ ...marche, evenementsMarche, anneeDepart: reste.anneeDepart });
    return aPlat(simulerUnParUn({ ...reste, hypotheses, baremes: BAREMES }));
  },
};

function simulerUnParUn(entree: Entree): Resultat {
  return { scenarios: entree.scenarios.flatMap((scenario) => simuler({ ...entree, scenarios: [scenario] }).scenarios) };
}

function aPlat(resultat: Resultat): Obtenu {
  const obtenu: Obtenu = {};
  for (const scenario of resultat.scenarios) {
    const nom = scenario.nom;
    if (!scenario.faisable) {
      obtenu[`${nom}.raison.code`] = scenario.raison.code;
      obtenu[`${nom}.raison.annee`] = scenario.raison.annee;
      obtenu[`${nom}.raison.bien`] = scenario.raison.bien ?? 'aucun';
      const raison = scenario.raison;
      if ('montant' in raison) obtenu[`${nom}.raison.montant`] = raison.montant;
      if ('tauxMax' in raison) {
        obtenu[`${nom}.raison.tauxEndettementPourcent`] = raison.tauxEndettement === 'aucun-revenu' ? 'aucun' : raison.tauxEndettement * 100;
        obtenu[`${nom}.raison.tauxMaxPourcent`] = raison.tauxMax * 100;
      }
      continue;
    }
    obtenu[`${nom}.faits.anneePlafondPea`] = scenario.faits.anneePlafondPea ?? 'aucune';
    obtenu[`${nom}.faits.placements.versementMensuelMoyen`] = scenario.faits.placements.versementMensuelMoyen;
    obtenu[`${nom}.faits.placements.rendementAnnuelMoyenPourcent`] = scenario.faits.placements.rendementAnnuelMoyen * 100;
    for (const detenu of scenario.faits.biens) {
      const prefixe = `${nom}.faits.biens.${detenu.bien}`;
      const { tauxEndettement, ...montants } = detenu.achat;
      for (const [champ, valeur] of Object.entries(montants)) obtenu[`${prefixe}.achat.${champ}`] = valeur;
      obtenu[`${prefixe}.achat.tauxEndettementPourcent`] = tauxEndettement * 100;
      obtenu[`${prefixe}.grosTravaux`] = detenu.grosTravaux;
      for (const groupe of ['revente', 'origineApport'] as const) {
        for (const [champ, valeur] of Object.entries(detenu[groupe] ?? {})) obtenu[`${prefixe}.${groupe}.${champ}`] = valeur;
      }
      for (const [champ, valeur] of Object.entries(detenu.location ?? {})) obtenu[`${prefixe}.location.${champ}`] = valeur;
      for (const [champ, valeur] of Object.entries(detenu.epargnePrecaution ?? {})) obtenu[`${prefixe}.epargnePrecaution.${champ}`] = valeur ?? 'aucun';
    }
    const retraite = scenario.retraite;
    if (retraite) {
      obtenu[`${nom}.retraite.annee`] = String(retraite.annee);
      for (const [champ, valeur] of Object.entries(retraite.resteAVivre)) obtenu[`${nom}.retraite.resteAVivre.${champ}`] = valeur;
      for (const { annee, capital, deficitRetraite, ...montants } of retraite.trajectoire) {
        const prefixe = `${nom}.retraite.${annee}`;
        for (const [champ, valeur] of Object.entries(montants)) obtenu[`${prefixe}.${champ}`] = valeur;
        for (const [champ, valeur] of Object.entries(deficitRetraite)) obtenu[`${prefixe}.deficitRetraite.${champ}`] = valeur;
        obtenu[`${prefixe}.capital.courants`] = capital.courants;
        obtenu[`${prefixe}.capital.constants`] = capital.constants;
      }
    }
    for (const point of scenario.trajectoire) {
      const prefixe = `${nom}.${point.annee}`;
      obtenu[`${prefixe}.versements`] = point.versements;
      if (point.reconstitution !== undefined) obtenu[`${prefixe}.reconstitution`] = point.reconstitution;
      obtenu[`${prefixe}.impots`] = point.impots;
      obtenu[`${prefixe}.grosTravaux`] = point.grosTravaux;
      obtenu[`${prefixe}.impotsPayes.courants`] = point.impotsPayes.courants;
      obtenu[`${prefixe}.impotsPayes.constants`] = point.impotsPayes.constants;
      for (const monnaie of ['courants', 'constants'] as const) {
        for (const [champ, valeur] of Object.entries(point[monnaie])) obtenu[`${prefixe}.${monnaie}.${champ}`] = valeur;
      }
      if (point.location) {
        obtenu[`${prefixe}.location.impotRevente`] = point.location.impotRevente;
        for (const categorie of ['nue', 'meublee'] as const) {
          for (const [champ, valeur] of Object.entries(point.location[categorie] ?? {})) obtenu[`${prefixe}.location.${categorie}.${champ}`] = valeur ?? 'aucun';
        }
      }
    }
  }
  return obtenu;
}

export function chargerCas(dossier = resolve(import.meta.dirname, '../../../oracle/cas')): Cas[] {
  return readdirSync(dossier, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => {
      const chemin = join(dossier, f);
      const cas = JSON.parse(readFileSync(chemin, 'utf8')) as Omit<Cas, 'fichier'>;
      if (cas.format !== FORMAT) throw new Error(`${relative(dossier, chemin)}\u202f: format ${cas.format} inconnu, attendu ${FORMAT}`);
      return { fichier: f, ...cas };
    });
}

export function executer(cas: Cas): Obtenu {
  const executeur = executeurs[cas.fonction];
  if (!executeur) throw new Error(`${cas.fichier}\u202f: aucun exécuteur pour « ${cas.fonction} »`);
  return executeur(cas.entree);
}

const centimes = (euros: number) => {
  const micro = Math.round(Math.abs(euros) * 1e6);
  return Math.sign(euros) * Math.floor((micro + 5000) / 10000);
};
const enEuros = (c: number) => (c / 100).toFixed(2);

export function ecartsAuCentime(attendu: Record<string, string>, obtenu: Obtenu): string[] {
  return Object.entries(attendu).flatMap(([champ, texte]) => {
    const voulu = centimes(Number(texte));
    const valeur = obtenu[champ];
    if (valeur === undefined) return [`${champ}\u202f: attendu ${texte}€, absent du résultat`];
    if (typeof valeur === 'string' || Number.isNaN(voulu)) return String(valeur) === texte ? [] : [`${champ}\u202f: attendu « ${texte} », obtenu « ${valeur} »`];
    const recu = centimes(valeur);
    return recu === voulu ? [] : [`${champ}\u202f: attendu ${texte}€, obtenu ${enEuros(recu)}€, écart ${enEuros(recu - voulu)}€`];
  });
}
