import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkBudget } from '../tooling/budget';

function dist(files: Record<string, number>, manifest: object): string {
  const dir = mkdtempSync(join(tmpdir(), 'primo-budget-'));
  mkdirSync(join(dir, '.vite'));
  mkdirSync(join(dir, 'assets'));
  for (const [file, kb] of Object.entries(files)) writeFileSync(join(dir, file), randomBytes(kb * 1024));
  writeFileSync(join(dir, '.vite/manifest.json'), JSON.stringify(manifest));
  return dir;
}

const manifest = {
  'index.html': { file: 'assets/index.js', isEntry: true, css: ['assets/index.css'], imports: ['_vendor.js'], dynamicImports: ['src/Page.tsx'] },
  '_vendor.js': { file: 'assets/vendor.js' },
  'src/Page.tsx': { file: 'assets/page.js', imports: ['_vendor.js'] },
};

describe('budget de taille', () => {
  it('passe quand chaque chargement tient dans son budget', () => {
    const dir = dist({ 'assets/index.js': 10, 'assets/index.css': 2, 'assets/vendor.js': 20, 'assets/page.js': 5 }, manifest);
    expect(() => checkBudget(dir, { entry: 40, route: 10 })).not.toThrow();
  });

  it('échoue quand l’entrée et ses imports dépassent le budget', () => {
    const dir = dist({ 'assets/index.js': 10, 'assets/index.css': 2, 'assets/vendor.js': 30, 'assets/page.js': 5 }, manifest);
    expect(() => checkBudget(dir, { entry: 40, route: 10 })).toThrow(/entrée/);
  });

  it('échoue quand une page chargée à la demande dépasse le budget', () => {
    const dir = dist({ 'assets/index.js': 10, 'assets/index.css': 2, 'assets/vendor.js': 20, 'assets/page.js': 12 }, manifest);
    expect(() => checkBudget(dir, { entry: 40, route: 10 })).toThrow(/src\/Page\.tsx/);
  });
});
