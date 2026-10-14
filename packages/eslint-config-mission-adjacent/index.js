// @ts-check
/**
 * eslint-config-mission-adjacent
 *
 * Three exports.
 *
 *   default  ESLint recommended, typescript-eslint strict-type-checked, a short
 *            list of core rules, and every mission-adjacent rule. Type-aware, so
 *            it needs `parserOptions.projectService` and a tsconfig.
 *   spine    The five mission-adjacent rules that run on syntax alone. No
 *            tsconfig needed. Start here if type-aware lint isn't wired up yet.
 *   loud     Stricter rules that report thousands of things on old code. Spread it
 *            after the default and adopt it behind bulk suppressions. See
 *            docs/adopting.md.
 *
 * Not certified or validated for safety-critical use. See the README.
 */
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import missionAdjacent from 'eslint-plugin-mission-adjacent';

// ESLint 10's defineConfig() and typescript-eslint 8's RuleCreator disagree
// about the shape of a rule context. Types only. The rules run fine, so the
// plugin goes through `unknown` on its way in.
const plugin = /** @type {import('eslint').ESLint.Plugin} */ (
  /** @type {unknown} */ (missionAdjacent)
);

const SOURCE_FILES = ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];
const TS_FILES = ['**/*.{ts,tsx,mts,cts}'];
const TEST_FILES = ['**/*.{test,spec}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];

export const spine = defineConfig(
  {
    // No `files`, so the plugin is there for any block that names its rules,
    // whatever file types the rest of your config lints.
    plugins: {
      'mission-adjacent': plugin,
    },
  },
  {
    // Works on its own: ESLint only lints .ts files that some block names, and
    // its default parser can't read TypeScript.
    files: SOURCE_FILES,
    languageOptions: { parser: tseslint.parser },
    rules: {
      // Power of 10 rule 5.
      'mission-adjacent/require-assertion-density': 'error',
      // Power of 10 rule 2. Catches while(true) and for(;;) with no way out, and
      // nothing subtler.
      'mission-adjacent/bounded-loops': 'error',
      // Power of 10 rule 1. Direct recursion only.
      'mission-adjacent/no-unbounded-recursion': 'error',
      // JSF AV 3. 20 is its number.
      'mission-adjacent/cyclomatic-complexity': ['error', { max: 20 }],
      // Sonar S3776. 15 is Sonar's number, not a safety standard's.
      'mission-adjacent/cognitive-complexity': ['error', { max: 15 }],
    },
  },
  {
    // Power of 10 rule 5 is about checks inside the code. In a test file the
    // test is the check, and `expect` isn't an assertion this rule knows.
    files: TEST_FILES,
    rules: {
      'mission-adjacent/require-assertion-density': 'off',
    },
  },
);

export default defineConfig(
  // typescript-eslint's presets don't include this. Without it no-empty,
  // no-fallthrough and no-unreachable are all off.
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    rules: {
      // JSF AV 180: no implicit conversion that can lose information.
      eqeqeq: ['error', 'always'],
      'no-implicit-coercion': 'error',
      // Power of 10 rule 8 limits the preprocessor. eval is the closest thing
      // JavaScript has. That mapping is mine.
      'no-eval': 'error',
      'no-new-func': 'error',
      // JSF AV 188: labels only in a switch. JavaScript's switch has no
      // labels, so that's none. AV 189 would allow a jump out of nested loops.
      // This doesn't. Pull the loops into a function and return.
      'no-labels': 'error',
      // NUREG/CR-6463 2.4.3.2: a variable has one purpose.
      'no-param-reassign': 'error',
      // Power of 10 rule 4: a function fits on one page, about 60 lines.
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      // JSF AV 110: no more than 7 arguments.
      'max-params': ['error', 7],
      // JSF AV 194: a switch covers every value or has a default. No
      // preset turns this on.
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { requireDefaultForNonUnion: true },
      ],
      // Lives in the stylistic preset, which I don't pull in. `a || b` on a
      // nullable `a` also swallows 0 and ''.
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
    },
  },
  spine,
  {
    // These two need type information. TypeScript files only, so
    // typescript-eslint's disableTypeChecked recipe for .js files still works.
    files: TS_FILES,
    rules: {
      // JSF AV 115.
      'mission-adjacent/must-use-result': 'error',
      // AUTOSAR A18-5-2.
      'mission-adjacent/require-using': 'error',
    },
  },
  {
    // A describe() block is a function, and it's rarely under 60 lines.
    files: TEST_FILES,
    rules: {
      'max-lines-per-function': 'off',
    },
  },
);

export const loud = defineConfig({
  plugins: {
    '@typescript-eslint': tseslint.plugin,
  },
  rules: {
    // JSF AV 151: no bare numbers in code.
    '@typescript-eslint/no-magic-numbers': [
      'error',
      {
        ignore: [-1, 0, 1],
        ignoreEnums: true,
        ignoreNumericLiteralTypes: true,
        ignoreTypeIndexes: true,
      },
    ],
    // JSF AV 142: initialize every variable before use.
    '@typescript-eslint/init-declarations': ['error', 'always'],
    // The defaults let `if (count)` through. These don't.
    '@typescript-eslint/strict-boolean-expressions': [
      'error',
      { allowNumber: false, allowString: false, allowNullableObject: false },
    ],
    // Mine: an `as` that narrows is a claim the compiler can't check.
    '@typescript-eslint/no-unsafe-type-assertion': 'error',
    // Mine: a function that can't mutate its arguments is easier to reason about.
    '@typescript-eslint/prefer-readonly-parameter-types': 'error',
  },
});
