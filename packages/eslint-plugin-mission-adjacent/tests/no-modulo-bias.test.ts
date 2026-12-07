import { RuleTester } from '@typescript-eslint/rule-tester';
import { TSESLint } from '@typescript-eslint/utils';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect } from 'vitest';

import { noModuloBias } from '../src/rules/no-modulo-bias.js';

const ruleTester = new RuleTester();

const IMPORT = "import { randomBytes } from 'node:crypto';\n";

ruleTester.run('no-modulo-bias', noModuloBias, {
  valid: [
    'const odd = i % 2;',
    'const slot = Date.now() % n;',
    'const roll = crypto.randomInt(n);',
    'const cell = Math.floor(x * n);',
    // A buffer nobody filled from the RNG.
    'const r = buf.readUInt32BE(0) % n;',
    // The size of random bytes isn't random.
    `${IMPORT}const r = randomBytes(4).length % 2;`,
    // Random on the right isn't scaling random bits into a range.
    'const r = n % crypto.getRandomValues(new Uint32Array(1))[0];',
    // Halving keeps every result equally likely. Only multiply-and-floor maps a range.
    `${IMPORT}const half = Math.floor(randomBytes(4).readUInt32BE(0) / 2);`,
    // A local Math isn't the global one.
    `${IMPORT}const Math = { floor: (v: number) => v }; Math.floor(randomBytes(4).readUInt32BE(0) * n);`,
    // Misses the doc owns up to: a let, a const from another function, a value passed in.
    `${IMPORT}let bits = randomBytes(4).readUInt32BE(0); const r = bits % n;`,
    `${IMPORT}const bits = randomBytes(4).readUInt32BE(0); function draw(n: number) { return bits % n; }`,
    'function scale(bits: number, n: number) { return bits % n; }',
    // A power of two up to 256 divides every range: a byte, 16, 32 or 64 bits.
    `${IMPORT}const coin = randomBytes(1)[0]! % 2;`,
    `${IMPORT}const byte = randomBytes(4).readUInt32BE(0) % 256;`,
    'const nibble = crypto.getRandomValues(new Uint8Array(1))[0] % 16;',
    'const r = crypto.randomBytes(8).readBigUInt64BE(0) % 4n;',
    // A typed array nobody filled, or one filled in some other function.
    'const a = new Uint32Array(1); const r = a[0]! % 6;',
    'const a = new Uint32Array(1); function fill() { crypto.getRandomValues(a); } const r = a[0]! % 6;',
  ],
  invalid: [
    {
      code: 'const r = crypto.getRandomValues(new Uint32Array(1))[0] % n;',
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: `${IMPORT}const r = randomBytes(4).readUInt32BE(0) % n;`,
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: "import { getRandomValues } from 'node:crypto';\nconst r = getRandomValues(new Uint32Array(1))[0] % n;",
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: 'const r = crypto.randomBytes(8).readBigUInt64BE(0) % BigInt(n);',
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: `function draw(n: number) {
  const bits = crypto.getRandomValues(new Uint32Array(1))[0];
  return bits % n;
}`,
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: `${IMPORT}function draw(n: number) {
  const bits = randomBytes(4).readUInt32LE(0);
  return Math.floor(bits / 2 ** 32 * n);
}`,
      errors: [{ messageId: 'floorBias' }],
    },
    {
      code: `${IMPORT}const r = Math.floor(randomBytes(4).readUInt32BE(0) * n / 2 ** 32);`,
      errors: [{ messageId: 'floorBias' }],
    },
    {
      code: `${IMPORT}const r = (randomBytes(4).readUInt32BE(0) >>> 0) % n;`,
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: 'const [bits] = crypto.getRandomValues(new Uint32Array(1)); const r = bits % n;',
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: 'const bits = crypto.getRandomValues(new Uint32Array(1))[0] as number; const r = bits! % n;',
      errors: [{ messageId: 'moduloBias' }],
    },
    // MDN's way: fill an array in place, then read it.
    {
      code: `function roll(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0]! % 6;
}`,
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: `import { getRandomValues } from 'node:crypto';
function draw(n: number): number {
  const a = new Uint32Array(1);
  getRandomValues(a);
  const [bits] = a;
  return Math.floor(bits! * n / 2 ** 32);
}`,
      errors: [{ messageId: 'floorBias' }],
    },
    // Not a power of two, or bigger than a byte's range.
    {
      code: `${IMPORT}const r = randomBytes(1)[0]! % 6;`,
      errors: [{ messageId: 'moduloBias' }],
    },
    {
      code: `${IMPORT}const r = randomBytes(1)[0]! % 512;`,
      errors: [{ messageId: 'moduloBias' }],
    },
  ],
});

/** Whatever the left side is built from, if none of it is random the rule says nothing. */
describe('no-modulo-bias invariants', () => {
  const linter = new TSESLint.Linter();
  const config: TSESLint.FlatConfig.Config = {
    plugins: { 'mission-adjacent': { rules: { 'no-modulo-bias': noModuloBias } } },
    rules: { 'mission-adjacent/no-modulo-bias': 'error' },
  };

  const leaf = fc.constantFrom(
    'i',
    'count',
    '7',
    '2 ** 32',
    'Date.now()',
    'performance.now()',
    'items.length',
    'items[i]',
    'buf.readUInt32BE(0)',
    'Math.floor(t)',
    'crypto.randomInt(6)',
  );
  const { expr } = fc.letrec((tie) => ({
    expr: fc.oneof(
      { depthSize: 'small', withCrossShrink: true },
      leaf,
      fc
        .tuple(tie('expr'), fc.constantFrom('+', '-', '*', '/', '|', '&', '>>>'), tie('expr'))
        .map(([left, op, right]) => `(${String(left)} ${op} ${String(right)})`),
    ),
  }));

  test.prop([expr])('stays quiet on % over anything not random', (left) => {
    expect(linter.verify(`const r = ${left} % n;`, config)).toEqual([]);
  });

  test.prop([expr])('stays quiet on multiply-and-floor over anything not random', (left) => {
    expect(linter.verify(`const r = Math.floor(${left} * n);`, config)).toEqual([]);
  });
});
