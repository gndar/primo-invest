import { Segmented } from '../ui/Segmented';
import type { Unite } from './donnees';

const UNITES = [
  { value: 'constants', label: '€ constants' },
  { value: 'courants', label: '€ courants' },
] as const;

export function ChoixUnite({ unite, onUnite }: { unite: Unite; onUnite: (u: Unite) => void }) {
  return <Segmented legend="Unité" options={UNITES} value={unite} onChange={onUnite} />;
}
