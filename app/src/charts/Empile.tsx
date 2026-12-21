import { Area, AreaChart, ReferenceLine, ResponsiveContainer } from 'recharts';
import { chart, color } from '../tokens/tokens';
import { axes, Lecture, marges, type Fenetre } from './axes';

export function Empile({
  label,
  liquide,
  immobilier,
  couleurs,
  fenetre,
  repere,
  onLire,
}: {
  label: string;
  liquide: readonly number[];
  immobilier: readonly number[];
  couleurs: { readonly liquide: string; readonly immobilier: string };
  fenetre: Fenetre;
  repere: number;
  onLire: (annee: number | null) => void;
}) {
  const lignes = liquide.map((l, i) => ({ annee: fenetre.debut + i, liquide: l, immobilier: immobilier[i] ?? 0 }));
  const hauts = lignes.map((r) => Math.max(0, r.liquide) + Math.max(0, r.immobilier));
  const bas = lignes.map((r) => Math.min(0, r.liquide) + Math.min(0, r.immobilier));
  return (
    <Lecture label={label} fenetre={fenetre} onLire={onLire}>
      <ResponsiveContainer width="100%" height={chart.height.sheet}>
        <AreaChart data={lignes} margin={marges} stackOffset="sign">
          {axes({ min: Math.min(...bas), max: Math.max(...hauts), fenetre })}
          <Area dataKey="immobilier" stackId="p" type="monotone" stroke="none" fill={couleurs.immobilier} fillOpacity={1} isAnimationActive={false} activeDot={false} />
          <Area dataKey="liquide" stackId="p" type="monotone" stroke="none" fill={couleurs.liquide} fillOpacity={1} isAnimationActive={false} activeDot={false} />
          <ReferenceLine x={repere} stroke={color.textPrimary} strokeWidth={1} />
        </AreaChart>
      </ResponsiveContainer>
    </Lecture>
  );
}
