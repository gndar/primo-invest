import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { CartesianGrid, XAxis, YAxis } from 'recharts';
import { axe } from '../format';
import { border, chart, color, type } from '../tokens/tokens';
import styles from './charts.module.css';
import { echelle, graduationsAnnees } from './echelle';

export const marges = { top: chart.marginTop, right: chart.marginRight, bottom: 0, left: 0 };

export type Fenetre = { readonly debut: number; readonly fin: number };

export function axes({ min, max, fenetre }: { min: number; max: number; fenetre: Fenetre }) {
  const e = echelle(min, max);
  return [
    <CartesianGrid key="grille" vertical={false} horizontalValues={e.graduations} stroke={color.border} strokeWidth={border.hairline} />,
    <XAxis
      key="x"
      dataKey="annee"
      type="number"
      domain={[fenetre.debut, fenetre.fin]}
      ticks={graduationsAnnees(fenetre)}
      tickLine={false}
      axisLine={false}
      interval={0}
      tick={(p: { x: number | string; y: number | string; payload: { value: number } }) => (
        <text
          x={Number(p.x)}
          y={Number(p.y)}
          dy={type.meta.size}
          textAnchor="middle"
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
