import stylelint from 'stylelint';

const ruleName = 'primo/no-comment';
const messages = stylelint.utils.ruleMessages(ruleName, { rejected: 'Aucun commentaire dans le code (ADR 0009).' });

const rule: stylelint.Rule = () => (root, result) => {
  root.walkComments((comment) => {
    stylelint.utils.report({ ruleName, result, node: comment, message: messages.rejected });
  });
};
rule.ruleName = ruleName;
rule.messages = messages;

export const noComment = stylelint.createPlugin(ruleName, rule);
