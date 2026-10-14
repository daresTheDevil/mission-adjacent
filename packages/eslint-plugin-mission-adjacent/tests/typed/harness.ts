import path from 'node:path';

import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import tseslint from 'typescript-eslint';

const here = import.meta.dirname;

const languageOptions = {
  parser: tseslint.parser,
  parserOptions: {
    projectService: true,
    tsconfigRootDir: here,
  },
};

export function typedRuleTester(): RuleTester {
  return new RuleTester({ languageOptions });
}

/**
 * Messages a single rule produces for `code`, with type information available.
 * `project` picks a folder under here with its own tsconfig.
 */
export function reportsFor(
  name: string,
  rule: TSESLint.LooseRuleDefinition,
  code: string,
  project = '.',
  options?: unknown,
): TSESLint.Linter.LintMessage[] {
  const linter = new TSESLint.Linter();
  const config: TSESLint.FlatConfig.Config = {
    files: ['**/*.ts'],
    languageOptions,
    plugins: { 'mission-adjacent': { rules: { [name]: rule } } },
    rules: { [`mission-adjacent/${name}`]: options === undefined ? 'error' : ['error', options] },
  };
  return linter.verify(code, config, { filename: path.join(here, project, 'file.ts') });
}
