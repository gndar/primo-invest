import { ESLint } from 'eslint';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function scriptRules(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => m.ruleId ?? m.message);
}

async function styleRules(code: string, codeFilename = 'src/ui/Exemple.module.css'): Promise<string[]> {
  const { results } = await stylelint.lint({ code, codeFilename });
  return (results[0]?.warnings ?? []).map((w) => w.rule);
}

describe('lint des styles', () => {
  it('accepte une couleur tirée des tokens', async () => {
    expect(await styleRules('.a {\n  color: var(--color-text-primary);\n}\n')).toEqual([]);
  });

  it.each([
    ['hexadécimale', '.a {\n  color: #FFFFFF;\n}\n'],
    ['nommée', '.a {\n  color: red;\n}\n'],
    ['en fonction rgb', '.a {\n  color: rgb(0 0 0);\n}\n'],
    ['en fonction oklch', '.a {\n  background-color: oklch(0.5 0.1 200);\n}\n'],
    ['en color-mix', '.a {\n  color: color-mix(in srgb, var(--color-bg), var(--color-accent));\n}\n'],
  ])('refuse une couleur %s en dur', async (_, code) => {
    expect(await styleRules(code)).not.toEqual([]);
  });

  it('refuse un commentaire', async () => {
    expect(await styleRules('.a {\n  color: var(--color-bg);\n}\n\n/* note */\n')).toContain('primo/no-comment');
  });
});

describe('lint des scripts', () => {
  it('accepte une couleur tirée des tokens', async () => {
    const code = "import { palette } from '../tokens/tokens';\n\nexport const a = palette.cyan;\n";
    expect(await scriptRules(code, 'src/ui/exemple.ts')).toEqual([]);
  });

  it('accepte la couleur courante et une variable de token', async () => {
    const code = 'export const a = <path stroke="currentColor" style={{ color: \'var(--color-accent)\' }} />;\n';
    expect(await scriptRules(code, 'src/ui/exemple.tsx')).toEqual([]);
  });

  it.each([
    ['hexadécimale', "export const a = { color: '#3FC7E0' };\n"],
    ['courte', "export const a = '#FFF';\n"],
    ['en fonction', "export const a = 'rgb(0, 0, 0)';\n"],
    ['dans un gabarit', 'export const a = (x: number) => `hsl(${x} 50% 50%)`;\n'],
    ['nommée dans un style', "export const a = <div style={{ backgroundColor: 'red' }} />;\n"],
    ['nommée dans un attribut', 'export const a = <path stroke="red" />;\n'],
  ])('refuse une couleur %s en dur', async (_, code) => {
    expect(await scriptRules(code, 'src/ui/exemple.tsx')).toContain('no-restricted-syntax');
  });

  it('laisse les tokens porter les valeurs hexadécimales', async () => {
    expect(await scriptRules("export const bg = '#000000';\n", 'src/tokens/tokens.ts')).toEqual([]);
  });

  it.each([
    ['de ligne', 'export const a = 1;\n// note\n'],
    ['de bloc', '/* note */\nexport const a = 1;\n'],
    ['de directive', '// eslint-disable-next-line\nexport const a = 1;\n'],
  ])('refuse un commentaire %s', async (_, code) => {
    expect(await scriptRules(code, 'src/ui/exemple.ts')).toContain('primo/no-comment');
  });

  it('refuse un commentaire hors de src', async () => {
    expect(await scriptRules('export const a = 1;\n// note\n', 'tooling/exemple.ts')).toContain('primo/no-comment');
  });
});

describe('déterminisme du moteur', () => {
  it.each([
    ['l’horloge', 'export const a = Date.now();\n'],
    ['une date courante', 'export const a = new Date();\n'],
    ['le hasard', 'export const a = Math.random();\n'],
    ['le hasard cryptographique', 'export const a = crypto.getRandomValues(new Uint8Array(1));\n'],
    ['le chronomètre', 'export const a = performance.now();\n'],
  ])('refuse %s dans le moteur', async (_, code) => {
    expect(await scriptRules(code, 'src/moteur/exemple.ts')).toEqual([expect.stringMatching(/^no-restricted-(globals|properties)$/)]);
  });

  it('accepte un calcul pur', async () => {
    expect(await scriptRules('export const a = (b: number) => b * 2;\n', 'src/moteur/exemple.ts')).toEqual([]);
  });
});

describe('typographie des textes affichés', () => {
  it.each([
    ['dans une chaîne', "export const a = 'Saisie refusée : épargne';\n"],
    ['dans un gabarit', 'export const a = (n: string) => `${n} ; suite`;\n'],
    ['dans un texte JSX', 'export const a = <p>Pourquoi ?</p>;\n'],
    ['après une espace insécable', "export const a = 'Attention\u00a0!';\n"],
  ])('refuse une espace ordinaire avant la ponctuation haute %s', async (_, code) => {
    expect(await scriptRules(code, 'src/moteur/exemple.tsx')).toContain('no-restricted-syntax');
  });

  it('accepte l’espace fine insécable et le code hors texte', async () => {
    const code = "export const a = (b: boolean) => (b ? 'Saisie refusée\u202f: épargne' : '(prefers-reduced-motion: reduce)');\n";
    expect(await scriptRules(code, 'src/ui/exemple.ts')).toEqual([]);
  });
});

describe('interface du moteur', () => {
  it('refuse qu’un module hors du moteur importe un de ses internes', async () => {
    expect(await scriptRules("export { BAREMES } from '../moteur/baremes';\n", 'src/saisie/exemple.ts')).toContain('no-restricted-imports');
  });

  it('accepte l’interface publique du moteur', async () => {
    expect(await scriptRules("export { BAREMES } from '../moteur/simuler';\n", 'src/saisie/exemple.ts')).toEqual([]);
  });
});
