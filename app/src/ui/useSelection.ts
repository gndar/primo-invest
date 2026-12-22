import { useState } from 'react';
import { palette } from '../tokens/tokens';

const MAX = 3;
const COULEURS = [palette.blue, palette.peach, palette.pink] as const;

type Choisie = { readonly id: string; readonly couleur: string };

export function useSelection(groupe: string, initiale: readonly string[]) {
  const [parGroupe, setParGroupe] = useState<Readonly<Record<string, readonly Choisie[]>>>({});
  const retenues = parGroupe[groupe] ?? [];
  const setChoisies = (suivantes: (c: readonly Choisie[]) => readonly Choisie[]) => setParGroupe((g) => ({ ...g, [groupe]: suivantes(g[groupe] ?? []) }));
  const choisies = retenues.length > 0 ? retenues : initiale.slice(0, MAX).map((id, i) => ({ id, couleur: COULEURS[i] ?? COULEURS[0] }));
  if (retenues.length === 0 && choisies.length > 0) setChoisies(() => choisies);
  const basculer = (id: string) =>
    setChoisies((c) => {
      if (c.some((x) => x.id === id)) return c.length > 1 ? c.filter((x) => x.id !== id) : c;
      const gardees = c.length >= MAX ? c.slice(1) : c;
      const couleur = COULEURS.find((k) => !gardees.some((x) => x.couleur === k)) ?? COULEURS[0];
      return [...gardees, { id, couleur }];
    });
  return { choisies, basculer, couleurs: new Map(choisies.map((x) => [x.id, x.couleur])) };
}
