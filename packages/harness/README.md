# harness

Private. Never published. This repo's own checks, kept in the workspace so they
can use the local plugin and config.

## `verify:exhibits`

```sh
pnpm --filter harness verify:exhibits
```

Lints each sample twice: once with `js.configs.recommended`, once with `spine`.
Each sample has to pass the first clean. Under the second, a bad sample has to
fire its folder's rule and a good one has to stay quiet. Exits 1 if any sample
doesn't.

The samples live at the repo root in `samples/typescript/<rule>/`, with the rule
named without its `mission-adjacent/` prefix. Every rule folder needs a `bad.ts`.
`good.ts` is optional. Anything else in there fails the run, so a misnamed file
can't be skipped quietly. A new folder is picked up on the next run.

Layer samples live in `samples/typescript-<layer>/<rule>/`, same rules. They're
linted with `spine` plus the layer's export, the way a repo spreads it. A new
layer folder isn't picked up by itself. Add it to `FOLDERS` in `verify-exhibits.ts`. Go's are
in `samples/go-<layer>/`, under `verify:go`.

## `verify:postgres`

```sh
pnpm --filter harness verify:postgres
```

Runs squawk on `samples/postgres/<rule>/{bad,good}.sql` with
`configs/postgres/baseline.squawk.toml` and again with `strict.squawk.toml`, at
`--pg-version=19`. A bad sample has to fire its rule under strict. Under
baseline it has to fire too, unless strict's `included_rules` adds that rule, in
which case it must not. A good sample has to leave strict silent. Same folder
rules as above. squawk is pinned at 2.70.0 in this package.

## `verify:go`

```sh
pnpm --filter harness verify:go
```

Runs golangci-lint on `samples/go/<linter>/{bad,good}.go` with
`configs/go/baseline.golangci.yml` and again with `strict.golangci.yml`. gosec,
revive and govet's extra analyzers get a folder per rule instead, like
`gosec-G115` or `govet-shadow`. A bad sample has to fire its linter, or its rule
when the folder names one, under strict, and under baseline exactly when it isn't
in the script's strict-only list. A good sample has to leave both silent.

`samples/go-gaming/` is the gaming layer, composed into each config by
`scripts/compose-golangci.sh` the way the installer does it. Its bad samples
have to fire at both rigors with the layer and stay quiet without it. Every good
sample has to stay quiet under all four configs.

gocritic runs only ruleguard, so its folders are `ruleguard-<rule>`, one per
function in `configs/go/rules.go`, or `rules-gaming.go` for the layer. Each rule's message has to start with its
name, or its sample can't tell it from the others.

Each sample is copied into its own package in a scratch module, laid out the
way the installer leaves a repo, so a bad and a good sample can't see each
other. The lint cache is kept per version of the rules files, since golangci-lint's
own cache doesn't notice it changing. It also fails when strict turns on a linter
or rule with no folder, or a folder names something strict doesn't run.

golangci-lint is pinned in `configs/go/golangci-lint.mod`. The scratch module
gets `configs/go/lint/` as `mission-adjacent/_lint/`, golangci-lint's `main` plus
the analyzers, built by `go run -mod=readonly -modfile=...` the first time,
which needs Go 1.26 or later and the module proxy.

## `verify:powershell`

```sh
pnpm --filter harness verify:powershell
```

Runs `scripts/psscriptanalyzer.ps1 -All -Json` on `samples/powershell/<rule>/`
with `configs/powershell/baseline.psd1` and again with `strict.psd1`. Each folder
holds a `bad` and a `good` file, `.ps1`, or `.psm1` for the two rules that only
fire in a module. A bad sample has to fire its rule under strict, and under
baseline exactly when it isn't in the script's strict-only list. A good sample
has to leave both silent. Folders are named without the `PS` prefix.

It fails when strict runs a rule with no folder, or a folder names a rule strict
doesn't run. Last, it lints the wrapper itself under strict, since every
PowerShell repo lints its copy. Needs pwsh 7.4.6 or later, and the PowerShell
Gallery the first time.

## `test:install`

```sh
pnpm --filter harness test:install
```

Builds a release folder with `scripts/build-release.sh --unreleased` and runs
`scripts/install.sh --from` it into scratch git repos: new repos at both rigors,
the gaming layer at both, a rerun that keeps a hand-set rigor or a stamped
layer, an existing repo whose violations get frozen, Go modules (vendored,
tidied, frozen, with the gaming layer, moved out of an old `vendor/` install),
PowerShell repos, and every failure path, each checked to leave the repo as it was. It also runs
`build-release.sh` without the flag in a clone, tagged and not. Repos with a
`package.json` get `pnpm install`, so it needs the network, and the Go cases
need Go 1.26 or later. The PowerShell cases need pwsh 7.4.6 or later.
`install-tests/psscriptanalyzer.e2e.ts` runs the wrapper on its own: the freeze,
`-Prune`, `-Base`, and a download whose hash is wrong. `pnpm test` leaves both
out.

It doesn't cover the real `gh release download`. A stub `gh` only fails.

## `check:applicability` and `applicability`

```sh
pnpm --filter harness applicability        # regenerate docs/applicability.md
pnpm --filter harness check:applicability  # fail if it's out of date or wrong
```

`docs/applicability.json` is the source. The check fails if the markdown doesn't
match it, if a row names a rule that's off in the export it claims, or if a
plugin rule has no row and isn't listed as not from a standard.

A row with `"layer": "gaming"` belongs to that opt-in layer and renders under its
own heading. It can point at a core rule, which says every repo already has it.
It can't claim a rule for the `gaming` export that a core export already runs, or
name that export before it exists.

Postgres rows are checked by running squawk: a row's rule has to fire on its own
bad sample under the config for the rigor the row claims. Every rule that fires
under strict needs a row, or a `squawk/<rule>` entry under not from a standard.

Go rows work the same way with golangci-lint. A rule is a sample folder under
`samples/go/`, like `gosec-G115`, and it's on at a rigor when its bad sample
fires under that config. What strict runs comes from the config, not the
samples, so a linter added without a sample still needs a row. Every row with a
TypeScript verdict needs a Go verdict too, gaming rows included. A gaming row can
claim a Go rule `"in": "gaming"` when its sample fires with the layer and not
without it. Needs Go 1.26 or later on PATH.

PowerShell rows name `psscriptanalyzer` rules by their sample folder, and work
the same way: a rule is on at a rigor when its bad sample fires under that
settings file. Every core row with a TypeScript verdict needs a PowerShell
verdict. Gaming rows don't, since PowerShell has no layers. Needs pwsh.

## `check:examples` and `examples`

```sh
pnpm --filter harness examples        # regenerate docs/examples/
pnpm --filter harness check:examples  # fail if a page is stale
```

`docs/examples/go.md`, `postgres.md` and `powershell.md` show each sample's bad
code, what the tool said about it, and the good code if there is one. The
message comes from running golangci-lint, squawk or PSScriptAnalyzer, and the rigor is the lowest one it fired at.
Each page cites the applicability rows for the rule, or its reason for having
none. Needs Go, squawk and pwsh, same as the `verify:` scripts.

## `check:rule-docs`

```sh
pnpm --filter harness check:rule-docs
```

Lints every ts block in the Fails and Passes columns of the plugin's rule
pages, with the shipped config plus gaming and type information. Fails blocks
have to fire the page's rule, Passes blocks can't. A page can put declarations
its snippets need in a `<!-- check-setup ... -->` comment, which readers don't
see. Pages with no Fails and Passes table, like the two complexity rules, are
skipped.

## `check:suppressions`

```sh
npx tsx packages/harness/src/check-suppressions.ts --base origin/main
```

Fails if any file's count for any rule in `eslint-suppressions.json` went up
against the base branch. Follows renames git detects. Run it from the directory
ESLint runs in, since the paths in that file are relative to it. This repo has
no suppressions file, so here it's for other repos to copy. See
[`docs/adopting.md`](../../docs/adopting.md).
