import type { ESLint, Rule } from 'eslint';

const noComment: Rule.RuleModule = {
  meta: { type: 'problem', schema: [], messages: { comment: 'Aucun commentaire dans le code (ADR 0009).' } },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          context.report({ loc: comment.loc ?? { line: 1, column: 0 }, messageId: 'comment' });
        }
      },
    };
  },
};

export const primo: ESLint.Plugin = { rules: { 'no-comment': noComment } };
