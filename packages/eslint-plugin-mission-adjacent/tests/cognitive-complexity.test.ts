import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { cognitiveComplexity } from '../src/rules/cognitive-complexity.js';
import { FLAT, NESTED } from './fixtures/complexity.js';

const ruleTester = new RuleTester();

ruleTester.run('cognitive-complexity', cognitiveComplexity, {
  valid: [
    // A trivial function: cognitive complexity 0, well under any threshold.
    'function noop() { return 1; }',
    // A single guarded return: one `if` at nesting 0 = 1, under the default 15.
    'function abs(n) { if (n < 0) return -n; return n; }',
    // A long run of one operator scores 1 for the whole run. Twelve ORs, still 1.
    {
      code: `function pick(o) { return ${Array.from({ length: 12 }, (_, i) => `o.f${i}`).join(' || ')}; }`,
    },
    // An else-if ladder stays flat. Each rung adds 1 and none of them nest, so
    // five rungs score 5.
    {
      code: `function grade(n) { if (n > 90) return 'a'; else if (n > 80) return 'b'; else if (n > 70) return 'c'; else if (n > 60) return 'd'; else return 'f'; }`,
    },
    // The flat fixture: high cyclomatic, low cognitive. It scores 10, under
    // the default of 15.
    FLAT,
  ],
  invalid: [
    // The nested fixture scores 50. Each level pays for its depth.
    {
      code: NESTED,
      errors: [{ messageId: 'tooComplex' }],
    },
    // Sixteen flat ifs score 16, one over the default. Fifteen would pass.
    {
      code: `function f(x) {\n${Array.from({ length: 16 }, (_, i) => `  if (x === ${i}) return ${i};`).join('\n')}\n  return -1;\n}`,
      errors: [{ messageId: 'tooComplex' }],
    },
    // The flat fixture scores 10, so it only flags with max below 10.
    {
      code: FLAT,
      options: [{ max: 9 }],
      errors: [{ messageId: 'tooComplex' }],
    },
  ],
});

/**
 * One function scored by hand, so a change to the algorithm moves a known
 * number. `for...of` at depth 0 is 1. `if (i.a && i.b)` at depth 1 is 2, plus 1
 * for the `&&`. `if (mode === 'strict')` at depth 2 is 3. Total 7.
 */
describe('cognitive-complexity worked trace', () => {
  const linter = new TSESLint.Linter();

  function score(code: string): number {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max: 1 }] },
    };
    const msgs = linter
      .verify(code, config)
      .filter((m) => m.message.includes('Cognitive complexity is'));
    expect(msgs.length).toBeGreaterThanOrEqual(1);
    const match = /complexity is (\d+)/.exec(msgs[0]!.message);
    expect(match).not.toBeNull();
    return Number(match![1]);
  }

  const TRACE = `
function trace(items, mode) {
  for (const i of items) {
    if (i.a && i.b) {
      if (mode === 'strict') {
        return 1;
      }
    }
  }
  return 0;
}
`;

  function flags(code: string, max: number): boolean {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max }] },
    };
    return linter
      .verify(code, config)
      .some((m) => m.message.includes('complexity is'));
  }

  it('measures the trace at exactly 7', () => {
    expect(score(TRACE)).toBe(7);
  });

  it('flags the trace at max 6, passes it at max 7', () => {
    expect(flags(TRACE, 6)).toBe(true);
    expect(flags(TRACE, 7)).toBe(false);
  });

  // Campbell's own sumOfPrimes, which he scores 7. The +1 is `continue OUT`.
  it('charges a labeled continue, as in the paper', () => {
    const code = `
function sumOfPrimes(max) {
  let total = 0;
  OUT: for (let i = 1; i <= max; ++i) {
    for (let j = 2; j < i; ++j) {
      if (i % j === 0) {
        continue OUT;
      }
    }
    total += i;
  }
  return total;
}`;
    expect(score(code)).toBe(7);
  });

  // The paper's lambda example scores 2: the lambda adds nothing itself, the
  // `if` inside it sits one level deep.
  it('adds nesting for a nested function, not a point', () => {
    const code = `
function make(flag) {
  const run = () => {
    if (flag) {
      return 1;
    }
    return 0;
  };
  return run;
}`;
    expect(score(code)).toBe(2);
  });

  it('charges direct recursion once', () => {
    expect(score('function fact(n) { return n <= 1 ? 1 : n * fact(n - 1) * fact(0); }')).toBe(2);
    expect(score('const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));')).toBe(2);
  });

  it('does not mistake a shadowing parameter for recursion', () => {
    expect(flags('function f(n, g) { const run = (f) => f(n); return n > 0 ? run(g) : 0; }', 1)).toBe(false);
  });
});

/**
 * Why there are two complexity rules. Cyclomatic scores the flat fixture 21 and the
 * nested fixture 18, so the readable one looks worse. Cognitive puts them the
 * other way round, 10 and 50. Measured, and asserted in both test files.
 */
describe('cognitive-complexity on the shared fixtures', () => {
  const linter = new TSESLint.Linter();

  function score(code: string): number {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max: 1 }] },
    };
    const msgs = linter
      .verify(code, config)
      .filter((m) => m.message.includes('Cognitive complexity is'));
    expect(msgs.length).toBeGreaterThanOrEqual(1);
    const match = /complexity is (\d+)/.exec(msgs[0]!.message);
    expect(match).not.toBeNull();
    return Number(match![1]);
  }

  function flagsAtDefault(code: string): boolean {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max: 15 }] },
    };
    return linter
      .verify(code, config)
      .some((m) => m.message.includes('complexity is'));
  }

  const FLAT_COGNITIVE = 10;
  const NESTED_COGNITIVE = 50;

  it('flat scores low, under the default 15', () => {
    // Each field's run of `||` is a single point. 10 in total.
    expect(score(FLAT)).toBe(FLAT_COGNITIVE);
    expect(flagsAtDefault(FLAT)).toBe(false);
  });

  it('nested scores high, over the default 15', () => {
    // Every level adds its depth. 50 in total.
    expect(score(NESTED)).toBe(NESTED_COGNITIVE);
    expect(flagsAtDefault(NESTED)).toBe(true);
  });

  it('ranks nested well above flat, the reverse of cyclomatic', () => {
    // Cyclomatic: flat 21, nested 18. Cognitive: flat 10, nested 50.
    expect(NESTED_COGNITIVE).toBeGreaterThan(FLAT_COGNITIVE);
    expect(NESTED_COGNITIVE - FLAT_COGNITIVE).toBeGreaterThan(20);
  });
});

/**
 * Properties. A run of one operator scores the same at any length. One more
 * level of nesting always costs more. Code with no branches never flags.
 */
describe('cognitive-complexity invariants', () => {
  const linter = new TSESLint.Linter();

  function score(code: string): number {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max: 1 }] },
    };
    const msgs = linter
      .verify(code, config)
      .filter((m) => m.message.includes('Cognitive complexity is'));
    if (msgs.length === 0) return 0;
    const match = /complexity is (\d+)/.exec(msgs[0]!.message);
    return match ? Number(match[1]) : 0;
  }

  function violations(code: string, max: number): number {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max }] },
    };
    return linter
      .verify(code, config)
      .filter((m) => m.message.includes('complexity is')).length;
  }

  // N operands joined by ||. Cyclomatic scores this N. Cognitive scores it 1.
  function orChain(n: number): string {
    const ors = Array.from({ length: n }, (_, i) => `o.f${i}`).join(' || ');
    return `function f(o) { return ${ors}; }`;
  }

  // The same chain with one operator flipped to `&&`. `&&` binds tighter, so
  // `a || b && c || ...` is `a || (b && c) || ...`. The `||` run is still 1 and
  // the `&&` is a new run, so the total is 2. Without this control, a metric
  // that ignored logical operators altogether would pass the test above.
  function oneFlipChain(n: number): string {
    const ops = Array.from({ length: n }, (_, i) => `o.f${i}`);
    // || everywhere except one && at the second join.
    const joined = ops.reduce((acc, term, i) => {
      if (i === 0) return term;
      const op = i === 2 ? ' && ' : ' || ';
      return `${acc}${op}${term}`;
    }, '');
    return `function f(o) { return ${joined}; }`;
  }

  // N ifs, each inside the last. Depth d costs d + 1, so the total is N(N+1)/2.
  function nestedIfs(n: number): string {
    let body = 'return 1;';
    for (let i = n; i >= 1; i -= 1) {
      body = `if (x > ${i}) { ${body} }`;
    }
    return `function f(x) { ${body} }`;
  }

  // The rule only reports a score above max and the lowest max is 1, so a score
  // of exactly 1 can't be read off directly. So squeeze it from both sides. A
  // same-operator chain of any length never flags at max 1, so it scores at
  // most 1. The same chain with one operator flipped does flag at max 1, so the
  // flip is worth a point and the operators are being counted.
  test.prop([fc.integer({ min: 3, max: 40 })])(
    'collapses a same-operator chain to the constant 1 (a single flip adds one point)',
    (n) => {
      expect(violations(orChain(n), 1)).toBe(0);
      expect(violations(oneFlipChain(n), 1)).toBe(1);
    },
  );

  // N nested ifs always cost more than N-1.
  test.prop([fc.integer({ min: 1, max: 10 })])(
    'charges strictly more for one more level of nesting',
    (n) => {
      expect(score(nestedIfs(n + 1))).toBeGreaterThan(score(nestedIfs(n)));
    },
  );

  // A function with no branches scores 0 and never flags.
  test.prop([fc.integer({ min: 1, max: 30 })])(
    'never flags a branchless function',
    (max) => {
      expect(violations('function f() { return 42; }', max)).toBe(0);
    },
  );
});

/**
 * 15 is Sonar's number, not a safety standard's. The message has to say that,
 * and it must not name JSF AV, MISRA, NASA or McCabe as if they backed it.
 */
describe('cognitive-complexity message', () => {
  const linter = new TSESLint.Linter();

  function violationMessage(code: string, max: number): string | undefined {
    const config: TSESLint.FlatConfig.Config = {
      plugins: {
        'mission-adjacent': {
          rules: { 'cognitive-complexity': cognitiveComplexity },
        },
      },
      rules: { 'mission-adjacent/cognitive-complexity': ['error', { max }] },
    };
    return linter
      .verify(code, config)
      .map((m) => m.message)
      .find((m) => m.includes('Cognitive complexity is'));
  }

  it('cites Sonar (S3776) as the method and number', () => {
    const msg = violationMessage(NESTED, 15);
    expect(msg).toBeDefined();
    expect(msg).toContain('Sonar');
    expect(msg).toContain('S3776');
  });

  it('makes no safety claim and cites no safety standard', () => {
    const msg = violationMessage(NESTED, 15);
    expect(msg).toBeDefined();
    // Says it is not a safety standard and names none.
    expect(msg).toContain('not a safety standard');
    expect(msg).not.toContain('JSF AV');
    expect(msg).not.toContain('MISRA');
    expect(msg).not.toContain('NASA');
    expect(msg).not.toContain('McCabe');
  });
});
