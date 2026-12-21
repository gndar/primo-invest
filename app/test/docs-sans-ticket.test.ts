import { describe, expect, it } from 'vitest';
import { mentionsDeTicket } from '../tooling/docs-sans-ticket';

const dans = (chemin: string, texte: string) => mentionsDeTicket([{ chemin, texte }]);

describe('documentation sans ticket', () => {
  it.each(['prévu par le ticket #25', 'relève d’un autre ticket', 'voir #7', 'https://github.com/exemple/projet/issues/12', 'https://github.com/exemple/projet/pull/12'])('refuse « %s »', (texte) => {
    expect(dans('docs/adr/0001-exemple.md', `# Titre\n\n${texte}`)).toEqual(['docs/adr/0001-exemple.md:3']);
  });

  it.each(['prévu pour plus tard', 'Rédaction issue de l’amendement n° 1834', '# 1. Titre', 'chaque pull request', 'couleur #000000'])('accepte « %s »', (texte) => {
    expect(dans('docs/limites.md', texte)).toEqual([]);
  });

  it.each(['docs/agents/issue-tracker.md', 'CODING_STANDARDS.md', 'CLAUDE.md'])('ne vérifie pas la méthode de travail\u202f: %s', (chemin) => {
    expect(dans(chemin, 'le ticket #25')).toEqual([]);
  });
});
