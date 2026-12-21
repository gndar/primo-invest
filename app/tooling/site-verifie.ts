import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';

const SANS_EFFET = [/^docs\/(adr|agents)\//, /^(CLAUDE|CODING_STANDARDS|GLOSSARY)\.md$/, /^LICENSE$/];

export type Artefact = {
  name: string;
  expired: boolean;
  workflow_run: { id: number; repository_id: number; head_repository_id: number; head_branch: string };
};

export function nomDuSite(arbre: string[]): string {
  const retenus = arbre.filter((entree) => !SANS_EFFET.some((motif) => motif.test(entree.slice(entree.indexOf('\t') + 1))));
  if (retenus.length === 0) throw new Error('Aucun fichier à vérifier dans cette révision.');
  return `site-${createHash('sha256').update(retenus.join('\0')).digest('hex')}`;
}

export function executionReutilisable(artefacts: Artefact[], nom: string): number | undefined {
  return artefacts.find(
    ({ name, expired, workflow_run: w }) =>
      name === nom && !expired && w.head_repository_id === w.repository_id && !w.head_branch.startsWith('dependabot/'),
  )?.workflow_run.id;
}

async function artefactsNommes(nom: string): Promise<Artefact[]> {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env;
  const reponse = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/artifacts?name=${nom}&per_page=100`, {
    headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
  });
  if (!reponse.ok) throw new Error(`Lecture des artefacts refusée par GitHub (${reponse.status}).`);
  return ((await reponse.json()) as { artifacts: Artefact[] }).artifacts;
}

if (import.meta.main) {
  const sortie = process.env.GITHUB_OUTPUT;
  if (!sortie) throw new Error('GITHUB_OUTPUT est absent.');
  const arbre = execFileSync('git', ['-c', 'safe.directory=*', 'ls-tree', '-r', '-z', '--full-tree', 'HEAD'], { encoding: 'utf8' });
  const nom = nomDuSite(arbre.split('\0').filter(Boolean));
  const execution = executionReutilisable(await artefactsNommes(nom), nom);
  console.log(execution ? `Site déjà vérifié par l’exécution ${execution}, repris sans relancer les tests.` : 'Aucun site vérifié pour ce contenu, vérification complète.');
  appendFileSync(sortie, `nom=${nom}\nexecution=${execution ?? ''}\n`);
}
