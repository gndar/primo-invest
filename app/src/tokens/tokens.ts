const bg = '#000000';
const surface1 = '#121212';
const textSecondary = '#A3A3A3';
const textPrimary = '#EDEDED';

export const color = {
  bg,
  surface1,
  surface2: '#1F1F1F',
  chrome: bg,
  border: '#262626',
  textPrimary,
  textSecondary,
  textTertiary: '#8A8A8A',
  accent: '#FFFFFF',
  accentContrast: bg,
  surface2Hover: '#252525',
} as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;
export const tapTarget = 44;

export const palette = {
  green: '#31CE01',
  yellow: '#FFCA00',
  orange: '#FF8A3D',
  red: '#FF4D4D',
  slate: '#8FA3BF',
  cyan: '#3FC7E0',
  magenta: '#D94DFF',
  blue: '#6A86FF',
  peach: '#FFAB94',
  lavender: '#B9A6FF',
  pink: '#F28AD9',
} as const;

export const state = {
  good: palette.green,
  fair: palette.yellow,
  poor: palette.orange,
  bad: palette.red,
} as const;

export const series = [palette.blue, palette.peach, palette.lavender, palette.cyan, palette.pink] as const;

export const chart = {
  stroke: 2,
  height: { page: 200, sheet: 160 },
  dot: 3,
  axisWidth: 44,
  marginTop: space[2],
  marginRight: space[2],
} as const;

export const opacity = {
  scrim: 0.6,
  dimmed: 0.5,
} as const;

export const font = {
  family: 'Inter Variable',
  fallback: 'system-ui, sans-serif',
} as const;

export const weight = {
  regular: 400,
  strong: 600,
} as const;

export const tracking = {
  snug: '-0.015em',
  normal: '0',
} as const;

const body = { size: 16, line: 22, weight: weight.regular, tracking: tracking.normal } as const;

export const type = {
  title: { size: 24, line: 30, weight: weight.regular, tracking: tracking.snug },
  heading: { size: 17, line: 22, weight: weight.regular, tracking: tracking.snug },
  body,
  reading: { ...body, line: 26 },
  label: { size: 14, line: 18, weight: weight.regular, tracking: tracking.normal },
  meta: { size: 12, line: 16, weight: weight.regular, tracking: tracking.normal },
  input: body,
} as const;

export const radius = {
  block: 24,
  inner: 8,
  segment: 4,
} as const;

export const border = {
  hairline: 0.5,
} as const;

export const layout = {
  breakpoint: 768,
  frameMax: 704,
  pageInline: { base: space[4], wide: space[6] },
  gutter: { base: space[5], wide: space[6] },
  safeBottom: 'env(safe-area-inset-bottom, 0px)',
} as const;

export const sheet = {
  handle: { width: 36, height: 4 },
  maxBlock: 0.92,
} as const;

export const zIndex = {
  chrome: 2,
} as const;

export const icon = {
  stroke: 1.5,
  size: { chrome: 24, card: 20, body: 18, label: 16 },
} as const;

export const control = {
  height: 36,
  segment: 28,
} as const;

export const motion = {
  duration: { fast: 120, base: 200, slow: 320 },
  ease: {
    out: [0.2, 0, 0, 1],
    in: [0.3, 0, 1, 1],
  },
  shift: space[4],
} as const;

export const logo = {
  color: textPrimary,
  background: bg,
  strokeIcon: 2,
  strokeSmall: 2.5,
  pwaScale: 14,
} as const;

export const tokens = {
  color,
  palette,
  state,
  series,
  chart,
  opacity,
  font,
  weight,
  tracking,
  type,
  space,
  tapTarget,
  radius,
  border,
  layout,
  sheet,
  zIndex,
  icon,
  control,
  motion,
  logo,
} as const;
