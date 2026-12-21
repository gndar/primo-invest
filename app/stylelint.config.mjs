import { noComment } from './tooling/lint/stylelint-plugin.ts';
import { COLOR_FUNCTIONS } from './tooling/lint/colors.ts';

export default {
  plugins: [noComment],
  rules: {
    'primo/no-comment': true,
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': COLOR_FUNCTIONS.map((f) => `/^${f}$/i`),
    'declaration-no-important': true,
  },
};
