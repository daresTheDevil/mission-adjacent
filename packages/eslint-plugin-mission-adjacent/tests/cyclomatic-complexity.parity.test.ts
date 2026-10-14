import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { cyclomaticComplexity } from '../src/rules/cyclomatic-complexity.js';
import { FLAT, NESTED } from './fixtures/complexity.js';

/**
 * The rule claims to count what ESLint core's `complexity` counts. This holds
 * it to that: both rules run at max 1 over the same code, and every unit either
 * scores the same in both or is reported by neither.
 */

const SAMPLES: Record<string, string> = {
  flat: FLAT,
  nested: NESTED,
  defaults: 'function f(a = 1, { b = 2, c = 3 } = {}) { const [d = 4] = []; return a + b + c + d; }',
  logicalAssignment: 'function f(o) { o.a ||= 1; o.b &&= 2; o.c ??= 3; return o; }',
  optionalChain: 'function f(o) { return o?.a?.b?.() ?? o.c?.(); }',
  switchWithDefault: 'function f(x) { switch (x) { case 1: return 1; case 2: return 2; default: return 0; } }',
  tryCatch: 'function f(g) { try { return g(); } catch (e) { return e ? 1 : 0; } }',
  nestedFunctions: `
    function outer(xs) {
      const inner = (x) => (x > 0 && x < 10 ? x : 0);
      return xs.map(inner).filter(function keep(x) { return x !== 0 || xs.length === 1; });
    }`,
  classUnits: `
    class C {
      a = this.x ? 1 : 2;
      b = this.y ?? this.z ?? 0;
      c = () => (this.x ? 1 : 0);
      [this.k ? 'p' : 'q'] = 1;
      static {
        if (C.ready) { C.count = C.count > 0 ? C.count : 1; }
      }
      method(n) { return n > 0 ? this.a : this.b; }
    }`,
  classInsideFunction: `
    function make(flag) {
      if (flag) {
        return class { v = flag && 1; static { if (flag) {} } };
      }
      return null;
    }`,
  loops: 'function f(xs) { for (const x of xs) { while (x) { do { break; } while (x); } } for (const k in xs) {} for (;;) { break; } }',
};

const ours = { rules: { 'cyclomatic-complexity': cyclomaticComplexity } };

function scores(code: string, ruleId: string): number[] {
  const linter = new Linter();
  const messages = linter.verify(code, {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { ours: ours as never },
    rules: { [ruleId]: ['error', { max: 1 }] },
  }, { filename: 'sample.ts' });
  const fatal = messages.find((message) => message.fatal === true);
  if (fatal !== undefined) {
    throw new Error(`Sample failed to parse: ${fatal.message}`);
  }
  return messages
    // Max 1 is below every published limit, so ours also says so once per file.
    .filter((message) => message.ruleId === ruleId && message.messageId !== 'ownLimit')
    .map((message) => {
      const match = /complexity (?:of |is )(\d+)/i.exec(message.message);
      if (match?.[1] === undefined) {
        throw new Error(`No score in message: ${message.message}`);
      }
      return Number(match[1]);
    })
    .sort((a, b) => a - b);
}

describe('cyclomatic-complexity matches ESLint core complexity', () => {
  for (const [name, code] of Object.entries(SAMPLES)) {
    it(name, () => {
      const core = scores(code, 'complexity');
      expect(core.length).toBeGreaterThan(0);
      expect(scores(code, 'ours/cyclomatic-complexity')).toEqual(core);
    });
  }
});
