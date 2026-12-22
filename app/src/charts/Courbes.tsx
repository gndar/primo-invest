import { useLayoutEffect, useRef, useState } from 'react';
import { Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer } from 'recharts';
import { chart, color, motion } from '../tokens/tokens';
import { easeOut, play, reducedMotion } from '../ui/motion';
import { axes, Lecture, marges, type Fenetre } from './axes';
import { echelle } from './echelle';

export type Serie = { readonly id: string; readonly couleur: string; readonly valeurs: readonly number[]; readonly annees?: readonly number[] };
type Affichee = Serie & { readonly sortante?: boolean };

const DERRIERE_LES_COURBES = 300;

const classeDe = (id: string) => `courbe-${id.replace(/[^a-z0-9]/gi, '-')}`;

const pointsDe = ({ id, couleur, annees }: Serie) =>
  annees !== undefined &&
  annees.length > 0 &&
  (({ cx, cy, payload }: { cx?: number; cy?: number; payload: { annee: number } }) =>
    annees.includes(payload.annee) ? <circle className={`${classeDe(id)} point-evenement`} data-serie={id} cx={cx} cy={cy} r={chart.dot} fill={couleur} stroke={color.bg} /> : null);

export function Courbes({
  label,
  series,
  anneesCommunes = [],
  fenetre,
  repere,
  lue,
  onLire,
}: {
  label: string;
  series: readonly Serie[];
  anneesCommunes?: readonly number[];
  fenetre: Fenetre;
  repere: number;
  lue: number | null;
  onLire: (annee: number | null) => void;
}) {
  const toutes = series.flatMap((s) => s.valeurs);
  const e = echelle(toutes.length ? Math.min(...toutes) : 0, toutes.length ? Math.max(...toutes) : 1);
  const [affichees, setAffichees] = useState<readonly Affichee[]>(series);
  const avant = useRef({ affichees: series as readonly Affichee[], domaine: e.domaine });
  const racine = useRef<HTMLDivElement>(null);
  const cle = JSON.stringify([series.map((s) => [s.id, s.couleur, s.valeurs, s.annees]), e.domaine]);
  useLayoutEffect(() => {
    const prec = avant.current;
    const [bas0, haut0] = prec.domaine;
    const [bas1, haut1] = e.domaine;
    const reprojeter = (v: number) => bas1 + ((v - bas0) / (haut0 - bas0)) * (haut1 - bas1);
    const reduit = reducedMotion();
    const ids = new Set(series.map((s) => s.id));
    const sortantes = prec.affichees.filter((s) => !ids.has(s.id) && !s.sortante).map((s) => ({ ...s, valeurs: s.valeurs.map(reprojeter), sortante: true }));
    const departs = new Map(prec.affichees.filter((s) => !s.sortante).map((s) => [s.id, s.valeurs.map(reprojeter)]));
    const entrantes = series.filter((s) => !departs.has(s.id)).map((s) => s.id);
    const initiales = series.map((s) => ({ ...s, valeurs: departs.get(s.id) ?? s.valeurs }));
    setAffichees([...initiales, ...sortantes]);
    avant.current = { affichees: initiales, domaine: e.domaine };
    const t0 = performance.now();
    let image = 0;
    const pas = (maintenant: number) => {
      const k = reduit ? 1 : Math.min(1, (maintenant - t0) / motion.duration.slow);
      const f = easeOut(k);
      const suivantes = series.map((s) => {
        const depart = departs.get(s.id);
        return depart ? { ...s, valeurs: s.valeurs.map((v, i) => (depart[i] ?? v) + (v - (depart[i] ?? v)) * f) } : s;
      });
      const enSortie = maintenant - t0 < motion.duration.fast;
      setAffichees([...suivantes, ...(enSortie ? sortantes : [])]);
      avant.current = { affichees: suivantes, domaine: e.domaine };
      if (k < 1 || enSortie) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    const fondus = requestAnimationFrame(() => {
      const el = racine.current;
      if (!el) return;
      for (const id of entrantes) {
        for (const g of el.querySelectorAll(`.${classeDe(id)}`)) void play(g, { from: { opacity: 0 }, to: { opacity: 1 }, duration: 'base', ease: 'out', reduced: 'fade' });
      }
      for (const s of sortantes) {
        for (const g of el.querySelectorAll(`.${classeDe(s.id)}`)) void play(g, { from: { opacity: 1 }, to: { opacity: 0 }, duration: 'fast', ease: 'in', reduced: 'fade' });
      }
    });
    return () => {
      cancelAnimationFrame(image);
      cancelAnimationFrame(fondus);
    };
  }, [cle]);
  const lignes = Array.from({ length: fenetre.fin - fenetre.debut + 1 }, (_, i) => ({
    annee: fenetre.debut + i,
    ...Object.fromEntries(affichees.map((s) => [s.id, s.valeurs[i]])),
  }));
  return (
    <div ref={racine}>
      <Lecture label={label} fenetre={fenetre} onLire={onLire}>
        <ResponsiveContainer width="100%" height={chart.height.page}>
          <LineChart data={lignes} margin={marges}>
            {axes({ min: e.domaine[0], max: e.domaine[1], fenetre })}
            <ReferenceLine x={lue ?? repere} stroke={lue === null ? color.textSecondary : color.textPrimary} strokeWidth={1} />
            {[...new Set(anneesCommunes)].map((annee) => (
              <ReferenceDot key={annee} className="point-commun" x={annee} y={e.domaine[0]} r={chart.dot} fill={color.textTertiary} stroke={color.bg} zIndex={DERRIERE_LES_COURBES} />
            ))}
            {[...affichees].reverse().map((s) => (
              <Line
                key={s.id}
                className={classeDe(s.id)}
                dataKey={s.id}
                type="monotone"
                stroke={s.couleur}
                strokeWidth={chart.stroke}
                dot={pointsDe(s)}
                activeDot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Lecture>
    </div>
  );
}
