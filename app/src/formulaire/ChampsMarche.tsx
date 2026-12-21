import type { NomProfil, StressTest } from '../moteur/simuler';
import { CHAMPS_MARCHE, type ChampMarche } from '../saisie/champsMarche';
import { marcheDuProfil, profilDe, type MarcheSaisi } from '../saisie/marche';
import { ID_STRESS_TEST, type Erreur, type Fenetre } from '../saisie/verifier';
import { Segmented } from '../ui/Segmented';
import { Ligne } from './Ligne';
import styles from './Formulaire.module.css';
import { Repli } from './Repli';

const PROFILS_AFFICHES: Record<NomProfil, string> = { prudent: 'Prudent', central: 'Central', favorable: 'Favorable' };

const stressTestAffiche = (s: StressTest) => (s.type === 'krach' ? `krach en ${s.annee}` : `stagnation de ${s.debut} à ${s.debut + s.duree - 1}`);

export const profilAffiche = (marche: MarcheSaisi) => {
  const p = profilDe(marche);
  return [p ? PROFILS_AFFICHES[p] : 'Personnalisé', ...marche.stressTests.map(stressTestAffiche)].join(', ');
};

const OPTIONS = (Object.keys(PROFILS_AFFICHES) as NomProfil[]).map((value) => ({ value, label: PROFILS_AFFICHES[value] }));

type TypeStress = 'aucun' | StressTest['type'];

const STRESS: readonly { value: TypeStress; label: string }[] = [
  { value: 'aucun', label: 'Aucun' },
  { value: 'krach', label: 'Krach' },
  { value: 'stagnation', label: 'Stagnation' },
];

const DUREES = [5, 10, 20, 30] as const;
const DUREE_DEFAUT = 10;

const SANS_BORNES = { min: 0, max: 0 };

const options = (valeurs: readonly number[], unite: string) => valeurs.map((v) => ({ value: String(v), label: `${v}${unite}` }));
const annees = (debut: number, fin: number) => Array.from({ length: Math.max(0, fin - debut + 1) }, (_, i) => debut + i);

function Choix({ libelle, valeur, valeurs, unite = '', erreur = null, onChange }: { libelle: string; valeur: number; valeurs: readonly number[]; unite?: string; erreur?: string | null; onChange: (v: number) => void }) {
  const proposees = valeurs.includes(valeur) ? valeurs : [valeur, ...valeurs];
  return <Ligne champ={{ type: 'choix', libelle, suffixe: '', bornes: SANS_BORNES, options: options(proposees, unite) }} valeur={String(valeur)} erreur={erreur} onValeur={(v) => onChange(Number(v))} />;
}

function StressTests({ fenetre, stressTests, erreur, onChange }: { fenetre: Fenetre; stressTests: readonly StressTest[]; erreur: string | null; onChange: (s: readonly StressTest[]) => void }) {
  const actuel = stressTests[0];
  const type: TypeStress = actuel?.type ?? 'aucun';
  const choisir = (t: TypeStress) => {
    if (t === 'aucun') onChange([]);
    else if (t === 'krach') onChange([{ type: 'krach', annee: fenetre.debut }]);
    else onChange([{ type: 'stagnation', debut: fenetre.debut, duree: DUREE_DEFAUT }]);
  };
  return (
    <section className={styles.groupe} aria-label="Stress test">
      <h3 className={styles.titre}>Stress test</h3>
      <Segmented legend="Stress test" options={STRESS} value={type} onChange={choisir} fill />
      {actuel?.type === 'krach' && <Choix libelle="Année du krach" valeur={actuel.annee} valeurs={annees(fenetre.debut, fenetre.fin)} erreur={erreur} onChange={(annee) => onChange([{ type: 'krach', annee }])} />}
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

export function ChampsMarche({ marche, fenetre, erreurs, onMarche }: { marche: MarcheSaisi; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void }) {
  const erreurDe = (id: Erreur['id']) => erreurs.find((e) => e.id === id)?.message ?? null;
  const rendre = (c: ChampMarche) => <Ligne key={c.id} champ={c} valeur={c.valeur(marche)} erreur={erreurDe(c.id)} onValeur={(v) => onMarche(c.ecrire(marche, v))} />;
  const avances = CHAMPS_MARCHE.filter((c) => !c.principal);
  return (
    <>
      <Segmented<NomProfil | 'personnalise'>
        legend="Hypothèses de marché"
        options={OPTIONS}
        value={profilDe(marche) ?? 'personnalise'}
        onChange={(p) => p !== 'personnalise' && onMarche({ ...marcheDuProfil(p), stressTests: marche.stressTests })}
        fill
      />
      <section aria-label="Hypothèses de marché">{CHAMPS_MARCHE.filter((c) => c.principal).map(rendre)}</section>
      {fenetre ? (
        <StressTests fenetre={fenetre} stressTests={marche.stressTests} erreur={erreurDe(ID_STRESS_TEST)} onChange={(stressTests) => onMarche({ ...marche, stressTests })} />
      ) : (
        <p className={styles.note}>Renseignez votre âge pour appliquer un stress test.</p>
      )}
      <Repli titre="Paramètres avancés" force={avances.some((c) => erreurDe(c.id) !== null)}>
        {avances.map(rendre)}
      </Repli>
    </>
  );
}
