import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

export type Budget = { entry: number; route: number };

export const BUDGET_KB: Budget = { entry: 130, route: 150 };

type Chunk = { file: string; src?: string; isEntry?: boolean; imports?: string[]; dynamicImports?: string[]; css?: string[] };
type Manifest = Record<string, Chunk>;

function closure(manifest: Manifest, key: string, files = new Set<string>()): Set<string> {
  const chunk = manifest[key];
  if (!chunk) throw new Error(`tooling/budget.ts : ${key} absent du manifest`);
  if (files.has(chunk.file)) return files;
  files.add(chunk.file);
  for (const css of chunk.css ?? []) files.add(css);
  for (const dep of chunk.imports ?? []) closure(manifest, dep, files);
  return files;
}

export function checkBudget(dist: string, budget: Budget = BUDGET_KB): void {
  const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8')) as Manifest;
  const kb = (file: string) => gzipSync(readFileSync(resolve(dist, file))).length / 1024;
  const entries = Object.keys(manifest).filter((k) => manifest[k]?.isEntry);
  if (entries.length !== 1 || !entries[0]) throw new Error(`tooling/budget.ts : une entrée attendue, ${entries.length} trouvée(s)`);
  const entry = closure(manifest, entries[0]);
  const routes = [...new Set(Object.values(manifest).flatMap((c) => c.dynamicImports ?? []))];
  const loads = [
    { name: 'entrée', files: [...entry], limit: budget.entry },
    ...routes.map((key) => ({ name: manifest[key]?.src ?? key, files: [...closure(manifest, key)].filter((f) => !entry.has(f)), limit: budget.route })),
  ];
  const over: string[] = [];
  for (const { name, files, limit } of loads) {
    const total = files.reduce((sum, f) => sum + kb(f), 0);
    console.log(`${name.padEnd(40)} ${total.toFixed(1).padStart(6)} Ko gzip (budget ${limit})`);
    if (total > limit) over.push(`${name} : ${total.toFixed(1)} Ko > ${limit} Ko`);
  }
  if (over.length) throw new Error(`tooling/budget.ts : budget de taille dépassé\n${over.join('\n')}`);
}

export function budgetPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'primo-budget',
    apply: 'build',
    configResolved: (config) => void (outDir = resolve(config.root, config.build.outDir)),
    writeBundle: { sequential: true, order: 'post', handler: () => checkBudget(outDir) },
  };
}
