import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { CartesianGrid, XAxis, YAxis } from 'recharts';
import { axe } from '../format';
import { border, chart, color, type } from '../tokens/tokens';
import styles from './charts.module.css';

export const marges = { top: chart.marginTop, right: chart.marginRight, bottom: 0, left: 0 };

export type Fenetre = { readonly debut: number; readonly fin: number };

export function echelle(min: number, max: number) {
  const etendue = Math.max(max, -min);
  const pas = etendue > 1_500_000 ? 500_000 : etendue > 600_000 ? 250_000 : etendue > 250_000 ? 100_000 : 50_000;
  const bas = Math.min(0, Math.floor(min / pas) * pas);
  const haut = Math.max(pas, Math.ceil(max / pas) * pas);
  const graduations: number[] = [];
  for (let v = bas; v <= haut; v += pas) graduations.push(v);
  return { domaine: [bas, haut] as [number, number], graduations };
}

export function axes({ min, max, fenetre }: { min: number; max: number; fenetre: Fenetre }) {
  const e = echelle(min, max);
  const span = fenetre.fin - fenetre.debut;
  const tous = span >= 20 ? 10 : 5;
  const annees = Array.from({ length: Math.floor(span / tous) + 1 }, (_, i) => fenetre.debut + i * tous);
  return [
    <CartesianGrid key="grille" vertical={false} stroke={color.border} strokeWidth={border.hairline} />,
    <XAxis
      key="x"
      dataKey="annee"
      type="number"
      domain={[fenetre.debut, fenetre.fin]}
      ticks={annees}
      tickLine={false}
      axisLine={false}
      interval={0}
      tick={(p: { x: number | string; y: number | string; payload: { value: number } }) => (
        <text
          x={Number(p.x)}
          y={Number(p.y)}
          dy={type.meta.size}
          textAnchor={p.payload.value === fenetre.debut ? 'start' : p.payload.value === fenetre.fin ? 'end' : 'middle'}
          fill={color.textTertiary}
          fontSize={type.meta.size}
        >
          {p.payload.value}
        </text>
      )}
    />,
    <YAxis
      key="y"
      domain={e.domaine}
      ticks={e.graduations}
      width={chart.axisWidth}
      tick={{ fill: color.textTertiary, fontSize: type.meta.size }}
      tickLine={false}
      axisLine={false}
      tickFormatter={axe}
      interval={0}
      allowDataOverflow
    />,
  ];
}

export function Lecture({ label, fenetre, onLire, children }: { label: string; fenetre: Fenetre; onLire: (annee: number | null) => void; children: ReactNode }) {
  const lire = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left - chart.axisWidth) / (r.width - chart.axisWidth - marges.right);
    onLire(fenetre.debut + Math.round(Math.min(1, Math.max(0, x)) * (fenetre.fin - fenetre.debut)));
  };
  const figure = useRef<HTMLElement>(null);
  const quitter = useRef(onLire);
  quitter.current = onLire;
  useEffect(() => {
    const el = figure.current;
    if (!el) return;
    const relacher = () => quitter.current(null);
    el.addEventListener('pointerleave', relacher);
    return () => el.removeEventListener('pointerleave', relacher);
  }, []);
  return (
    <figure
      ref={figure}
      role="img"
      aria-label={label}
      className={styles.lecture}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        lire(e);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || e.buttons !== 0) lire(e);
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== 'mouse') onLire(null);
      }}
      onPointerCancel={() => onLire(null)}
    >
      {children}
    </figure>
  );
}
