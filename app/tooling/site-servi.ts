import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';

const DELAI_REPONSE_MS = 10_000;
const NAVIGATEUR = {
  accept: 'text/html',
  'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
};

export type Attente = { attenteMaxMs: number; intervalleMs: number };

type Releve = { statut: number; cookies: string[]; page: Buffer };

async function relever(url: string): Promise<Releve | Error> {
  try {
    const reponse = await fetch(url, { headers: NAVIGATEUR, redirect: 'manual', signal: AbortSignal.timeout(DELAI_REPONSE_MS) });
    const cookies = reponse.headers.getSetCookie().map((cookie) => cookie.split('=', 1)[0] ?? '');
    return { statut: reponse.status, cookies, page: Buffer.from(await reponse.arrayBuffer()) };
  } catch (erreur) {
    return new Error('Site injoignable.', { cause: erreur });
  }
}

function difference(index: string, page: Buffer): string {
  const { stdout, stderr } = spawnSync('git', ['diff', '--no-index', '--no-ext-diff', '--no-color', '--', index, '-'], { input: page, encoding: 'utf8' });
  return stdout || stderr;
}

function ecart(index: string, releve: Releve | Error): Error | undefined {
  if (releve instanceof Error) return releve;
  if (releve.statut !== 200) return new Error(`Réponse ${releve.statut} au lieu de 200.`);
  if (!releve.page.equals(readFileSync(index))) return new Error(`La page servie diffère de la page publiée\u202f:\n${difference(index, releve.page)}`);
  return undefined;
}

export async function controlerSiteServi(index: string, url: string, { attenteMaxMs, intervalleMs }: Attente): Promise<void> {
  const fin = Date.now() + attenteMaxMs;
  for (;;) {
    const releve = await relever(url);
    if (!(releve instanceof Error) && releve.cookies.length > 0) throw new Error(`Le site dépose un cookie\u202f: ${releve.cookies.join(', ')}.`);
    const trouve = ecart(index, releve);
    if (!trouve) return;
    if (Date.now() + intervalleMs > fin) throw trouve;
    console.log(`${trouve.message.split('\n', 1)[0]} Nouvel essai dans ${intervalleMs / 1000}\u00a0s.`);
    await pause(intervalleMs);
  }
}

if (import.meta.main) {
  const [index, url] = process.argv.slice(2);
  if (!index || !url) throw new Error('Usage\u202f: node site-servi.ts <index.html publié> <adresse du site>');
  await controlerSiteServi(index, url, { attenteMaxMs: 300_000, intervalleMs: 10_000 });
  console.log(`${url} sert la page publiée, sans ajout ni cookie.`);
}
