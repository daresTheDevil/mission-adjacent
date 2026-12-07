// @ts-check
/**
 * eslint-config-mission-adjacent
 *
 * Six exports.
 *
 *   default  ESLint recommended, typescript-eslint strict-type-checked, a short
 *            list of core rules, and every core mission-adjacent rule. Type-aware, so
 *            it needs `parserOptions.projectService` and a tsconfig. Touches
 *            JavaScript and TypeScript files only.
 *   spine    The six core mission-adjacent rules that run on syntax alone. No
 *            tsconfig needed. Start here if type-aware lint isn't wired up yet.
 *   loud     Stricter rules that report thousands of things on old code. Spread it
 *            after the default and adopt it behind bulk suppressions. See
 *            docs/adopting.md.
 *   vue      The default's rules for .vue files. Leaves the parser to whatever
 *            Vue setup you already have. Needs vue-eslint-parser 10.4.0 or
 *            later. Older ones can't see the template, so no-useless-assignment
 *            flags every binding only the template reads.
 *   untyped  Turns off every rule that needs types. For files no tsconfig
 *            includes. Has no `files`, so wrap it in one that does.
 *   gaming   The gaming layer. Off unless you spread it after the rest. Rules
 *            only, no `files`, so it reaches .vue too.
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
const VUE_FILES = ['**/*.vue'];

/**
 * Gives `files` to every block that sets a parser or rules and has none.
 * Without it, typescript-eslint's parser lands on .vue and anything else the
 * repo lints with its own parser.
 *
 * @param {string[]} files
 * @param {import('eslint').Linter.Config[]} configs
 * @returns {import('eslint').Linter.Config[]}
 */
function onlyIn(files, configs) {
  return configs.map((config) => {
    if (config.files !== undefined) {
      return config;
    }
    if (config.languageOptions === undefined && config.rules === undefined) {
      return config;
    }
    return { ...config, files };
  });
}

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
      // Mine. The Go configs ask the same of //nolint through nolintlint.
      'mission-adjacent/require-disable-reason': 'error',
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

const typeAware = onlyIn(SOURCE_FILES, defineConfig(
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
      // Off. It calls a cast unnecessary when the cast is what picks a generic's
      // type, as in `getQuery() as Params`, and its autofix deletes it. ESLint
      // fixes suppressed problems too, so freezing it doesn't help.
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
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
));

export default typeAware;

/**
 * @param {import('eslint').Linter.Config} config
 * @param {string[]} files
 */
function sameFiles(config, files) {
  return JSON.stringify(config.files) === JSON.stringify(files);
}

// The test-file exceptions stay out. A .vue file is never a test.
const codeRules = Object.assign(
  {},
  ...typeAware.filter((config) => !sameFiles(config, TEST_FILES)).map((config) => config.rules),
);

export const vue = defineConfig({
  files: VUE_FILES,
  plugins: {
    'mission-adjacent': plugin,
    '@typescript-eslint': tseslint.plugin,
  },
  // typescript-eslint won't type a .vue file unless it knows the extension.
  languageOptions: { parserOptions: { extraFileExtensions: ['.vue'] } },
  rules: codeRules,
});

/** @type {import('eslint').Linter.RulesRecord} */
const typedPluginRules = {};
for (const [name, rule] of Object.entries(missionAdjacent.rules)) {
  if (rule.meta.docs?.requiresTypeChecking === true) {
    typedPluginRules[`mission-adjacent/${name}`] = 'off';
  }
}

// typescript-eslint's disableTypeChecked only knows its own rules. The plugin's
// would still ask for types and crash.
export const untyped = defineConfig(tseslint.configs.disableTypeChecked, {
  rules: typedPluginRules,
});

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

export const gaming = defineConfig({
  plugins: {
    'mission-adjacent': plugin,
  },
  rules: {
    // GLI-19 v4.0 §5.3.1, NV TS1 §1.400(2)(b), 25 CFR 547.14(c)(1).
    'mission-adjacent/no-weak-random': 'error',
    // 25 CFR 547.14(f)(2), (f)(4), GLI-19 v4.0 §5.2.3(a).
    'mission-adjacent/no-modulo-bias': 'error',
  },
});
