import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const METHODE = [/^docs\/agents\//, /^(CLAUDE|CODING_STANDARDS)\.md$/];
const TICKET = /#\d{1,5}\b|\btickets?\b|\/(issues|pull)\/\d+/i;

export type Document = { chemin: string; texte: string };

export function mentionsDeTicket(documents: Document[]): string[] {
  return documents
    .filter(({ chemin }) => !METHODE.some((motif) => motif.test(chemin)))
    .flatMap(({ chemin, texte }) => texte.split('\n').flatMap((ligne, i) => (TICKET.test(ligne) ? [`${chemin}:${i + 1}`] : [])));
}

if (import.meta.main) {
  const git = (...args: string[]) => execFileSync('git', ['-c', 'safe.directory=*', ...args], { encoding: 'utf8' });
  const racine = git('rev-parse', '--show-toplevel').trim();
  const chemins = git('-C', racine, 'ls-files', '-z', '*.md').split('\0').filter(Boolean);
  if (chemins.length === 0) throw new Error('Aucun document à vérifier.');
  const mentions = mentionsDeTicket(chemins.map((chemin) => ({ chemin, texte: readFileSync(`${racine}/${chemin}`, 'utf8') })));
  if (mentions.length > 0) {
    console.error(`La documentation ne cite aucun ticket. Écrire par exemple « prévu pour plus tard »\u202f:\n${mentions.join('\n')}`);
    process.exitCode = 1;
  }
}
