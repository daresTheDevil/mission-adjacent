import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect } from 'vitest';

import { noUnboundedRecursion } from '../src/rules/no-unbounded-recursion.js';

const ruleTester = new RuleTester();

ruleTester.run('no-unbounded-recursion', noUnboundedRecursion, {
  valid: [
    'let later; later = (n) => { if (n === 0) return; later(n - 1); };',
    // Non-recursive function: nothing to flag.
    'function add(a, b) { return a + b; }',
    // Recursion with a leading if-guard.
    `function factorial(n) {
       if (n <= 1) return 1;
       return n * factorial(n - 1);
     }`,
    // Guard via early return before the self-call.
    `function countdown(n) {
       if (n === 0) return;
       countdown(n - 1);
     }`,
    // throw-guard before recursion counts as a base case.
    `function walk(node) {
       if (!node) throw new Error('null node');
       walk(node.next);
     }`,
    // A member call that happens to share the name is not a self-call.
    `function process(items) {
       return items.process();
     }`,
    // Guarded by a return that isn't the self-call.
    `function search(tree, target) {
       if (tree == null) return null;
       const hit = search(tree.left, target);
       return hit;
     }`,
    // The self-call only runs on one branch of the ternary.
    'function f(n) { return n <= 0 ? 0 : n * f(n - 1); }',
    // The right side of && only runs when the left is true.
    'function g(n) { return n > 0 && g(n - 1); }',
    // A return with no self-call ends the function before the call.
    `function h(n) {
       return n;
       h(n);
     }`,
    // An arrow with a ternary for a body has its base case right there.
    'const count = (n) => (n <= 0 ? 0 : 1 + count(n - 1));',
    // A guarded arrow in a block body.
    `const drain = (q) => {
       if (q.length === 0) return;
       q.pop();
       drain(q);
     };`,
    // A switch is a guard, same as an if.
    `function sw(n) {
       switch (n) { case 0: return 1; }
       return n * sw(n - 1);
     }`,
    // A loop with a return inside comes before the call.
    `function first(xs, n) {
       for (const x of xs) { if (x === n) return x; }
       return first(xs.slice(1), n);
     }`,
    // The right side of ??= only runs when the left is null or undefined.
    'function fib(n) { return memo[n] ??= fib(n - 1) + fib(n - 2); }',
    // The parameter shadows the name, so this calls the parameter.
    'function walk(walk) { return walk(); }',
    'const retry = (retry) => retry();',
  ],
  invalid: [
    // Assigned rather than declared. The name is still the variable's.
    {
      code: 'let later; later = () => later();',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'later' } }],
    },
    {
      code: 'let later; later = function () { later(); };',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'later' } }],
    },
    // Async doesn't save it. The stack resets, the loop still never ends.
    {
      code: 'async function poll() { await sleep(1); poll(); }',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'poll' } }],
    },
    // A loop with no guard inside is passed over.
    {
      code: `function sum(xs, n) {
         let total = 0;
         for (const x of xs) { total += x; }
         return total + sum(xs, n);
       }`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'sum' } }],
    },
    // An arrow assigned to a const goes by the const's name.
    {
      code: `const walk = (n) => {
         const x = walk(n);
         return x;
       };`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'walk' } }],
    },
    // An arrow whose whole body is the self-call.
    {
      code: 'const spin = (n) => spin(n + 1);',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'spin' } }],
    },
    // An anonymous function expression, same.
    {
      code: `const again = function (n) {
         again(n);
       };`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'again' } }],
    },
    // Self-call as the very first statement, no guard.
    {
      code: `function loop(n) {
         loop(n + 1);
         doWork(n);
       }`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'loop' } }],
    },
    // Tail recursion with no preceding guard.
    {
      code: `function spin(n) {
         const next = compute(n);
         return spin(next);
       }`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'spin' } }],
    },
    // Self-call captured in a variable initializer, no guard first.
    {
      code: `function gather(n) {
         const rest = gather(n - 1);
         return rest.concat(n);
       }`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'gather' } }],
    },
    // Named function expression that recurses unguarded.
    {
      code: `const f = function recurse(n) {
         recurse(n + 1);
         log(n);
       };`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'recurse' } }],
    },
    // The self-call is inside the return's expression, not the whole of it.
    {
      code: 'function f(n) { return n * f(n - 1); }',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'f' } }],
    },
    // Same, as an arrow with an expression body.
    {
      code: 'const g = (n) => 1 + g(n);',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'g' } }],
    },
    // The test of a ternary always runs.
    {
      code: 'function k(n) { return k(n) ? 1 : 0; }',
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'k' } }],
    },
    // Buried in an initializer's expression.
    {
      code: `function h(n) {
         const x = 1 + h(n);
         return x;
       }`,
      errors: [{ messageId: 'unboundedRecursion', data: { name: 'h' } }],
    },
  ],
});

/**
 * Properties. A leading guard always silences the rule. A self-call with no
 * guard in front of it always fires.
 */
describe('no-unbounded-recursion invariants', () => {
  const linter = new TSESLint.Linter();
  const config: TSESLint.FlatConfig.Config = {
    plugins: {
      'mission-adjacent': { rules: { 'no-unbounded-recursion': noUnboundedRecursion } },
    },
    rules: { 'mission-adjacent/no-unbounded-recursion': 'error' },
  };

  function violations(code: string): number {
    return linter.verify(code, config).length;
  }

  // A self-calling function with a leading `if` guard, parameterized by how many
  // filler statements follow. The guard is always present.
  function guarded(fillerCount: number): string {
    const filler = Array.from(
      { length: fillerCount },
      (_, i) => `const v${i} = ${i};`,
    ).join('\n  ');
    return `function f(n) {\n  if (n <= 0) return 0;\n  ${filler}\n  return f(n - 1);\n}`;
  }

  // The same function with no guard: self-call leads, filler follows.
  function unguarded(fillerCount: number): string {
    const filler = Array.from(
      { length: fillerCount },
      (_, i) => `const v${i} = ${i};`,
    ).join('\n  ');
    return `function f(n) {\n  f(n - 1);\n  ${filler}\n}`;
  }

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'never reports when a base-case guard precedes the self-call',
    (fillerCount) => {
      expect(violations(guarded(fillerCount))).toBe(0);
    },
  );

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'always reports exactly once when no guard precedes the self-call',
    (fillerCount) => {
      expect(violations(unguarded(fillerCount))).toBe(1);
    },
  );
});
