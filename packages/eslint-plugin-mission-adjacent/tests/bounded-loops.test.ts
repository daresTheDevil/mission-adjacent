import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect } from 'vitest';

import { boundedLoops } from '../src/rules/bounded-loops.js';

const ruleTester = new RuleTester();

ruleTester.run('bounded-loops', boundedLoops, {
  valid: [
    // do-while (true) with a break.
    'function f() { do { if (done()) break; } while (true); }',
    // A counted loop. The rule leaves alone any loop it can't show is infinite.
    'for (let i = 0; i < n; i++) { work(i); }',
    // for-of over a collection is bounded.
    'for (const x of items) { process(x); }',
    // for-in is bounded by the key set.
    'for (const k in obj) { read(k); }',
    // A while with a real condition: not syntactically infinite.
    'while (i < n) { i++; }',
    // while(true) with a break. The ordinary event loop.
    `while (true) {
       const job = queue.pop();
       if (!job) break;
       run(job);
     }`,
    // while(true) with a return escape.
    `function pump() {
       while (true) {
         const v = next();
         if (v === null) return;
         emit(v);
       }
     }`,
    // while(true) with a throw escape.
    `while (true) {
       if (failed()) throw new Error('stop');
       step();
     }`,
    // for(;;) with a break.
    `for (;;) {
       const c = read();
       if (c === EOF) break;
       handle(c);
     }`,
    // Escape nested inside a switch still counts.
    `while (true) {
       switch (state) {
         case 'done': return;
         default: advance();
       }
     }`,
    // A return inside a nested loop leaves the function, so it counts as a way out.
    `while (true) {
       for (const x of xs) { if (x.done) return x; }
       refill();
     }`,
    // A labeled break aimed at this loop, from inside a switch.
    `outer: while (true) {
       switch (next()) {
         case 0: break outer;
         default: step();
       }
     }`,
    // A labeled break aimed at this loop, from inside a nested loop.
    `outer: for (;;) {
       for (const x of xs) { if (x) break outer; }
     }`,
    // A labeled break past this loop, to a block around it.
    `done: {
       while (true) { if (ready()) break done; }
     }`,
    // `continue` to a loop outside this one leaves this one.
    `outer: for (const row of rows) {
       while (true) { if (row.empty) continue outer; row.shift(); }
     }`,
  ],
  invalid: [
    // do-while with a constant-true test and no way out.
    {
      code: 'function f() { do { tick(); } while (true); }',
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'do ... while (true)' } }],
    },
    // A bare break inside a switch only leaves the switch.
    {
      code: `while (true) {
         switch (next()) {
           case 1: break;
           default: break;
         }
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
    // A labeled break to a block inside the body stays in the loop.
    {
      code: `for (;;) {
         inner: { if (skip()) break inner; work(); }
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'for (;;)' } }],
    },
    // `continue` to this loop's own label goes around again.
    {
      code: `outer: while (true) {
         for (const x of xs) { if (x) continue outer; }
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
    // while(true) with no way out.
    {
      code: `while (true) {
         tick();
         render();
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
    // while(1), same thing.
    {
      code: `while (1) { spin(); }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
    // for(;;) with no escape.
    {
      code: `for (;;) {
         poll();
         sleep(100);
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'for (;;)' } }],
    },
    // A break that belongs to a nested loop doesn't get the outer one out.
    {
      code: `while (true) {
         for (const x of xs) { if (x) break; }
         churn();
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
    // Same for a return inside a nested function.
    {
      code: `while (true) {
         const cb = () => { return 1; };
         cb();
       }`,
      errors: [{ messageId: 'unboundedLoop', data: { kind: 'while (true)' } }],
    },
  ],
});

/**
 * Two properties. A counted `for` is never flagged, whatever is in the body.
 * A `while (true)` with no way out is always flagged, whatever is in the body.
 */
describe('bounded-loops invariants', () => {
  const linter = new TSESLint.Linter();
  const config: TSESLint.FlatConfig.Config = {
    plugins: {
      'mission-adjacent': { rules: { 'bounded-loops': boundedLoops } },
    },
    rules: { 'mission-adjacent/bounded-loops': 'error' },
  };

  function violations(code: string): number {
    return linter.verify(code, config).length;
  }

  // A normal counted loop with `bodySize` plain statements. Always bounded.
  function countedLoop(bodySize: number): string {
    const body = Array.from({ length: bodySize }, (_, i) => `step(${i});`).join(
      '\n  ',
    );
    return `for (let i = 0; i < n; i++) {\n  ${body}\n}`;
  }

  // A while(true) with `bodySize` plain statements and no way out.
  function infiniteLoop(bodySize: number): string {
    const body = Array.from({ length: bodySize }, (_, i) => `step(${i});`).join(
      '\n  ',
    );
    return `while (true) {\n  ${body}\n}`;
  }

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'never reports a counted for-loop',
    (bodySize) => {
      expect(violations(countedLoop(bodySize))).toBe(0);
    },
  );

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'always reports an escape-free while(true) exactly once',
    (bodySize) => {
      expect(violations(infiniteLoop(bodySize))).toBe(1);
    },
  );
});

describe('bounded-loops on a huge loop body', () => {
  // Spreading this many children into one push() call overflows the stack.
  it('reads it without a RangeError', () => {
    const body = Array.from({ length: 200_000 }, () => 'step();').join('\n');
    const code = `while (true) {\n${body}\n}`;
    const messages = new TSESLint.Linter().verify(code, {
      plugins: { 'mission-adjacent': { rules: { 'bounded-loops': boundedLoops } } },
      rules: { 'mission-adjacent/bounded-loops': 'error' },
    });
    expect(messages.map((m) => m.ruleId)).toEqual(['mission-adjacent/bounded-loops']);
  });
});
