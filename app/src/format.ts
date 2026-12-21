const nombre = (max: number, min = max) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max });
const MOINS = '\u2212';
const fine = (s: string) => s.replace(/[\u00a0 ]/g, '\u202f');
export const signe = (v: number) => (v < 0 ? MOINS : '');

export function eurosCompacts(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000) return fine(`${signe(v)}${nombre(2).format(a / 1_000_000)}M€`);
  if (a >= 1000) return fine(`${signe(v)}${nombre(0).format(a / 1000)}k€`);
  return fine(`${signe(v)}${nombre(0).format(a)}€`);
}

const auDessus = (v: number, pas: number) => Math.ceil(Number((v / pas).toFixed(6))) * pas;

export const eurosCompactsAuDessus = (v: number) => eurosCompacts(auDessus(v, v >= 1_000_000 ? 10_000 : v >= 1000 ? 1000 : 1));

export const euros = (v: number) => fine(`${signe(v)}${nombre(0).format(Math.abs(v))}€`);
export const eurosAuDessus = (v: number) => euros(auDessus(v, 1));
export const eurosParMois = (v: number) => `${euros(v)}/mois`;
export const eurosParAn = (v: number) => `${euros(v)}/an`;
const CHIFFRES_SAISIS = 9;

export const pourcentage = (v: number) => fine(`${nombre(1, 0).format(v * 100)}%`);
export const pourcentageAuDessus = (v: number) => pourcentage(auDessus(v, 0.001));

export function axe(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return '0';
  return fine(a >= 1_000_000 ? `${signe(v)}${nombre(2, 0).format(a / 1_000_000)}M` : `${signe(v)}${nombre(0).format(a / 1000)}k`);
}

export const nombreExact = (v: number) => fine(`${signe(v)}${nombre(CHIFFRES_SAISIS, 0).format(Math.abs(v))}`);
export const taux = (v: number) => `${nombreExact(v * 100)}%`;
export const uniteCollee = (suffixe: string) => /^[€%]/.test(suffixe) || suffixe === '';
export const avecUnite = (v: number, suffixe: string) => `${nombreExact(v)}${uniteCollee(suffixe) ? '' : '\u202f'}${suffixe}`;
