# Adopting this

Turn the default config on in a real repo and it will report hundreds of things. Don't lower the bar to make that go away. Freeze what's there, stop it growing, and work it down.

## Install

`install.sh` copies one tagged release into your repo. Run it from the repo root with a clean working tree, so the install is one diff you can read. Download it somewhere else, or the download itself dirties the tree:

```sh
tag=$(gh release view --repo daresTheDevil/mission-adjacent --json tagName -q .tagName)
dir=$(mktemp -d)
gh release download "$tag" --repo daresTheDevil/mission-adjacent --pattern install.sh --dir "$dir"
bash "$dir/install.sh" "$tag" --rigor baseline
```

`--rigor` is `baseline` or `strict`, and the first install needs it. Strict adds `loud` for TypeScript, two opt-in squawk bans for Postgres, stricter linters plus a recursion ban for Go, and ten more rules for PowerShell. There's no default. Pick one.

`--layer gaming` adds the gaming layer on top, at either rigor. Repeat `--layer` for more than one. The release lists the layers it has, and an unknown name is refused.

It needs `git`, and `gh` logged in to download the release. If there's a `package.json` it also needs node and pnpm 10.5 or later. Earlier versions ignore overrides in `pnpm-workspace.yaml`. If there's a `go.mod` it needs Go 1.26 or later. If git tracks any `.ps1`, `.psm1` or `.psd1` file it needs pwsh 7.4.6 or later. npm, yarn and bun repos are refused, because the version pins below only work as pnpm overrides.

What it writes:

| Path | What |
|---|---|
| `mission-adjacent/STAMP` | `mission-adjacent <tag> <rigor>`, plus `layers=gaming` if you asked for one, and `go-from=<commit>` in a Go repo. The record of what's installed. |
| `mission-adjacent/*.tgz` | The plugin and config, packed. Not on npm, so they live here. |
| `mission-adjacent.eslint.mjs` | The config for your rigor and layers, with `projectService` on. |
| `eslint-suppressions.json` | What the freeze counted. Written once your ESLint config imports the generated file. |
| `.squawk.toml` | The Postgres config for your rigor. |
| `package.json` | Dev dependencies on the two tarballs, and `squawk-cli` pinned. |
| `pnpm-workspace.yaml` | Overrides: the plugin points at its tarball, and `typescript-eslint` and its `@typescript-eslint/*` packages are pinned to the version the config was tested with. Without that pin, a framework's own copy loads as a second instance of the plugin and ESLint refuses to start. |
| `package.json` `pnpm.overrides` | The same overrides, instead of `pnpm-workspace.yaml`, on pnpm 10 when `package.json` already has overrides. pnpm 10 ignores the YAML ones then. |
| `.golangci.yml` | The Go config for your rigor, if there's a `go.mod`. |
| `golangci-lint.mod`, `golangci-lint.sum` | golangci-lint pinned, in a module file of its own so its dependencies stay out of your `go.mod`. |
| `mission-adjacent/check-go-freeze.sh` | Fails CI when the Go freeze commit moves. Go repos only. |
| `mission-adjacent/rules.go` | ruleguard rules, which gocritic runs. Go repos only. |
| `mission-adjacent/_lint/` | golangci-lint's `main` plus mission-adjacent's own analyzers. What the lint command builds. Go repos only. |
| `mission-adjacent/rules-gaming.go` | The gaming layer's ruleguard rules. Go repos with `--layer gaming` only. |
| `go.mod`, `go.sum` | A requirement on `github.com/quasilyte/go-ruleguard/dsl`, which `rules.go` imports. A repo that vendors also gets `go mod vendor`. |
| `PSScriptAnalyzerSettings.psd1` | The PowerShell settings for your rigor. PowerShell repos only. |
| `mission-adjacent/psscriptanalyzer.ps1` | Fetches the pinned PSScriptAnalyzer, checks its hash, and lints. PowerShell repos only. |
| `powershell-suppressions.json` | What the PowerShell freeze counted. PowerShell repos only. |

Every copied config and rules file starts with the stamp. `golangci-lint.mod`, `golangci-lint.sum`, `check-go-freeze.sh` and `psscriptanalyzer.ps1` are copied as they are. Don't edit any of them. A rerun replaces them.

Without a `package.json` it skips ESLint and squawk's package, so you install squawk yourself. A `go.mod` still gets the Go files.

It refuses to write into a `mission-adjacent/` folder that has no stamp, since that one is yours.

If `.gitignore` hides anything it would write, like `*.tgz` hiding the tarballs, it stops before writing and says which line to add. Otherwise the commit would leave the tarballs out and the next clean install would fail.

A failure before it starts writing changes nothing at all. A failure after that says why and puts the repo back with `git reset --hard HEAD` and `git clean -fd`. Nothing is lost, because it refuses to start on what those two would destroy: untracked files that `status.showUntrackedFiles` hides, files marked `--assume-unchanged`, and a symlink at any path it writes. The autofix skips files git ignores and symlinks, so it never changes a file outside the commit.

It doesn't put back ignored files the tools it runs write. That's mostly `node_modules`, which pnpm has already changed, so run `pnpm install` after a failure. If git fails during the rollback, say on a held `.git/index.lock`, it runs the other steps anyway and prints the ones you still have to run.

## Wire it in

The installer never touches your ESLint config. Import the generated file once, before your own overrides, since whatever comes last wins:

```js
// eslint.config.mjs
import missionAdjacent from './mission-adjacent.eslint.mjs';

export default [
  ...missionAdjacent,
  // your own overrides
];
```

In a Nuxt app, pass it to `withNuxt()`, so the `.override()` calls you already chain on still win. `vue` gives `.vue` files the same rules, and `untyped` keeps the type-aware rules off files no tsconfig includes:

```js
// eslint.config.mjs
import { defineConfig } from 'eslint/config';
import { untyped, vue } from 'eslint-config-mission-adjacent';
import withNuxt from './.nuxt/eslint.config.mjs';
import missionAdjacent from './mission-adjacent.eslint.mjs';

export default withNuxt(
  defineConfig(missionAdjacent, vue, {
    files: ['tests/**', 'scripts/**', '*.config.*', '*.mjs'],
    extends: [untyped],
  }),
);
```

List every folder no tsconfig includes, or ESLint stops with "was not found by the project service". On the Nuxt 4 app I tried it on, that was `tests/`, `scripts/`, two top-level folders of its own, and root `.mjs` files, `mission-adjacent.eslint.mjs` included.

`vue` needs `vue-eslint-parser` 10.4.0 or later. Older ones report every binding that only the template reads.

Commit that, then run the installer again. If your ESLint config has style rules, the autofix restyles `mission-adjacent.eslint.mjs` too. That's fine. Every rerun restyles it the same way. Once your ESLint config imports `mission-adjacent.eslint.mjs`, the installer runs steps 1 and 2 below for you and checks that `eslint .` passes afterwards.

If `package.json` has a `typecheck` script, the installer runs it before and after the autofix, and stops if the autofix broke it. Without one, nothing checks that, so run your typecheck before you commit. An autofix can pass ESLint and still change types.

## Updating, changing rigor and layers

Rerun with a new tag to update. The rigor and layers come from the stamp, so `--rigor` and `--layer` are only needed to change them. Editing them in `mission-adjacent/STAMP` and rerunning does the same thing. Any `--layer` replaces the whole set, and `--layer none` drops them all. A rerun with the same tag, rigor and layers changes nothing.

v0.2.1 and earlier wrote to `vendor/mission-adjacent/`. A Go module with dependencies treats any `vendor/` folder as its vendored copies, and the build fails. A rerun moves the install to `mission-adjacent/`, and deletes `vendor/` if nothing else is in it. If your `.gitignore` has `!vendor/mission-adjacent/*.tgz`, change it to `!mission-adjacent/*.tgz` first, or the rerun stops and asks for it.

An update can bring new rules. If your ESLint config is wired in, the rerun freezes what they find, same as the first time.

## Postgres

squawk reads `.squawk.toml` from the repo root. Neither config sets a Postgres version, and a rerun would replace one if you did, so pass it on the command line. Run one command per migrations folder, with the version of the database that folder deploys to:

```sh
pnpm exec squawk --pg-version=14 db/app/*.sql
pnpm exec squawk --pg-version=18 --assume-in-transaction db/reports/*.sql
```

Some rules depend on the version. `prefer-repack` only fires from 19.

Pass `--assume-in-transaction` for a folder whose migration tool wraps each file in a transaction. Without it, squawk only knows a file runs in a transaction when the file says `BEGIN`, so `CREATE INDEX CONCURRENTLY` passes the lint and fails at deploy.

What squawk 2.70.0 can't see:

- psql variables like `:'name'`. They're a syntax error, and squawk checks nothing after the first one in that file. The file fails until you `--exclude-path` it, and then nothing in it is checked.
- SQL built at run time, by psql's `\gexec` or `EXECUTE` in a `DO` block. squawk checks the statement that builds it, not what it builds. A `CREATE INDEX` without `CONCURRENTLY` built either way passes.

Both go to review.

Adding a constraint always trips one rule. `prefer-robust-stmts` wants every statement safe to rerun, and `ADD CONSTRAINT` has no `IF NOT EXISTS`. The usual guard, `DROP CONSTRAINT IF EXISTS` first, trips `ban-drop-constraint`. Keep both rules on and mark the add:

```sql
SET lock_timeout = '2s';
SET statement_timeout = '5s';
-- squawk-ignore prefer-robust-stmts
ALTER TABLE invoice ADD CONSTRAINT invoice_total_check CHECK (total >= 0) NOT VALID;
```

That file is silent under strict. Every exception shows in the migration it's in. The timeout values are mine. Why each rule is there, and which ones squawk's defaults add without a source behind them, is in [research/postgres.md](research/postgres.md).

## Go

With a `go.mod` at the root, the installer writes the Go files above and builds golangci-lint once, so a bad pin fails the install instead of your CI. Lint from the repo root:

```sh
env GOWORK=off go run -mod=readonly -modfile=golangci-lint.mod ./mission-adjacent/_lint run ./...
```

`GOWORK=off` is there because a `go.work` in the repo or any folder above it turns on workspace mode, and go run refuses `-modfile` there. So this lints the root module only. Other modules in your `go.work`, and any subfolder with its own `go.mod`, aren't linted. A workspace that vendors is refused unless `go.mod` already requires `github.com/quasilyte/go-ruleguard/dsl`, since the installer can't vendor that requirement there. Install from a checkout with no `go.work`, then run `go work vendor` in the workspace.

go run turns every failing exit into 1. golangci-lint's 1 means it found problems, and 3, 5 and 7 mean it broke, but they all come out as 1. The real code is on the `exit status N` line go run prints to stderr.

`mission-adjacent/_lint/` is golangci-lint's own `main` plus the analyzers golangci-lint doesn't have, like strict's recursion ban. go run builds it against `golangci-lint.mod`. The go command skips `_` folders in `./...`, so your build, `go vet` and `go mod tidy` never see it. An editor might show its imports as missing. Stock golangci-lint refuses the strict config, since it doesn't know `norecursion`.

The first run downloads and compiles golangci-lint through your module proxy, about a minute of CPU. After that it's cached. `go tool` would be shorter, but it refuses any repo with a `vendor/` folder. [ADR 0012](adr/0012-go-lint-delivery-and-freezing.md) has the reasons for all of this.

With `--layer gaming`, `.golangci.yml` gets gosec G404 and a second rules file, `mission-adjacent/rules-gaming.go`, at either rigor. golangci-lint has no include, so `compose-golangci.sh` in the release edits the rigor's config. `--layer none` takes both out.

The installer owns `.golangci.yml`. golangci-lint has no include, so there's nowhere to put your own settings that a rerun won't replace. It refuses to install over a config it didn't write, including `.golangci.yaml`, `.toml` or `.json`, since golangci-lint reads only one.

`mission-adjacent/rules.go` holds the rules golangci-lint has no linter for, like the goto ban. gocritic runs them through ruleguard, and nothing else from gocritic is on. The build tag keeps the file out of your build. It sits in a plain folder because `go mod tidy` skips dot folders, and would drop the dsl requirement the rules need. A rules file that won't load fails the lint.

golangci-lint's cache doesn't read the rules files ([golangci-lint#1999](https://github.com/golangci/golangci-lint/issues/1999)). So each release puts their hash in `mission-adjacent/_lint/main.go`, and golangci-lint keys its cache on a hash of that binary. Pull an upgrade and the old results stop matching. Nobody has to clear anything. Edit a rules file by hand and the cache won't notice, but the next install overwrites it anyway.

Don't run `--fix` on the whole repo. govet and staticcheck fix the same `fmt.Printf(s)` two different ways, and the result compiles and prints a literal `%s`.

### The Go freeze

golangci-lint has no suppressions file. What it has is `issues.new-from-rev`: report only problems on lines changed since a commit. The first Go install pins the commit you installed on, writes it into `.golangci.yml` and records it as `go-from` in the stamp. Reruns keep it. Existing problems stay quiet, and a new or edited line gets linted in full.

CI needs that commit in its clone, so fetch full history. Without it golangci-lint can't diff, logs a warning, and reports every frozen problem. The build goes red. That's on purpose.

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
- run: env GOWORK=off go run -mod=readonly -modfile=golangci-lint.mod ./mission-adjacent/_lint run ./...
- run: bash mission-adjacent/check-go-freeze.sh --base origin/${{ github.base_ref }}
```

Run the check on pull requests. On a push, `github.base_ref` is empty and there's nothing to compare against.

`check-go-freeze.sh` fails when the pin moves or goes away, and when the pinned commit isn't in the clone. Moving the pin freezes everything that changed in between, so the check makes that a failure someone has to merge past on purpose. It's only safe right after a run with no pin comes back clean. If history was rewritten and the commit is gone, the installer refuses to run. Delete `go-from` from the stamp and rerun to freeze at HEAD.

What it misses:

- funlen, gocyclo and gocognit report on the `func` line. A frozen long function can keep growing as long as nobody touches that line.
- Moving code unfreezes it. Move a function to another file and its old problems come back. A plain rename keeps them frozen, since git sees it.
- Rewriting history on main can drop the pinned commit. Then everything is reported, which fails closed, and the fix above moves the pin.
- Nothing counts what's frozen. There's no file whose numbers go down. To see how much is left, copy `.golangci.yml` without the `new-from-rev` line and pass the copy with `--config`.
- None of it holds if someone can merge with CI red.

## PowerShell

If git tracks any `.ps1`, `.psm1` or `.psd1` outside `mission-adjacent/`, the installer writes the three PowerShell files above and freezes what's there. Lint from the repo root:

```sh
pwsh -NoProfile -File mission-adjacent/psscriptanalyzer.ps1
```

It lints every PowerShell file git tracks or would track, so ignored files are skipped. Exit 0 is clean, 1 is problems, 2 means it broke. `-All` reports everything, frozen or not, and `-Json` prints JSON.

The first run downloads PSScriptAnalyzer 1.25.0 from the PowerShell Gallery, 14.6 MB, and refuses it unless the sha256 matches the one in the wrapper. It keeps 7.5 MB of it in a cache folder: `MISSION_ADJACENT_CACHE` if set, else `%LOCALAPPDATA%\mission-adjacent` on Windows, else `mission-adjacent` under `XDG_CACHE_HOME` or `~/.cache`. If CI can't reach the Gallery, put the same `.nupkg` on a mirror and set `PSSCRIPTANALYZER_URL`. The hash is checked when the package is downloaded, not on every run. On a self-hosted runner that keeps the cache, don't let a job from a fork PR write to the same cache as a job with secrets. [ADR 0014](adr/0014-powershell-delivery-and-freezing.md) has the reasons.

The installer owns `PSScriptAnalyzerSettings.psd1` and refuses to install over one it didn't write. PSScriptAnalyzer finds it at the root, and the VS Code extension's `powershell.scriptAnalysis.settingsPath` defaults to that name. The extension runs its own copy of PSScriptAnalyzer, though, and its own description of that setting says it "may not work as expected currently". Trust CI. The editor doesn't know about the freeze either, so it shows frozen problems too.

### The PowerShell freeze

PSScriptAnalyzer has no suppressions file, so the wrapper keeps one. `powershell-suppressions.json` has the same shape as `eslint-suppressions.json` and works the same way: a count per file and rule. Go over a count and every problem of that rule in that file is listed. Fix some and the run fails until you lower the count:

```sh
pwsh -NoProfile -File mission-adjacent/psscriptanalyzer.ps1 -Prune
```

`-Prune` only lowers counts. It refuses if anything grew. Commit what it writes.

In CI, check the counts didn't grow since the base branch:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
- run: pwsh -NoProfile -File mission-adjacent/psscriptanalyzer.ps1
- run: pwsh -NoProfile -File mission-adjacent/psscriptanalyzer.ps1 -Base origin/${{ github.base_ref }}
```

Pull requests only, same as the others. `-Base` only needs the base branch's commit, not full history. If the base branch has no suppressions file, it passes and says to review the new one by hand. It lets through counts for rules your settings run now and the base's didn't, since an update freezes those.

A file that doesn't parse gets frozen at install, like any other problem. After that a new one is never let in, because a file that doesn't parse gets no other lint.

What it misses:

- It counts, it doesn't remember. Fix one problem and add another of the same rule in the same file, and the count hasn't moved.
- Counts don't follow a renamed file, and `-Prune` won't move them. Rename the key in `powershell-suppressions.json` by hand. `-Base` follows the rename.
- Moved code brings its problems with it, and the new file fails.
- PSScriptAnalyzer has no rule for function length, complexity, parameter count or recursion. TypeScript and Go have them. PowerShell doesn't, yet.
- The installer doesn't remove the PowerShell files when the last `.ps1` goes. Delete them by hand.
- None of it holds if someone can merge with CI red.

## Freezing by hand

This uses ESLint's bulk suppressions (ESLint 9.24 or later). The installer does steps 1 and 2. They're here for when you want to run them yourself, and for `loud`.

### 1. Fix what fixes itself

```sh
npx eslint --fix .
```

Run your typecheck after it. Some fixes change what TypeScript infers.

`--fix` also rewrites code whose problems are frozen. That goes for every later `--fix`, including a pre-commit hook or fix-on-save. When it fixes a frozen problem, plain `eslint` fails until you prune, below.

### 2. Freeze the rest

```sh
npx eslint --suppress-all .
```

That writes `eslint-suppressions.json`: for each file, for each rule, how many violations it has today. Commit it. Only `error` severity gets counted.

From then on, plain `npx eslint .` passes as long as no file has more violations of a rule than its recorded count. Go one over and every violation of that rule in that file gets reported, not only the new one.

### 3. Work it down

After fixing some:

```sh
npx eslint --prune-suppressions .
```

That lowers the counts to match. Commit it. Until you do, plain `eslint` fails and says the suppressions are unused, so the file can't quietly stay higher than the code. Don't put `--pass-on-unpruned-suppressions` in CI. It turns that off.

### 4. Stop it growing

`--prune-suppressions` lowers counts. Rerunning `--suppress-all` raises them, and the diff looks like a routine update. [`packages/harness/src/check-suppressions.ts`](../packages/harness/src/check-suppressions.ts) fails CI when any file or rule count is higher than on the base branch. The harness isn't published, so copy that file and `suppressions.ts` next to it into a `scripts/` folder in your repo. `npx tsx` runs them without a build step.

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
- run: npx eslint .
- run: npx tsx scripts/check-suppressions.ts --base origin/${{ github.base_ref }}
```

Same as the Go check: pull requests only.

Run it from the directory ESLint runs in, since the paths in the file are relative to that. A renamed file is compared against its old path. If the base branch has no suppressions file, it passes and says to review the new file by hand.

### What this doesn't catch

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

- Only the tests of `if`, `?:`, `while`, `do`/`while` and `for` get MC/DC. `return a && b` and `const ok = a && b` get short-circuit coverage instead: it checks each side of the `&&` was the one returned, not that each condition changed the result on its own. Clang gives both MC/DC. When I counted in October 2026, this repo's own source had 17 of 47 `&&`/`||` chains like that, 13 of them in a `return`. It's grown since.
- A single-condition `if` counts toward its MC/DC total. Clang leaves those to branch coverage. Covering one only takes both branches, so this moves the percentage a little and hides nothing.
- It's young and has one maintainer.

Use it for coverage and MC/DC only. Those run locally, need no account and give the same answer every run. Its scoring features (quality, security and assertions) send your code to a paid hosted service and come back with a judgment instead of a measurement, so they aren't a rung here. Assertion scoring asks the question [mutation testing](#mutation-testing) answers, and Stryker answers it by running the mutants.
