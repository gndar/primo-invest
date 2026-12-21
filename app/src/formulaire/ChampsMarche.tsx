import { useRef } from 'react';
import { DUREE_CRISE_JAPONAISE, periodeEvenementMarche, TAUX_KRACH, type NomProfil, type Periode } from '../moteur/simuler';
import { SANS_BORNES } from '../saisie/champs';
import { champsKrachDe, portee, tauxImposesAffiches, type ChampMarche, type MarcheAffiche, type Portee } from '../saisie/champsMarche';
import { avancesModifies, changerProfil, estParDefaut, PROFIL_PAR_DEFAUT, profilDe, profilDesTaux, retablirMarche, type EvenementMarcheSaisi, type MarcheSaisi } from '../saisie/marche';
import { ID_EVENEMENTS_MARCHE, type Erreur, type Fenetre } from '../saisie/verifier';
import { Faits } from '../ui/Faits';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { Ligne } from './Ligne';
import styles from './Formulaire.module.css';
import { Repli } from './Repli';
import { Retablir } from './Retablir';

const PROFILS_AFFICHES: Record<NomProfil, string> = { pessimiste: 'Pessimiste', prudent: 'Prudent', favorable: 'Favorable' };

type TypeEvenementMarche = 'aucun' | EvenementMarcheSaisi['type'];

const EVENEMENTS_MARCHE: Record<TypeEvenementMarche, string> = {
  aucun: 'Aucun',
  krach: 'Krach',
  stagnation: 'Stagnation',
  'crise-japonaise': 'Crise à la japonaise',
};

const anneesAffichees = ({ debut, fin }: Periode) => (debut === fin ? `${debut}` : `${debut} à ${fin}`);
const periodeAffichee = (p: Periode) => `${p.debut === p.fin ? 'en' : 'de'} ${anneesAffichees(p)}`;

const porteeAffichee = ({ remplacements, remplacePartout }: Portee) => {
  if (remplacePartout) return 'Taux remplacé pendant toute la période simulée';
  return remplacements.length > 0 ? `Hors ${remplacements.map(anneesAffichees).join(' et ')}` : null;
};

const evenementMarcheAffiche = (e: EvenementMarcheSaisi) => `${EVENEMENTS_MARCHE[e.type].toLowerCase()} ${periodeAffichee(periodeEvenementMarche(e))}`;

const nomDuProfil = (affiche: MarcheAffiche) => {
  const p = profilDe(affiche);
  return p ? PROFILS_AFFICHES[p] : 'Personnalisé';
};

const profilAffiche = (affiche: MarcheAffiche) => [nomDuProfil(affiche), ...affiche.marche.evenementsMarche.map(evenementMarcheAffiche)].join(', ');

const MOTS_EVENEMENTS_MARCHE: Record<EvenementMarcheSaisi['type'], string> = { krach: 'Krach', stagnation: 'Stagnation', 'crise-japonaise': 'Crise' };

export const marcheEnUnMot = (affiche: MarcheAffiche) => {
  const evenement = affiche.marche.evenementsMarche[0];
  return evenement ? MOTS_EVENEMENTS_MARCHE[evenement.type] : nomDuProfil(affiche);
};

const avancesAffiches = (affiche: MarcheAffiche) => {
  const { length: n } = avancesModifies(affiche);
  return n === 0 ? 'Paramètres avancés' : `Paramètres avancés, ${n} modifié${n > 1 ? 's' : ''}`;
};

const OPTIONS = (Object.keys(PROFILS_AFFICHES) as NomProfil[]).map((value) => ({ value, label: PROFILS_AFFICHES[value] }));

const OPTIONS_EVENEMENTS_MARCHE = (Object.keys(EVENEMENTS_MARCHE) as TypeEvenementMarche[]).map((value) => ({ value, label: EVENEMENTS_MARCHE[value] }));

const DUREES = [5, 10, 20, 30] as const;
const DUREE_DEFAUT = 10;

const EVENEMENTS_INITIAUX: Record<TypeEvenementMarche, (debut: number) => readonly EvenementMarcheSaisi[]> = {
  aucun: () => [],
  krach: (annee) => [{ type: 'krach', annee, ...TAUX_KRACH }],
  stagnation: (debut) => [{ type: 'stagnation', debut, duree: DUREE_DEFAUT }],
  'crise-japonaise': (debut) => [{ type: 'crise-japonaise', debut }],
};

const options = (valeurs: readonly number[], unite: string) => valeurs.map((v) => ({ value: String(v), label: `${v}${unite}` }));
const annees = (debut: number, fin: number) => Array.from({ length: Math.max(0, fin - debut + 1) }, (_, i) => debut + i);

function Choix({ libelle, valeur, valeurs, unite = '', erreur = null, onChange }: { libelle: string; valeur: number; valeurs: readonly number[]; unite?: string; erreur?: string | null; onChange: (v: number) => void }) {
  const proposees = valeurs.includes(valeur) ? valeurs : [valeur, ...valeurs];
  return <Ligne champ={{ type: 'choix', libelle, suffixe: '', bornes: SANS_BORNES, options: options(proposees, unite) }} valeur={String(valeur)} erreur={erreur} onValeur={(v) => onChange(Number(v))} />;
}

function EvenementsMarche({ fenetre, marche, erreurDe, onMarche }: { fenetre: Fenetre; marche: MarcheSaisi; erreurDe: (id: Erreur['id']) => string | null; onMarche: (m: MarcheSaisi) => void }) {
  const { evenementsMarche } = marche;
  const erreur = erreurDe(ID_EVENEMENTS_MARCHE);
  const onChange = (e: readonly EvenementMarcheSaisi[]) => onMarche({ ...marche, evenementsMarche: e });
  const actuel = evenementsMarche[0];
  const type: TypeEvenementMarche = actuel?.type ?? 'aucun';
  return (
    <Section titre="Événement de marché" niveau={3}>
      <Ligne champ={{ type: 'choix', libelle: 'Type', suffixe: '', bornes: SANS_BORNES, options: OPTIONS_EVENEMENTS_MARCHE }} valeur={type} erreur={null} onValeur={(v) => onChange(EVENEMENTS_INITIAUX[v as TypeEvenementMarche](fenetre.debut))} />
      {actuel?.type === 'krach' && <Choix libelle="Année du krach" valeur={actuel.annee} valeurs={annees(fenetre.debut, fenetre.fin)} erreur={erreur} onChange={(annee) => onChange([{ ...actuel, annee }])} />}
      {champsKrachDe(marche).map((c) => (
        <Ligne key={c.id} champ={c} valeur={c.valeur(marche)} erreur={erreurDe(c.id)} onValeur={(v) => onMarche(c.ecrire(marche, v))} />
      ))}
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
    </Section>
  );
}

function Profils({ affiche, onMarche }: { affiche: MarcheAffiche; onMarche: (m: MarcheSaisi) => void }) {
  const profils = useRef<HTMLDivElement>(null);
  const retablir = () => {
    profils.current?.querySelector<HTMLInputElement>(`input[value="${PROFIL_PAR_DEFAUT}"]`)?.focus();
    onMarche(retablirMarche(affiche));
  };
  return (
    <div className={styles.groupe} ref={profils}>
      <Segmented<NomProfil | 'personnalise'>
        legend="Hypothèses de marché"
        options={OPTIONS}
        value={profilDesTaux(affiche.marche) ?? 'personnalise'}
        onChange={(p) => p !== 'personnalise' && onMarche(changerProfil(affiche.marche, p))}
        fill
      />
      <Section titre={profilAffiche(affiche)} niveau={3} annonce actions={!estParDefaut(affiche) && <Retablir valeurs="par défaut" onRetablir={retablir} />} />
    </div>
  );
}

export function ChampsMarche({ affiche, fenetre, erreurs, onMarche }: { affiche: MarcheAffiche; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void }) {
  const { marche, champs } = affiche;
  const erreurDe = (id: Erreur['id']) => erreurs.find((e) => e.id === id)?.message ?? null;
  const rendre = (c: ChampMarche) => {
    const p = portee(c, marche.evenementsMarche, fenetre);
    return <Ligne key={c.id} champ={{ ...c, precision: porteeAffichee(p) }} valeur={c.valeur(marche)} erreur={erreurDe(c.id)} bloque={p.remplacePartout} onValeur={(v) => onMarche(c.ecrire(marche, v))} />;
  };
  const avances = champs.filter((c) => !c.principal);
  return (
    <>
      <Profils affiche={affiche} onMarche={onMarche} />
      <Section titre="Taux saisis" niveau={3}>
        {champs.filter((c) => c.principal).map(rendre)}
      </Section>
      {fenetre ? (
        <EvenementsMarche fenetre={fenetre} marche={marche} erreurDe={erreurDe} onMarche={onMarche} />
      ) : (
        <p className={styles.note}>Renseignez votre âge pour appliquer un événement de marché.</p>
      )}
      {tauxImposesAffiches(marche).map((p) => (
        <Faits key={p.debut} titre={`Taux imposés ${periodeAffichee(p)}`} faits={p.taux} />
      ))}
      <Repli titre={avancesAffiches(affiche)} force={avances.some((c) => erreurDe(c.id) !== null)}>
        {avances.map(rendre)}
      </Repli>
    </>
  );
}
