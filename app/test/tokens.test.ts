import { describe, expect, it } from 'vitest';
import { manifest, tokensCss } from '../tooling/tokens';

describe('variables CSS des tokens', () => {
  const css = tokensCss();

  it('déclare chaque token avec son unité', () => {
    expect(css).toContain('--palette-cyan: #3FC7E0;');
    expect(css).toContain('--space-4: 16px;');
    expect(css).toContain('--weight-strong: 600;');
    expect(css).toContain('--motion-duration-base: 200ms;');
    expect(css).toContain('--motion-ease-out: cubic-bezier(0.2, 0, 0, 1);');
    expect(css).toContain('--series-1: #6A86FF;');
    expect(css).toContain('--sheet-max-block: 92dvh;');
  });

  it('applique la valeur large au-delà du palier', () => {
    expect(css).toContain('--layout-page-inline: 16px;');
    expect(css).toMatch(/@media \(min-width: 768px\) \{\s*:root, ::backdrop \{\s*--layout-page-inline: 32px;/);
  });

  it('coupe les durées quand le mouvement est réduit', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*:root, ::backdrop \{[^}]*--motion-duration-base: 0ms;/);
  });

  it('charge Inter depuis les fichiers copiés', () => {
    expect(css).toContain("font-family: 'Inter Variable';");
    expect(css).toContain('inter-latin-wght-normal.woff2');
  });

  it('refuse un token dont le chemin n’a pas d’unité déclarée', () => {
    expect(() => tokensCss({ inconnu: { a: 1 } })).toThrow('inconnu.a');
  });

  it('refuse une couleur qui n’est pas un hexadécimal à six chiffres en capitales', () => {
    expect(() => tokensCss({ palette: { cyan: '#3fc7e0' } })).toThrow('palette.cyan');
  });
});

describe('manifest', () => {
  const m = JSON.parse(manifest()) as Record<string, unknown> & { icons: { sizes: string; type: string; purpose: string }[] };

  it('rend l’application installable en plein écran', () => {
    expect(m).toMatchObject({ lang: 'fr', name: 'Primo Invest', short_name: 'Primo Invest', start_url: '/', display: 'standalone', background_color: '#000000' });
  });

  it('fournit les icônes PNG de 192 et 512px, dont une masquable', () => {
    const png = m.icons.filter((i) => i.type === 'image/png');
    expect(png.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(png.some((i) => i.purpose === 'maskable')).toBe(true);
  });
});
