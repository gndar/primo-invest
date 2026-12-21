import { describe, expect, it } from 'vitest';
import { type Artefact, executionReutilisable, nomDuSite } from '../tooling/site-verifie';

const entree = (chemin: string, contenu = 'a') => `100644 blob ${contenu.repeat(40)}\t${chemin}`;
const base = [entree('app/src/App.tsx'), entree('docs/adr/0001-exemple.md'), entree('GLOSSARY.md')];

describe('nom du site vérifié', () => {
  it.each(['docs/adr/0001-exemple.md', 'docs/agents/domain.md', 'GLOSSARY.md', 'CODING_STANDARDS.md', 'CLAUDE.md', 'LICENSE'])('ne change pas avec %s', (chemin) => {
    expect(nomDuSite([...base.filter((e) => !e.endsWith(chemin)), entree(chemin, 'b')])).toBe(nomDuSite(base));
  });

  it.each(['app/src/App.tsx', 'app/GLOSSARY.md', 'docs/research/retraite.md', 'oracle/cas/marche/krach.json', '.github/workflows/verification.yml', 'nouveau.txt'])('change avec %s', (chemin) => {
    expect(nomDuSite([...base.filter((e) => !e.endsWith(`\t${chemin}`)), entree(chemin, 'b')])).not.toBe(nomDuSite(base));
  });

  it('refuse une révision sans fichier à vérifier', () => {
    expect(() => nomDuSite([entree('GLOSSARY.md')])).toThrow(/Aucun fichier/);
  });
});

describe('reprise d’un site vérifié', () => {
  const artefact = (run: Partial<Artefact['workflow_run']> = {}, reste: Partial<Artefact> = {}): Artefact => ({
    name: 'site-x',
    expired: false,
    workflow_run: { id: 7, repository_id: 1, head_repository_id: 1, head_branch: 'une-branche', ...run },
    ...reste,
  });

  it('reprend l’exécution qui a vérifié ce contenu', () => {
    expect(executionReutilisable([artefact()], 'site-x')).toBe(7);
  });

  it.each([
    ['d’un autre contenu', artefact({}, { name: 'site-y' })],
    ['expiré', artefact({}, { expired: true })],
    ['d’un fork', artefact({ head_repository_id: 2 })],
    ['de Dependabot', artefact({ head_branch: 'dependabot/npm_and_yarn/vite-9' })],
  ])('refuse un artefact %s', (_, refuse) => {
    expect(executionReutilisable([refuse], 'site-x')).toBeUndefined();
  });
});
