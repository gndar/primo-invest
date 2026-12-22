import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { tokens } from '../src/tokens/tokens';
import { ICON_BOX, logoPath } from '../src/ui/icons';

type Kind = 'hex' | 'px' | 'unitless' | 'ms' | 'bezier' | 'raw' | 'dvh' | 'family' | 'responsive';

const RULES: [RegExp, Kind][] = [
  [/^(color|palette|state)\.[a-zA-Z0-9]+$/, 'hex'],
  [/^series\.\d+$/, 'hex'],
  [/^chart\.(stroke|dot|axisWidth|marginTop|marginRight|height\.[a-z]+)$/, 'px'],
  [/^opacity\./, 'unitless'],
  [/^font\.family$/, 'family'],
  [/^font\.fallback$/, 'raw'],
  [/^weight\./, 'unitless'],
  [/^tracking\./, 'raw'],
  [/^type\.[a-z]+\.(size|line)$/, 'px'],
  [/^type\.[a-z]+\.weight$/, 'unitless'],
  [/^type\.[a-z]+\.tracking$/, 'raw'],
  [/^space\.\d$/, 'px'],
  [/^tapTarget$/, 'px'],
  [/^radius\./, 'px'],
  [/^border\.hairline$/, 'px'],
  [/^layout\.(breakpoint|frameMax)$/, 'px'],
  [/^layout\.(pageInline|gutter)$/, 'responsive'],
  [/^layout\.safeBottom$/, 'raw'],
  [/^sheet\.handle\.(width|height)$/, 'px'],
  [/^sheet\.maxBlock$/, 'dvh'],
  [/^zIndex\./, 'unitless'],
  [/^icon\.stroke$/, 'unitless'],
  [/^icon\.size\./, 'px'],
  [/^control\./, 'px'],
  [/^motion\.duration\./, 'ms'],
  [/^motion\.ease\./, 'bezier'],
  [/^motion\.shift$/, 'px'],
  [/^logo\.(color|background)$/, 'hex'],
  [/^logo\.(strokeIcon|strokeSmall|pwaScale)$/, 'unitless'],
];

const HEX6 = /^#[0-9A-F]{6}$/;

type Decl = { name: string; value: string; wide?: string };

const kebab = (segment: string) =>
  segment
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([a-zA-Z])(\d)/g, '$1-$2')
    .toLowerCase();

function kindOf(path: string): Kind {
  const rule = RULES.find(([re]) => re.test(path));
  if (!rule) throw new Error(`tokens.ts : chemin sans unité déclarée dans tooling/tokens.ts : ${path}`);
  return rule[1];
}

function format(path: string, kind: Kind, value: unknown): Decl {
  const name = `--${path.split('.').map(kebab).join('-')}`;
  const fail = (): never => {
    throw new Error(`tokens.ts : valeur refusée pour ${path} (${kind}) : ${JSON.stringify(value)}`);
  };
  const number = (unit: string) => (typeof value === 'number' ? { name, value: `${value}${unit}` } : fail());
  switch (kind) {
    case 'hex':
      return typeof value === 'string' && HEX6.test(value) ? { name, value } : fail();
    case 'px':
      return number('px');
    case 'unitless':
      return number('');
    case 'ms':
      return number('ms');
    case 'dvh':
      return typeof value === 'number' ? { name, value: `${Math.round(value * 100)}dvh` } : fail();
    case 'raw':
      return typeof value === 'string' ? { name, value } : fail();
    case 'family':
      return typeof value === 'string' ? { name, value: `'${value}', 'Inter Fallback'` } : fail();
    case 'bezier':
      return Array.isArray(value) && value.length === 4 && value.every((n) => typeof n === 'number')
        ? { name, value: `cubic-bezier(${value.join(', ')})` }
        : fail();
    case 'responsive': {
      const v = value as { base?: unknown; wide?: unknown };
      return typeof v.base === 'number' && typeof v.wide === 'number' ? { name, value: `${v.base}px`, wide: `${v.wide}px` } : fail();
    }
  }
}

function walk(node: unknown, path: string[], out: Decl[]): void {
  const dotted = path.join('.');
  if (Array.isArray(node)) {
    if (/^motion\.ease\./.test(dotted)) {
      out.push(format(dotted, kindOf(dotted), node));
      return;
    }
    if (dotted !== 'series') throw new Error(`tokens.ts : tableau refusé hors de motion.ease et series : ${dotted}`);
    node.forEach((v, i) => walk(v, [...path, String(i + 1)], out));
    return;
  }
  if (node !== null && typeof node === 'object') {
    if (RULES.some(([re, kind]) => kind === 'responsive' && re.test(dotted))) {
      out.push(format(dotted, 'responsive', node));
      return;
    }
    for (const [k, v] of Object.entries(node)) walk(v, [...path, k], out);
    return;
  }
  out.push(format(dotted, kindOf(dotted), node));
}

const FONT_FILES = {
  latin: '/src/assets/fonts/inter-latin-wght-normal.woff2',
  latinExt: '/src/assets/fonts/inter-latin-ext-wght-normal.woff2',
};
const LATIN_RANGE =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT_RANGE =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

export function tokensCss(source: object = tokens): string {
  const decls: Decl[] = [];
  walk(source, [], decls);
  const base = decls.map((d) => `  ${d.name}: ${d.value};`).join('\n');
  const wide = decls
    .filter((d) => d.wide)
    .map((d) => `    ${d.name}: ${d.wide};`)
    .join('\n');
  const still = decls
    .filter((d) => d.name.startsWith('--motion-duration-'))
    .map((d) => `    ${d.name}: 0ms;`)
    .join('\n');
  const face = (src: string, range: string) => `@font-face {
  font-family: '${tokens.font.family}';
  font-style: normal;
  font-display: swap;
  font-weight: ${tokens.weight.regular} ${tokens.weight.strong};
  src: url('${src}') format('woff2');
  unicode-range: ${range};
}`;
  return `${face(FONT_FILES.latin, LATIN_RANGE)}
${face(FONT_FILES.latinExt, LATIN_EXT_RANGE)}
@font-face {
  font-family: 'Inter Fallback';
  src: local('Arial');
  size-adjust: 107.12%;
  ascent-override: 90.44%;
  descent-override: 22.52%;
  line-gap-override: 0%;
}
:root, ::backdrop {
${base}
}
:root {
  color-scheme: dark;
  -webkit-tap-highlight-color: transparent;
  font-variant-numeric: tabular-nums;
  font-variant-ligatures: no-contextual;
}
@media (min-width: ${tokens.layout.breakpoint}px) {
  :root, ::backdrop {
${wide}
  }
}
@media (prefers-reduced-motion: reduce) {
  :root, ::backdrop {
${still}
  }
}
`;
}

const PWA = 512;

function markSvg({ scale, stroke, background }: { scale: number; stroke: number; background: boolean }): string {
  const box = scale === 1 ? ICON_BOX : PWA;
  const offset = (box - ICON_BOX * scale) / 2;
  const transform = scale === 1 ? '' : ` transform="translate(${offset} ${offset}) scale(${scale})"`;
  const rect = background ? `<rect width="${box}" height="${box}" fill="${tokens.logo.background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}">${rect}<g${transform} fill="none" stroke="${tokens.logo.color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="${logoPath}"/></g></svg>`;
}

export const faviconSvg = () => markSvg({ scale: 1, stroke: tokens.logo.strokeIcon, background: true });

export type PngIcon = { file: string; size: number; svg: string };

export function pngIcons(): PngIcon[] {
  const pwa = markSvg({ scale: tokens.logo.pwaScale, stroke: tokens.logo.strokeIcon, background: true });
  return [
    { file: 'favicon-32.png', size: 32, svg: markSvg({ scale: 1, stroke: tokens.logo.strokeSmall, background: true }) },
    { file: 'apple-touch-icon.png', size: 180, svg: pwa },
    { file: 'icon-192.png', size: 192, svg: pwa },
    { file: 'icon-512.png', size: PWA, svg: pwa },
  ];
}

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 8);

function iconUrl(file: string): string {
  if (file === 'favicon.svg') return `/icons/favicon.svg?v=${hash(faviconSvg())}`;
  const icon = pngIcons().find((i) => i.file === file);
  if (!icon) throw new Error(`tooling/tokens.ts : icône inconnue : ${file}`);
  return `/icons/${file}?v=${hash(`${icon.size}:${icon.svg}`)}`;
}

export const iconUrls = () => ['favicon.svg', ...pngIcons().map((i) => i.file)].map(iconUrl);

export function manifest(): string {
  const png = (file: string, size: number, purpose: string) => ({ src: iconUrl(file), sizes: `${size}x${size}`, type: 'image/png', purpose });
  return JSON.stringify(
    {
      id: '/',
      lang: 'fr',
      name: 'Primo Invest',
      short_name: 'Primo Invest',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      theme_color: tokens.color.chrome,
      background_color: tokens.logo.background,
      icons: [
        { src: iconUrl('favicon.svg'), sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        png('icon-192.png', 192, 'any'),
        png('icon-512.png', PWA, 'any'),
        png('icon-192.png', 192, 'maskable'),
        png('icon-512.png', PWA, 'maskable'),
      ],
    },
    null,
    2,
  );
}

const VIRTUAL = 'virtual:tokens.css';
const RESOLVED = `\0${VIRTUAL}`;

export function tokensPlugin(): Plugin {
  return {
    name: 'primo-tokens',
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : null),
    load: (id) => (id === RESOLVED ? tokensCss() : null),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === '/manifest.webmanifest') {
          res.setHeader('Content-Type', 'application/manifest+json');
          res.end(manifest());
        } else if (url === '/icons/favicon.svg') {
          res.setHeader('Content-Type', 'image/svg+xml');
          res.end(faviconSvg());
        } else next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest() });
      this.emitFile({ type: 'asset', fileName: 'icons/favicon.svg', source: faviconSvg() });
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        let fontHref = FONT_FILES.latin;
        if (ctx.bundle) {
          const asset = Object.keys(ctx.bundle).find((f) => /inter-latin-wght-normal-.*\.woff2$/.test(f));
          if (!asset) throw new Error('tooling/tokens.ts : fichier de police latin introuvable dans le bundle');
          fontHref = `/${asset}`;
        }
        return [
          { tag: 'meta', attrs: { name: 'theme-color', content: tokens.color.chrome }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: iconUrl('favicon.svg') }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: iconUrl('favicon-32.png') }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'apple-touch-icon', href: iconUrl('apple-touch-icon.png') }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: fontHref, crossorigin: '' }, injectTo: 'head-prepend' },
        ];
      },
    },
  };
}
