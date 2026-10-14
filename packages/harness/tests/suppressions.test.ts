import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { findGrowth, parseRenames, parseSuppressions } from '../src/suppressions.js';
import type { Suppressions } from '../src/suppressions.js';

const suppressions = fc.dictionary(
  fc.constantFrom('src/a.ts', 'src/b.ts', 'lib/c.ts'),
  fc.dictionary(
    fc.constantFrom('no-eval', 'eqeqeq', 'mission-adjacent/bounded-loops'),
    fc.record({ count: fc.integer({ min: 1, max: 20 }) }),
  ),
);

/** The same file with every count lowered and some entries dropped. */
function shrink(s: Suppressions, drop: boolean): Suppressions {
  const out: Suppressions = {};
  for (const [file, rules] of Object.entries(s)) {
    for (const [rule, { count }] of Object.entries(rules)) {
      if (drop && count % 2 === 0) {
        continue;
      }
      out[file] ??= {};
      out[file][rule] = { count: Math.max(1, count - 1) };
    }
  }
  return out;
}

describe('findGrowth', () => {
  it('reports a count that went up', () => {
    const base = { 'src/a.ts': { 'no-eval': { count: 2 } } };
    const current = { 'src/a.ts': { 'no-eval': { count: 3 } } };
    expect(findGrowth(base, current)).toEqual([
      { file: 'src/a.ts', rule: 'no-eval', before: 2, after: 3 },
    ]);
  });

  it('treats a new file or rule as growth from zero', () => {
    const current = { 'src/new.ts': { eqeqeq: { count: 1 } } };
    expect(findGrowth({}, current)).toEqual([
      { file: 'src/new.ts', rule: 'eqeqeq', before: 0, after: 1 },
    ]);
  });

  it('compares a renamed file against its old path', () => {
    const base = { 'src/old.ts': { eqeqeq: { count: 4 } } };
    const current = { 'src/new.ts': { eqeqeq: { count: 4 } } };
    expect(findGrowth(base, current, new Map([['src/new.ts', 'src/old.ts']]))).toEqual([]);
    expect(findGrowth(base, current)).toHaveLength(1);
  });

  test.prop([suppressions])('never reports a file compared with itself', (s) => {
    expect(findGrowth(s, s)).toEqual([]);
  });

  test.prop([suppressions, fc.boolean()])('never reports lowered or removed counts', (s, drop) => {
    expect(findGrowth(s, shrink(s, drop))).toEqual([]);
  });
});

describe('parseSuppressions', () => {
  it('reads what ESLint writes', () => {
    const text = '{"src/a.ts":{"no-eval":{"count":1}}}';
    expect(parseSuppressions(text, 'x')).toEqual({ 'src/a.ts': { 'no-eval': { count: 1 } } });
  });

  it.each([
    ['[]', 'an object of files'],
    ['{"a.ts":3}', 'should map rule IDs'],
    ['{"a.ts":{"r":{}}}', 'no usable count'],
    ['{"a.ts":{"r":{"count":-1}}}', 'no usable count'],
    ['{"a.ts":{"r":{"count":1.5}}}', 'no usable count'],
  ])('rejects %s', (text, message) => {
    expect(() => parseSuppressions(text, 'x')).toThrow(message);
  });
});

describe('parseRenames', () => {
  it('maps new paths to old ones and ignores everything else', () => {
    const status = ['M\tsrc/a.ts', 'R092\tsrc/old.ts\tsrc/new.ts', 'A\tsrc/b.ts', ''].join('\n');
    expect(parseRenames(status)).toEqual(new Map([['src/new.ts', 'src/old.ts']]));
  });
});
