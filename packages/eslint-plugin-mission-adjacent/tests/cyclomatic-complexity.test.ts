import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { cyclomaticComplexity } from '../src/rules/cyclomatic-complexity.js';
import { FLAT, NESTED } from './fixtures/complexity.js';

const ruleTester = new RuleTester();

ruleTester.run('cyclomatic-complexity', cyclomaticComplexity, {
  valid: [
    // A trivial function: base complexity 1, well under any threshold.
    'function noop() { return 1; }',
    // A single branch: CC 2, under the default 20.
    'function abs(n) { if (n < 0) return -n; return n; }',
    // Exactly at the default. 19 ternaries + 1 = 20, and 20 is not over 20.
    {
      code: `function f(x) { return ${Array.from({ length: 19 }, (_, i) => `x === ${i} ? ${i} :`).join(' ')} -1; }`,
    },
    // One branch, under a lower limit of 10.
    {
      code: 'function g(n) { if (n) return 1; return 0; }',
      options: [{ max: 10 }],
    },
  ],
  invalid: [
    // Over the default 20: 20 ternaries + base 1 = 21 > 20.
    {
      code: `function f(x) { return ${Array.from({ length: 20 }, (_, i) => `x === ${i} ? ${i} :`).join(' ')} -1; }`,
      errors: [{ messageId: 'tooComplex' }],
    },
    // A stricter limit (McCabe's 10) flags what the default allows.
    {
      code: `function f(x) { return ${Array.from({ length: 11 }, (_, i) => `x === ${i} ? ${i} :`).join(' ')} -1; }`,
      options: [{ max: 10 }],
      errors: [{ messageId: 'tooComplex' }],
    },
    // A limit below 10 gets the file-level warning and the own-limit error,
    // not `tooComplex`. No standard asked for that number, so the message
    // doesn't name one. Two reports on the function.
    {
      code: 'function f(n) { return n > 0 ? 1 : 2; }',
      options: [{ max: 1 }],
      errors: [
        { messageId: 'ownLimit' },
        { messageId: 'tooComplexOwnLimit' },
      ],
    },
  ],
});

/**
 * The JSF AV citation goes with the verdict only at a max of 10 or more.
 * Below 10 the message has to say the limit is the user's own. It has to be in the violation message, because a warning can be
 * switched off and the violation fires every time.
 */
describe('cyclomatic-complexity citation in the message', () => {
  const linter = new TSESLint.Linter();
  function messages(code: string, max: number): string[] {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cyclomatic-complexity': cyclomaticComplexity },
        },
      },
      rules: { 'mission-adjacent/cyclomatic-complexity': ['error', { max }] },
    };
    return linter.verify(code, config).map((m) => m.message);
  }

  // 12 ternaries + 1 = 13. Over a published limit (10) and an invented one (2).
  const over = `function f(x) { return ${Array.from({ length: 12 }, (_, i) => `x === ${i} ? ${i} :`).join(' ')} -1; }`;

  it('cites JSF AV when the limit is a published one (max >= 10)', () => {
    const violation = messages(over, 10).find((m) =>
      m.includes('Cyclomatic complexity is'),
    );
    expect(violation).toContain('JSF AV');
  });

  it('does not cite JSF AV when the limit is below every published one (max < 10)', () => {
    const violation = messages(over, 2).find((m) =>
      m.includes('Cyclomatic complexity is'),
    );
    expect(violation).toBeDefined();
    // No standard's name on a number no standard published.
    expect(violation).not.toContain('JSF AV');
    expect(violation).toContain('That number is yours.');
  });
});

/**
 * Cyclomatic flags both fixtures. It can't tell a flat run of defaults from
 * real nesting, which is why cognitive-complexity exists. The counts are
 * asserted exactly so a change to the counter shows up.
 */
describe('cyclomatic-complexity on the shared fixtures', () => {
  const linter = new TSESLint.Linter();

  function report(code: string, max: number): TSESLint.Linter.LintMessage[] {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cyclomatic-complexity': cyclomaticComplexity },
        },
      },
      rules: {
        'mission-adjacent/cyclomatic-complexity': ['error', { max }],
      },
    };
    return linter.verify(code, config);
  }

  // Read the reported complexity back out of the message.
  function complexityOf(code: string): number {
    // max 1 is the lowest limit allowed. It forces a report on any function
    // with a decision point, and the report carries the score.
    const msgs = report(code, 1).filter((m) =>
      m.message.includes('Cyclomatic complexity is'),
    );
    expect(msgs.length).toBeGreaterThanOrEqual(1);
    const match = /complexity is (\d+)/.exec(msgs[0]!.message);
    expect(match).not.toBeNull();
    return Number(match![1]);
  }

  it('flat scores high despite being easy to read', () => {
    const cc = complexityOf(FLAT);
    // 20 || operators (two per field, ten fields) + 1 = 21. Higher than the
    // nested fixture below.
    expect(cc).toBe(21);
  });

  it('nested scores a high CC from real interacting paths', () => {
    const cc = complexityOf(NESTED);
    // 1 + the if, for, while, case, && and ternary points.
    expect(cc).toBe(18);
  });

  it('flags both fixtures at 10 and can\'t tell them apart', () => {
    // At 10 both are over. Cyclomatic can't separate the false positive
    // (flat, 21) from the real one (nested, 18).
    expect(report(FLAT, 10).some((m) => m.message.includes('complexity is'))).toBe(true);
    expect(report(NESTED, 10).some((m) => m.message.includes('complexity is'))).toBe(true);
  });
});

/**
 * Properties. Each added decision point raises the count by one. A function
 * with none scores exactly 1 and is never flagged.
 */
describe('cyclomatic-complexity invariants', () => {
  const linter = new TSESLint.Linter();

  function violations(code: string, max: number): number {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cyclomatic-complexity': cyclomaticComplexity },
        },
      },
      rules: {
        'mission-adjacent/cyclomatic-complexity': ['error', { max }],
      },
    };
    return linter
      .verify(code, config)
      .filter((m) => m.message.includes('complexity is')).length;
  }

  // A function with `n` independent `if` statements has CC = n + 1.
  function nIfs(n: number): string {
    const body = Array.from(
      { length: n },
      (_, i) => `if (x === ${i}) y += ${i};`,
    ).join('\n  ');
    return `function f(x) {\n  let y = 0;\n  ${body}\n  return y;\n}`;
  }

  test.prop([fc.integer({ min: 10, max: 20 })])(
    'never flags a branchless function',
    (max) => {
      expect(violations('function f() { return 42; }', max)).toBe(0);
    },
  );

  // n ifs score n + 1, and flag exactly when n + 1 is over max.
  test.prop([fc.integer({ min: 0, max: 30 }), fc.integer({ min: 10, max: 20 })])(
    'flags n-ifs exactly when n+1 exceeds the threshold',
    (n, max) => {
      const expected = n + 1 > max ? 1 : 0;
      expect(violations(nIfs(n), max)).toBe(expected);
    },
  );
});

describe('cyclomatic-complexity on a huge array literal', () => {
  // Spreading this many children into one push() call overflows the stack.
  it('counts it without a RangeError', () => {
    const items = Array.from({ length: 200_000 }, () => '0').join(',');
    const code = `function table() { return [${items}]; }`;
    const messages = new TSESLint.Linter().verify(code, {
      plugins: { 'mission-adjacent': { rules: { 'cyclomatic-complexity': cyclomaticComplexity } } },
      rules: { 'mission-adjacent/cyclomatic-complexity': 'error' },
    });
    expect(messages).toEqual([]);
  });
});
