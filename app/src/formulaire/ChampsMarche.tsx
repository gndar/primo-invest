import { useRef } from 'react';
import { DUREE_CRISE_JAPONAISE, periodeEvenementMarche, type NomProfil, type EvenementMarche, type Periode } from '../moteur/simuler';
import { portee, tauxImposesAffiches, type ChampMarche, type Portee } from '../saisie/champsMarche';
import { avancesModifies, changerProfil, estParDefaut, PROFIL_PAR_DEFAUT, profilDe, profilDesTaux, retablirMarche, type MarcheSaisi } from '../saisie/marche';
import { ID_EVENEMENTS_MARCHE, type Erreur, type Fenetre } from '../saisie/verifier';
import { Faits } from '../ui/Faits';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { Ligne } from './Ligne';
import styles from './Formulaire.module.css';
import { Repli } from './Repli';

const PROFILS_AFFICHES: Record<NomProfil, string> = { prudent: 'Prudent', central: 'Central', favorable: 'Favorable' };

type TypeEvenementMarche = 'aucun' | EvenementMarche['type'];

const EVENEMENTS_MARCHE: Record<TypeEvenementMarche, string> = {
  aucun: 'Aucun',
  krach: 'Krach comme en 2008',
  stagnation: 'Stagnation',
  'crise-japonaise': 'Crise à la japonaise',
};

const anneesAffichees = ({ debut, fin }: Periode) => (debut === fin ? `${debut}` : `${debut} à ${fin}`);
const periodeAffichee = (p: Periode) => `${p.debut === p.fin ? 'en' : 'de'} ${anneesAffichees(p)}`;

const porteeAffichee = ({ remplacements, sansEffet }: Portee) => {
  if (sansEffet) return 'Sans effet\u202f: taux remplacé pendant toute la période simulée';
  return remplacements.length > 0 ? `Autres années, hors ${remplacements.map(anneesAffichees).join(' et ')}` : null;
};

const evenementMarcheAffiche = (e: EvenementMarche) => {
  if (e.type === 'krach') return `krach en ${e.annee} comme en 2008`;
  return `${EVENEMENTS_MARCHE[e.type].toLowerCase()} ${periodeAffichee(periodeEvenementMarche(e))}`;
};

export const profilAffiche = (marche: MarcheSaisi, champs: readonly ChampMarche[]) => {
  const p = profilDe(marche, champs);
  return [p ? PROFILS_AFFICHES[p] : 'Personnalisé', ...marche.evenementsMarche.map(evenementMarcheAffiche)].join(', ');
};

const avancesAffiches = (marche: MarcheSaisi, champs: readonly ChampMarche[]) => {
  const { length: n } = avancesModifies(marche, champs);
  return n === 0 ? 'Paramètres avancés' : `Paramètres avancés, ${n} modifié${n > 1 ? 's' : ''}`;
};

const OPTIONS = (Object.keys(PROFILS_AFFICHES) as NomProfil[]).map((value) => ({ value, label: PROFILS_AFFICHES[value] }));

const OPTIONS_EVENEMENTS_MARCHE = (Object.keys(EVENEMENTS_MARCHE) as TypeEvenementMarche[]).map((value) => ({ value, label: EVENEMENTS_MARCHE[value] }));

const DUREES = [5, 10, 20, 30] as const;
const DUREE_DEFAUT = 10;

const EVENEMENTS_INITIAUX: Record<TypeEvenementMarche, (debut: number) => readonly EvenementMarche[]> = {
  aucun: () => [],
  krach: (annee) => [{ type: 'krach', annee }],
  stagnation: (debut) => [{ type: 'stagnation', debut, duree: DUREE_DEFAUT }],
  'crise-japonaise': (debut) => [{ type: 'crise-japonaise', debut }],
};

const SANS_BORNES = { min: 0, max: 0 };

const options = (valeurs: readonly number[], unite: string) => valeurs.map((v) => ({ value: String(v), label: `${v}${unite}` }));
const annees = (debut: number, fin: number) => Array.from({ length: Math.max(0, fin - debut + 1) }, (_, i) => debut + i);

function Choix({ libelle, valeur, valeurs, unite = '', erreur = null, onChange }: { libelle: string; valeur: number; valeurs: readonly number[]; unite?: string; erreur?: string | null; onChange: (v: number) => void }) {
  const proposees = valeurs.includes(valeur) ? valeurs : [valeur, ...valeurs];
  return <Ligne champ={{ type: 'choix', libelle, suffixe: '', bornes: SANS_BORNES, options: options(proposees, unite) }} valeur={String(valeur)} erreur={erreur} onValeur={(v) => onChange(Number(v))} />;
}

function EvenementsMarche({ fenetre, evenementsMarche, erreur, onChange }: { fenetre: Fenetre; evenementsMarche: readonly EvenementMarche[]; erreur: string | null; onChange: (e: readonly EvenementMarche[]) => void }) {
  const actuel = evenementsMarche[0];
  const type: TypeEvenementMarche = actuel?.type ?? 'aucun';
  return (
    <section className={styles.groupe} aria-label="Événement de marché">
      <Ligne champ={{ type: 'choix', libelle: 'Événement de marché', suffixe: '', bornes: SANS_BORNES, options: OPTIONS_EVENEMENTS_MARCHE }} valeur={type} erreur={null} onValeur={(v) => onChange(EVENEMENTS_INITIAUX[v as TypeEvenementMarche](fenetre.debut))} />
      {actuel?.type === 'krach' && <Choix libelle="Année du krach" valeur={actuel.annee} valeurs={annees(fenetre.debut, fenetre.fin)} erreur={erreur} onChange={(annee) => onChange([{ type: 'krach', annee }])} />}
      {actuel?.type === 'crise-japonaise' && (
        <Choix libelle="Début de la crise" valeur={actuel.debut} valeurs={annees(fenetre.debut, fenetre.fin - DUREE_CRISE_JAPONAISE + 1)} erreur={erreur} onChange={(debut) => onChange([{ ...actuel, debut }])} />
      )}
      {actuel?.type === 'stagnation' && (
        <>
          <Choix libelle="Début de la stagnation" valeur={actuel.debut} valeurs={annees(fenetre.debut, fenetre.fin - actuel.duree + 1)} erreur={erreur} onChange={(debut) => onChange([{ ...actuel, debut }])} />
          <Choix
            libelle="Durée de la stagnation"
            unite={'\u00a0ans'}
            valeur={actuel.duree}
            valeurs={DUREES.filter((d) => d <= fenetre.fin - fenetre.debut + 1)}
            onChange={(duree) => onChange([{ ...actuel, duree, debut: Math.max(fenetre.debut, Math.min(actuel.debut, fenetre.fin - duree + 1)) }])}
          />
        </>
      )}
    </section>
  );
}

function Profils({ marche, champs, onMarche }: { marche: MarcheSaisi; champs: readonly ChampMarche[]; onMarche: (m: MarcheSaisi) => void }) {
  const profils = useRef<HTMLDivElement>(null);
  const retablir = () => {
    profils.current?.querySelector<HTMLInputElement>(`input[value="${PROFIL_PAR_DEFAUT}"]`)?.focus();
    onMarche(retablirMarche(marche, champs));
  };
  return (
    <div className={styles.groupe} ref={profils}>
      <Segmented<NomProfil | 'personnalise'>
        legend="Hypothèses de marché"
        options={OPTIONS}
        value={profilDesTaux(marche) ?? 'personnalise'}
        onChange={(p) => p !== 'personnalise' && onMarche(changerProfil(marche, p))}
        fill
      />
      <Section titre={profilAffiche(marche, champs)} niveau={3} annonce className={styles.etat}>
        {!estParDefaut(marche, champs) && (
          <button type="button" className={`${styles.actionDeSection} ${styles.retablir}`} onClick={retablir}>
            Rétablir les valeurs par défaut
          </button>
        )}
      </Section>
    </div>
  );
}

export function ChampsMarche({ marche, champs, fenetre, erreurs, onMarche }: { marche: MarcheSaisi; champs: readonly ChampMarche[]; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void }) {
  const erreurDe = (id: Erreur['id']) => erreurs.find((e) => e.id === id)?.message ?? null;
  const rendre = (c: ChampMarche) => {
    const p = portee(c, marche.evenementsMarche, fenetre);
    return <Ligne key={c.id} champ={{ ...c, precision: porteeAffichee(p) }} valeur={c.valeur(marche)} erreur={erreurDe(c.id)} bloque={p.sansEffet} onValeur={(v) => onMarche(c.ecrire(marche, v))} />;
  };
  const avances = champs.filter((c) => !c.principal);
  return (
    <>
      <Profils marche={marche} champs={champs} onMarche={onMarche} />
      <section aria-label="Hypothèses de marché">{champs.filter((c) => c.principal).map(rendre)}</section>
      {fenetre ? (
        <EvenementsMarche fenetre={fenetre} evenementsMarche={marche.evenementsMarche} erreur={erreurDe(ID_EVENEMENTS_MARCHE)} onChange={(evenementsMarche) => onMarche({ ...marche, evenementsMarche })} />
      ) : (
        <p className={styles.note}>Renseignez votre âge pour appliquer un événement de marché.</p>
      )}
      {tauxImposesAffiches(marche).map((p) => (
        <Faits key={p.debut} titre={`Taux imposés ${periodeAffichee(p)}`} faits={p.taux} />
      ))}
      <Repli titre={avancesAffiches(marche, champs)} force={avances.some((c) => erreurDe(c.id) !== null)}>
        {avances.map(rendre)}
      </Repli>
    </>
  );
}
