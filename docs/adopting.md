# Adopting this on code that already exists

Turn the default config on in a real repo and it will report hundreds of things. Don't lower the bar to make that go away. Freeze what's there, stop it growing, and work it down.

This uses ESLint's bulk suppressions (ESLint 9.24 or later).

## 1. Fix what fixes itself

```sh
npx eslint --fix .
```

## 2. Freeze the rest

```sh
npx eslint --suppress-all .
```

That writes `eslint-suppressions.json`: for each file, for each rule, how many violations it has today. Commit it. Only `error` severity gets counted.

From then on, plain `npx eslint .` passes as long as no file has more violations of a rule than its recorded count. Go one over and every violation of that rule in that file gets reported, not only the new one.

## 3. Work it down

After fixing some:

```sh
npx eslint --prune-suppressions .
```

That lowers the counts to match. Commit it. Until you do, plain `eslint` fails and says the suppressions are unused, so the file can't quietly stay higher than the code. Don't put `--pass-on-unpruned-suppressions` in CI. It turns that off.

## 4. Stop it growing

`--prune-suppressions` lowers counts. Rerunning `--suppress-all` raises them, and the diff looks like a routine update. [`packages/harness/src/check-suppressions.ts`](../packages/harness/src/check-suppressions.ts) fails CI when any file or rule count is higher than on the base branch. The harness isn't published, so copy that file and `suppressions.ts` next to it into a `scripts/` folder in your repo. `npx tsx` runs them without a build step.

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npx eslint .
- run: npx tsx scripts/check-suppressions.ts --base origin/${{ github.base_ref }}
```

Run it from the directory ESLint runs in, since the paths in the file are relative to that. A renamed file is compared against its old path. If the base branch has no suppressions file, it passes and says to review the new file by hand.

## What this doesn't catch

- It counts, it doesn't remember. Fix one `no-eval` in a file and add a different one in the same file, and the count hasn't moved.
- Paths are the keys. The check follows renames git detects. Split a file in two and the new file's violations show up as growth.
- None of it holds if someone can merge with CI red.

## Adding `loud`

`loud` is stricter rules that report thousands of things on old code. Spread it after the default config, then suppress only its rules:

```sh
npx eslint --suppress-rule @typescript-eslint/no-magic-numbers \
  --suppress-rule @typescript-eslint/strict-boolean-expressions .
```

`--suppress-rule` repeats. Doing it one rule at a time keeps each commit readable.

## The same idea for other checks

Every one of these works the same way: report first, set a floor at today's number, and raise the floor when the number goes up.

### Type coverage

[type-coverage](https://github.com/plantain-00/type-coverage) counts how much of the code the checker knows the type of. `--strict` also counts `as` casts and non-null `!`.

```sh
npx type-coverage -p tsconfig.json --strict --at-least 99
```

`--at-least` fails below the number. `--update-if-higher` raises a `typeCoverage.atLeast` stored in `package.json` whenever coverage goes up, so the floor only moves one way. This repo runs it at 99.4 for the plugin and 99 for the harness.

### Mutation testing

[StrykerJS](https://stryker-mutator.io/docs/stryker-js/introduction/) changes the code one small piece at a time and checks a test fails. A change that no test notices is logic nothing pins down. It can't find logic that's missing, only logic that's there and untested.

With Vitest it needs `@stryker-mutator/vitest-runner` (Vitest 2 or later, no browser mode). The switch between reporting and gating is one setting:

```json
{
  "testRunner": "vitest",
  "incremental": true,
  "thresholds": { "high": 80, "low": 60, "break": null }
}
```

`break: null` is the default and never fails the build. Set it to a number and Stryker exits 1 below it. `incremental` only retests what changed and keeps its results in `reports/stryker-incremental.json`, so cache that file in CI. It doesn't notice changes to dependencies or to files that are neither mutated nor tests.

### MC/DC

NASA NPR 7150.2D (SWE-219) requires 100% MC/DC on safety-critical components: every condition in a decision shown to change the outcome on its own. Branch coverage doesn't measure that.

[Supercov](https://github.com/supercorp-ai/supercov) (MIT) does, for JavaScript and TypeScript:

```sh
npx supercov -- npm test
npx supercov runs latest gaps
```

I ran it against Clang's `-fcoverage-mcdc` on nine decisions with three input sets each, and it gave the same answer on every condition. Know the differences before you trust a percentage:

- Only the tests of `if`, `?:`, `while`, `do`/`while` and `for` get MC/DC. `return a && b` and `const ok = a && b` get short-circuit coverage instead: it checks each side of the `&&` was the one returned, not that each condition changed the result on its own. Clang gives both MC/DC. In this repo's own source that's 17 of 47 `&&`/`||` chains, 13 of them in a `return`.
- A single-condition `if` counts toward its MC/DC total. Clang leaves those to branch coverage. Covering one only takes both branches, so this moves the percentage a little and hides nothing.
- It's young and has one maintainer.

Use it for coverage and MC/DC only. Those run locally, need no account and give the same answer every run. Its scoring features (quality, security and assertions) send your code to a paid hosted service and come back with a judgment instead of a measurement, so they aren't a rung here. Assertion scoring asks the question [mutation testing](#mutation-testing) answers, and Stryker answers it by running the mutants.
