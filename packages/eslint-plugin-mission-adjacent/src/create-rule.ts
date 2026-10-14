import { ESLintUtils } from '@typescript-eslint/utils';

const DOCS =
  'https://github.com/daresTheDevil/mission-adjacent/blob/main/packages/eslint-plugin-mission-adjacent/docs/rules';

export interface RuleDocs {
  requiresTypeChecking?: boolean;
}

export const createRule = ESLintUtils.RuleCreator<RuleDocs>((name) => `${DOCS}/${name}.md`);
