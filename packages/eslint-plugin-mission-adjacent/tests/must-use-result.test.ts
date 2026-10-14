import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect } from 'vitest';

import { mustUseResult } from '../src/rules/must-use-result.js';
import { reportsFor, typedRuleTester } from './typed/harness.js';

const DECLS = `
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
declare function save(row: string): Result<number, Error>;
declare function saveAsync(row: string): Promise<Result<number, Error>>;
declare function log(line: string): void;
declare function count(): number;
declare const repo: { save(row: string): Result<number, Error> } | undefined;
`;

typedRuleTester().run('must-use-result', mustUseResult, {
  valid: [
    `${DECLS}
     const r = save('a');
     if (!r.ok) { throw r.error; }`,
    // void is the opt-out.
    `${DECLS} void save('a');`,
    `${DECLS} export function go(): Result<number, Error> { return save('a'); }`,
    // Doesn't return a Result.
    `${DECLS} log('a'); count();`,
    // Unawaited is no-floating-promises' job, not this rule's.
    `${DECLS} export function go(): void { void saveAsync('a'); }`,
    `${DECLS} export async function go(): Promise<void> { const r = await saveAsync('a'); log(String(r.ok)); }`,
    {
      code: `
        type Outcome = { ok: boolean };
        declare function run(): Outcome;
        run();`,
    },
  ],
  invalid: [
    {
      code: `${DECLS} save('a');`,
      errors: [{ messageId: 'dropped', data: { name: 'Result' } }],
    },
    {
      code: `${DECLS} export async function go(): Promise<void> { await saveAsync('a'); }`,
      errors: [{ messageId: 'dropped', data: { name: 'Result' } }],
    },
    // Optional call still returns a Result when it runs.
    {
      code: `${DECLS} repo?.save('a');`,
      errors: [{ messageId: 'dropped' }],
    },
    {
      code: `${DECLS}
        declare const api: { load(): Promise<Result<number, Error>> } | undefined;
        export async function go(): Promise<void> { await api?.load(); }`,
      errors: [{ messageId: 'dropped', data: { name: 'Result' } }],
    },
    {
      code: `
        type Outcome = { ok: boolean };
        declare function run(): Outcome;
        run();`,
      options: [{ types: ['Outcome'] }],
      errors: [{ messageId: 'dropped', data: { name: 'Outcome' } }],
    },
    // `| undefined` loses the alias, and the undefined member doesn't block the match.
    {
      code: `
        type Ok<T> = { ok: true; value: T };
        type Err<E> = { ok: false; error: E };
        type Result<T, E> = Ok<T> | Err<E>;
        declare function find(id: string): Result<number, Error> | undefined;
        find('a');`,
      options: [{ types: ['Result', 'Ok', 'Err'] }],
      errors: [{ messageId: 'dropped', data: { name: 'Ok' } }],
    },
    // A class instead of a union alias.
    {
      code: `
        declare class Result<T> { readonly value: T; }
        declare function load(): Result<string>;
        load();`,
      errors: [{ messageId: 'dropped', data: { name: 'Result' } }],
    },
  ],
});

describe('must-use-result invariants', () => {
  function body(calls: number, prefix: string): string {
    const lines = Array.from({ length: calls }, (_, i) => `${prefix}save('${i}');`);
    return `${DECLS}\nexport function go(): void {\n${lines.join('\n')}\n}`;
  }

  test.prop([fc.integer({ min: 0, max: 12 })], { numRuns: 25 })(
    'reports every dropped Result, once each',
    (calls) => {
      expect(reportsFor('must-use-result', mustUseResult, body(calls, ''))).toHaveLength(calls);
    },
  );

  test.prop([fc.integer({ min: 0, max: 12 })], { numRuns: 25 })(
    'never reports a call marked void',
    (calls) => {
      expect(reportsFor('must-use-result', mustUseResult, body(calls, 'void '))).toHaveLength(0);
    },
  );
});
