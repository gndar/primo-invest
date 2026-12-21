import { lazy, Suspense, type ComponentProps } from 'react';
import { chart } from '../tokens/tokens';

const CourbesChargees = lazy(() => import('./Courbes').then((m) => ({ default: m.Courbes })));
const EmpileCharge = lazy(() => import('./Empile').then((m) => ({ default: m.Empile })));

const Place = ({ hauteur }: { hauteur: number }) => <div style={{ blockSize: hauteur }} aria-hidden="true" />;

export function Courbes(props: ComponentProps<typeof CourbesChargees>) {
  return (
    <Suspense fallback={<Place hauteur={chart.height.page} />}>
      <CourbesChargees {...props} />
    </Suspense>
  );
}

export function Empile(props: ComponentProps<typeof EmpileCharge>) {
  return (
    <Suspense fallback={<Place hauteur={chart.height.sheet} />}>
      <EmpileCharge {...props} />
    </Suspense>
  );
}
