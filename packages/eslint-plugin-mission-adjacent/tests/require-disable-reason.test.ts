import { RuleTester } from '@typescript-eslint/rule-tester';
import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { requireDisableReason } from '../src/rules/require-disable-reason.js';

// Only this rule runs, so every disable would also read as unused.
const ruleTester = new RuleTester({
  linterOptions: { reportUnusedDisableDirectives: 'off', reportUnusedInlineConfigs: 'off' },
});

ruleTester.run('require-disable-reason', requireDisableReason, {
  valid: [
    '// eslint-disable-next-line no-console -- the CLI prints to stdout\nconsole.log(1);',
    'console.log(1); // eslint-disable-line no-console -- the CLI prints to stdout',
    '/* eslint-disable no-console -- the CLI prints to stdout */\nconsole.log(1);',
    '/* eslint-disable-next-line no-console, no-alert -- a demo page */\nalert(1);',
    // Two or more dashes, with space on both sides, is ESLint's separator.
    '// eslint-disable-next-line no-console --- the CLI prints to stdout\nconsole.log(1);',
    '/* eslint no-console: off -- the CLI prints to stdout */\nconsole.log(1);',
    // Turning rules back on needs no reason.
    '/* eslint-enable */',
    '/* eslint-enable no-console */',
    // ESLint ignores these as directives, so this rule does too.
    '// eslint-disable no-console',
    '// eslint no-console: off',
    '/* eslintdisable no-console */',
    '// a comment that mentions eslint-disable-next-line in passing',
    '/* exported foo */',
    '/* global window */',
  ],
  invalid: [
    {
      code: '// eslint-disable-next-line no-console\nconsole.log(1);',
      errors: [{ messageId: 'noReason', data: { directive: 'eslint-disable-next-line' }, line: 1, column: 1 }],
    },
    {
      code: 'console.log(1); // eslint-disable-line no-console',
      errors: [{ messageId: 'noReason', data: { directive: 'eslint-disable-line' }, line: 1, column: 17 }],
    },
    {
      code: '/* eslint-disable no-console */\nconsole.log(1);',
      errors: [{ messageId: 'noReason', data: { directive: 'eslint-disable' } }],
    },
    {
      code: '/* eslint no-console: off */\nconsole.log(1);',
      errors: [{ messageId: 'noReason', data: { directive: 'eslint' } }],
    },
    // Options loosen a rule as well as off does.
    {
      code: '/* eslint max-params: ["error", 12] */',
      errors: [{ messageId: 'noReason', data: { directive: 'eslint' } }],
    },
    // A separator with nothing after it is no reason.
    {
      code: '/* eslint-disable-next-line no-console -- */\nconsole.log(1);',
      errors: [{ messageId: 'noReason' }],
    },
    // No rule named turns off every rule on the next line, reason or not.
    {
      code: '// eslint-disable-next-line\nconsole.log(1);',
      errors: [{ messageId: 'noRules', data: { directive: 'eslint-disable-next-line' } }],
    },
    {
      code: '// eslint-disable-next-line -- legacy code\nconsole.log(1);',
      errors: [{ messageId: 'noRules', data: { directive: 'eslint-disable-next-line' } }],
    },
    {
      code: 'const a = 1;\n/* eslint-disable-next-line */\nconsole.log(a);',
      errors: [{ messageId: 'noRules', data: { directive: 'eslint-disable-next-line' }, line: 2 }],
    },
    // ESLint splits the list on commas and strips quotes. An empty list is every rule.
    ...[
      '// eslint-disable-next-line , -- reviewed',
      "// eslint-disable-next-line '' -- reviewed",
      '// eslint-disable-next-line "", -- reviewed',
      '/* eslint-disable-next-line ,, ,"" -- reviewed */',
    ].map((comment) => ({
      code: `${comment}\nconsole.log(1);`,
      errors: [{ messageId: 'noRules' as const, data: { directive: 'eslint-disable-next-line' } }],
    })),
  ],
});

// ESLint applies a disable before any rule's report gets out, so a blanket
// disable that covers its own comment hides this rule too. The doc says so.
// This fails if ESLint ever changes that.
describe('a blanket disable over its own comment', () => {
  const reported = (code: string): boolean =>
    new Linter()
      .verify(
        code,
        {
          files: ['**/*.ts'],
          languageOptions: { parser: tseslint.parser },
          plugins: { ma: { rules: { 'require-disable-reason': requireDisableReason as never } } },
          rules: { 'ma/require-disable-reason': 'error' },
          linterOptions: { reportUnusedDisableDirectives: 'off' },
        },
        { filename: 'sample.ts' },
      )
      .some((message) => message.ruleId === 'ma/require-disable-reason');

  it('hides the report for /* eslint-disable */ and // eslint-disable-line', () => {
    expect(reported('/* eslint-disable */\nconsole.log(1);')).toBe(false);
    expect(reported('const a = 1;\n/* eslint-disable */\nconsole.log(a);')).toBe(false);
    expect(reported('console.log(1); // eslint-disable-line')).toBe(false);
  });

  it('hides it for an empty list too, like /* eslint-disable , -- x */', () => {
    expect(reported('/* eslint-disable , -- x */\nconsole.log(1);')).toBe(false);
    expect(reported("console.log(1); // eslint-disable-line '' -- x")).toBe(false);
  });

  it('still reports // eslint-disable-next-line, which only covers the next line', () => {
    expect(reported('// eslint-disable-next-line\nconsole.log(1);')).toBe(true);
  });
});
