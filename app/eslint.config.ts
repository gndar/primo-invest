import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { COLOR_FUNCTIONS, COLOR_KEYWORDS_ALLOWED, COLOR_PROPERTIES } from './tooling/lint/colors';
import { primo } from './tooling/lint/eslint-plugin';

const HEX = '#[0-9a-fA-F]{3,8}\\b';
const FUNCTIONS = `\\b(${COLOR_FUNCTIONS.join('|')})\\(`;
const COLOR_TEXT = `/${HEX}|${FUNCTIONS}/`;
const PROPERTIES = `/^(${COLOR_PROPERTIES.join('|')})$/`;
const NOT_ALLOWED = `/^(?!var\\(--|(${COLOR_KEYWORDS_ALLOWED.join('|')})$)/`;
const message = 'Couleur en dur : passer par src/tokens/tokens.ts.';
const PONCTUATION = '/[ \\u00a0][:;!?]/u';
const typographie = 'Espace fine insécable (U+202F) avant :, ;, ! et ? dans un texte affiché.';
const TYPOGRAPHIE = ['Literal[value', 'TemplateElement[value.cooked', 'JSXText[value'].map((noeud) => ({ selector: `${noeud}=${PONCTUATION}]`, message: typographie }));
const deterministe = 'Le moteur ne lit ni l’horloge ni le hasard : passer la date ou la graine en entrée.';

export default defineConfig(
  { ignores: ['dist/', 'node_modules/', 'test-results/', 'playwright-report/', '.claude/'] },
  ...tseslint.configs.recommended,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    plugins: { primo },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: { 'primo/no-comment': 'error' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/tokens/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${COLOR_TEXT}]`, message },
        { selector: `TemplateElement[value.raw=${COLOR_TEXT}]`, message },
        { selector: `Property[key.name=${PROPERTIES}] > Literal[value=${NOT_ALLOWED}]`, message },
        { selector: `JSXAttribute[name.name=${PROPERTIES}] > Literal[value=${NOT_ALLOWED}]`, message },
        ...TYPOGRAPHIE,
      ],
    },
  },
  {
    files: ['test/**/*.ts', 'e2e/**/*.ts'],
    ignores: ['test/lint.test.ts'],
    rules: { 'no-restricted-syntax': ['error', ...TYPOGRAPHIE] },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/moteur/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ regex: 'moteur/(?!simuler$)', message: 'Passer par l’interface publique du moteur, src/moteur/simuler.ts.' }] }],
    },
  },
  {
    files: ['src/moteur/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': ['error', ...['Date', 'crypto', 'performance'].map((name) => ({ name, message: deterministe }))],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: deterministe }],
    },
  },
);
