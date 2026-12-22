const INTERVALLES_MAX = 4;
const PAS_MIN = 1000;
const PAS_RONDS = [1, 2, 5, 10, 20, 50];

const avantZero = (min: number, pas: number) => Math.max(0, Math.floor(-min / pas));
const apresZero = (max: number, pas: number) => Math.max(0, Math.floor(max / pas));

export function echelle(min: number, max: number) {
  const etendue = Math.max(max, -min, PAS_MIN);
  const base = Math.max(PAS_MIN, 10 ** (Math.floor(Math.log10(etendue)) - 1));
  const pas = PAS_RONDS.map((r) => r * base).find((p) => avantZero(min, p) + apresZero(max, p) <= INTERVALLES_MAX) ?? etendue;
  const domaine: [number, number] = [Math.min(0, min), etendue === PAS_MIN ? PAS_MIN : Math.max(0, max)];
  const premiere = avantZero(domaine[0], pas);
  const graduations = Array.from({ length: premiere + apresZero(domaine[1], pas) + 1 }, (_, i) => (i - premiere) * pas);
  return { domaine, graduations };
}

export function graduationsAnnees({ debut, fin }: { readonly debut: number; readonly fin: number }) {
  const duree = fin - debut;
  const pas = duree > 60 ? 20 : duree >= 20 ? 10 : 5;
  return Array.from({ length: Math.floor(duree / pas) + 1 }, (_, i) => debut + i * pas);
}
