import { RuleTester } from '@typescript-eslint/rule-tester';

import { noWeakRandom } from '../src/rules/no-weak-random.js';

const ruleTester = new RuleTester();

ruleTester.run('no-weak-random', noWeakRandom, {
  valid: [
    "import { randomInt } from 'node:crypto'; const roll = randomInt(6);",
    'const roll = crypto.randomInt(6);',
    'crypto.getRandomValues(new Uint32Array(1));',
    // A local Math isn't the global one.
    'const Math = { random: () => 4 }; Math.random();',
    'function draw(Math: { random(): number }) { return Math.random(); }',
    // Other Math members are fine.
    'const top = Math.max(1, 2);',
    "const floor = Math['floor'](1.5);",
    'const { floor } = Math;',
    // A computed key it can't read isn't flagged. The doc says so.
    'const key = pick(); Math[key]();',
    // Some other object's random.
    'rng.random();',
    // Misses the doc owns up to: Math through an alias, or through globalThis.
    'const m = Math; m.random();',
    'globalThis.Math.random();',
  ],
  invalid: [
    { code: 'const roll = Math.random();', errors: [{ messageId: 'weakRandom' }] },
    { code: "const roll = Math['random']();", errors: [{ messageId: 'weakRandom' }] },
    { code: 'const roll = Math[`random`]();', errors: [{ messageId: 'weakRandom' }] },
    { code: 'const { random } = Math;', errors: [{ messageId: 'weakRandom' }] },
    { code: 'const { random: draw } = Math;', errors: [{ messageId: 'weakRandom' }] },
    // A default value is a source too.
    { code: 'function pp({ random } = Math) { return random(); }', errors: [{ messageId: 'weakRandom' }] },
    { code: 'const pick = ({ random: r } = Math) => r();', errors: [{ messageId: 'weakRandom' }] },
    // Reading it is enough. Calling it later through another name is the same thing.
    { code: 'const draw = Math.random;', errors: [{ messageId: 'weakRandom' }] },
    { code: 'const roll = Math?.random();', errors: [{ messageId: 'weakRandom' }] },
    {
      code: 'function shuffle<T>(xs: T[]): T[] { return xs.sort(() => Math.random() - 0.5); }',
      errors: [{ messageId: 'weakRandom' }],
    },
  ],
});
