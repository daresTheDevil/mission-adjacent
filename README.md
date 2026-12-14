<p align="center">
  <img src=".github/banner.png" alt="Mission critical, with critical crossed out and adjacent written under it. Mission critical standards for debatably critical code. A Mars lander tipped over in the dirt gives a thumbs up, and an Office of Acceptable Outcomes seal sits in the corner." width="100%">
</p>

# mission-adjacent

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](package.json)

Lint configs that push TypeScript, JavaScript, Vue, Go, PowerShell and Postgres
migrations as close to safety-critical coding standards as the tooling allows.
The rules come from NASA/JPL's Power of 10, JSF AV C++, AUTOSAR, the PostgreSQL
manual and, for Go's and PowerShell's security rules, OWASP ASVS. Each one names its source or says it has
none.

One script installs it into a repo. What's already wrong in your TypeScript, Go
and PowerShell gets frozen, so only new problems fail:

```sh
tag=$(gh release view --repo daresTheDevil/mission-adjacent --json tagName -q .tagName)
dir=$(mktemp -d)
gh release download "$tag" --repo daresTheDevil/mission-adjacent --pattern install.sh --dir "$dir"
bash "$dir/install.sh" "$tag" --rigor baseline
```

Near mission-critical, and not claiming to be it. The rules that fly Mars
landers, minus the part where it has to land.

The docs are also a site, easier to read than this repo:
https://daresthedevil.github.io/mission-adjacent/

---

> ## Not for safety-critical use
>
> **This is not certified, validated, or fit for safety-critical, life-critical
> or mission-critical use.** Don't use it where a failure can hurt someone. If you
> need real certification, you need DO-178C, ISO 26262 or IEC 62304 tooling and an
> auditor, not an ESLint preset.
>
> It conforms to no standard and certifies nothing. It's provided as-is, with no
> warranty of any kind.

---

## The idea

A lint rule gives the same answer every run. A person reviewing code doesn't. So
every check goes as high up this ladder as it fits, and review gets only what no
tool here can decide:

| Rung | Who decides | Same answer every run? |
|---|---|---|
| Type system | `tsc` | yes, and it's a proof |
| Lint | ESLint, golangci-lint for Go, PSScriptAnalyzer for PowerShell, squawk for SQL | yes |
| Property tests | fast-check and Vitest | yes, if you pin the seed |
| Static analysis | dependency-cruiser | yes |
| Review | a person | no |

Some checks catch the obvious cases of a problem and can't prove it's absent.
Those are labeled proxies, everywhere they appear.

`typescript-eslint` already covers most of the hygiene. The plugin adds rules it
doesn't have. A couple exist elsewhere in other forms, and each rule's doc says
where. The config layers them on `typescript-eslint`'s strictest preset.

For Go, golangci-lint has most of the rules. This repo picks the linters and
their limits, and adds a goto ban and a recursion ban it doesn't have. It also
turns on gosec's security rules: G201 and G202 for SQL built from strings, G701
to G710 for untrusted data reaching SQL, a shell, a path, a URL, a page, a log,
a mail server, a template, a decoder or a redirect, and G101 for credentials in
the source at strict. All of them are proxies
([ADR 0013](docs/adr/0013-security-sources-in-the-core-configs.md)).

For PowerShell, PSScriptAnalyzer has the rules. This repo picks 43 of its 75 by
name, so an upgrade can't turn new ones on, and pins it by sha256. It has nothing
for function length, complexity or recursion, so PowerShell baseline is weaker
than Go's and TypeScript's
([ADR 0014](docs/adr/0014-powershell-delivery-and-freezing.md)).

For Postgres, squawk already has the rules. What this repo adds is the choice of
which ones run, and a row tying each one to the PostgreSQL manual or saying it's
squawk's own call.

The reasoning is in [`docs/design.md`](docs/design.md). The decisions, with what
I rejected, are in [`docs/adr/`](docs/adr/).

## Stacks and rigor

Every stack ships two configs, and each repo picks one
([ADR 0010](docs/adr/0010-every-stack-copied-in-with-a-rigor.md)):

| Stack | baseline | strict |
|---|---|---|
| TypeScript | `default`: the plugin, `strict-type-checked` and a short list of core rules | `default` plus `loud` |
| Postgres | squawk's defaults, 51 rules | adds `ban-add-enum-value` and `ban-alter-row-level-security` |
| Go | golangci-lint v2.15.0, 18 linters and a goto ban, limits matching TypeScript's, gosec G201, G202 and G701 to G710 | adds `mnd`, `forcetypeassert`, `errorlint`, govet `shadow`, gosec G103 and G101 and a recursion ban |
| PowerShell | PSScriptAnalyzer 1.25.0, 33 rules: credentials, `Invoke-Expression`, broken hashes, empty catch blocks, globals, and wrong results | adds aliases, positional parameters, `Write-Host`, WMI, unapproved verbs, ShouldProcess, and unused variables and parameters |
| Python | not built | not built |

Baseline is meant to stay quiet on new code. Strict is for code other people
depend on. Either way, what's already there gets frozen, not fixed.

## Install

`scripts/install.sh` copies one tagged release into a repo: the packed plugin and
config, a generated `mission-adjacent.eslint.mjs`, `.squawk.toml`, and a stamp
with the tag and rigor. In a Go module it also writes `.golangci.yml` and a
ruleguard rules file, pins golangci-lint, and adds the rules' one dependency to
`go.mod`. In a repo with PowerShell it writes `PSScriptAnalyzerSettings.psd1`,
`powershell-suppressions.json` and a wrapper that fetches PSScriptAnalyzer and
checks its hash. Nothing comes from npm. The command at the top downloads it outside the
repo, since it refuses to run on a dirty tree.

It needs a clean git tree, `gh` logged in, pnpm 10.5 or later if there's a
`package.json`, Go 1.26 or later if there's a `go.mod`, and pwsh 7.4.6 or later
if there's PowerShell. npm, yarn and bun
repos are refused. A repo without a `package.json` gets no ESLint config. Rerun with a new tag to update. If
anything fails, it puts the repo back.

[`docs/adopting.md`](docs/adopting.md) has the rest: what each written file is,
wiring it into a plain or Nuxt ESLint config, changing rigor, Postgres, Go,
PowerShell, and freezing existing code.

The TypeScript config needs `eslint` 9 or 10, `typescript` >=5.4.0 <6.1.0, Node
22 or later.

TypeScript 7.0 has no compiler API, and typescript-eslint's parser needs one for
every rule, typed or not. typescript-eslint
[can't support TypeScript 7](https://github.com/typescript-eslint/typescript-eslint/issues/12518)
until it has one. TypeScript plans that for 7.1. Until then, install TypeScript 6
under the name `typescript`:

```json
"devDependencies": {
  "typescript": "npm:@typescript/typescript6@^6.0.2"
}
```

That package's compiler is called `tsc6`. To keep TypeScript 7's `tsc` as well,
install it under another name, like `"@typescript/native": "npm:typescript@^7.0.2"`.

## The TypeScript config

Flat config (`eslint.config.js`). Six exports. The installer's
`mission-adjacent.eslint.mjs` is the first example below, plus `loud` at strict.

The default is ESLint's recommended rules, `typescript-eslint`'s
`strict-type-checked`, a short list of core rules, `switch-exhaustiveness-check`
(which no preset turns on), `prefer-nullish-coalescing` (taken from the stylistic
preset on its own) and every core rule in the plugin. It needs type information, so
point it at your tsconfig:

```js
import missionAdjacent from 'eslint-config-mission-adjacent';

export default [
  ...missionAdjacent,
  {
    languageOptions: { parserOptions: { projectService: true } },
  },
];
```

`spine` is the six core plugin rules that work on syntax alone, with their own
parser setup. No tsconfig needed. Start here to try it on an existing repo before
wiring up typed linting:

```js
import { spine } from 'eslint-config-mission-adjacent';

export default spine;
```

`loud` is stricter rules, like `no-magic-numbers` and
`strict-boolean-expressions`, that will report thousands of things on old code.
Spread it after the default.

The default only touches JavaScript and TypeScript files. `vue` gives `.vue`
files the same rules and leaves the parser to your Vue setup. It needs
`vue-eslint-parser` 10.4.0 or later. Older ones report every binding only the
template reads.

`untyped` turns off every rule that needs types. Use it on files no tsconfig
includes, or the type-aware rules crash on them. It has no `files` of its own:

```js
import { defineConfig } from 'eslint/config';
import missionAdjacent, { untyped, vue } from 'eslint-config-mission-adjacent';

export default defineConfig(
  missionAdjacent,
  vue,
  { languageOptions: { parserOptions: { projectService: true } } },
  { files: ['tests/**', 'scripts/**', '*.mjs'], extends: [untyped] },
);
```

`gaming` is the gaming layer, below. Spread it after the rest.

Put your own rule overrides after all of it. Whatever comes last wins.
On code that already exists, read [`docs/adopting.md`](docs/adopting.md) first.
It covers freezing what's there with bulk suppressions and stopping the count
from growing.

## The rules

Ten rules in `eslint-plugin-mission-adjacent`. Each name links to its page,
with code it flags and code it lets through. CI lints those snippets, so a page
can't show something the rule doesn't do. For Go and Postgres, the same thing is
in [`docs/examples/go.md`](docs/examples/go.md) and
[`docs/examples/postgres.md`](docs/examples/postgres.md), generated from the
samples CI runs.

| Rule | Comes from | In | What it flags |
|---|---|---|---|
| [`require-assertion-density`](packages/eslint-plugin-mission-adjacent/docs/rules/require-assertion-density.md) | Power of 10 rule 5 | spine | Functions with fewer assertions than the minimum. Power of 10 asks for an average of two. This asks it of every function over a few statements. Off in test files. |
| [`bounded-loops`](packages/eslint-plugin-mission-adjacent/docs/rules/bounded-loops.md) | Power of 10 rule 2 | spine | `while (true)` and `for (;;)` with no `break`, `return` or `throw` that leaves the loop. A proxy: it catches the obvious cases, it can't prove a bound. |
| [`no-unbounded-recursion`](packages/eslint-plugin-mission-adjacent/docs/rules/no-unbounded-recursion.md) | Power of 10 rule 1, JSF AV 119, AUTOSAR A7-5-2 | spine | A function, arrow included, that calls itself with no guard before the call. A proxy for unbounded stack. |
| [`cyclomatic-complexity`](packages/eslint-plugin-mission-adjacent/docs/rules/cyclomatic-complexity.md) | JSF AV 3, NASA SWE-220, NIST SP 500-235, McCabe | spine | McCabe complexity over the limit, counted exactly like ESLint's core `complexity`. |
| [`cognitive-complexity`](packages/eslint-plugin-mission-adjacent/docs/rules/cognitive-complexity.md) | Campbell, not a safety standard | spine | Nesting-weighted complexity over Sonar's 15. |
| [`require-disable-reason`](packages/eslint-plugin-mission-adjacent/docs/rules/require-disable-reason.md) | Mine, like Go's nolintlint | spine | An `eslint-disable` or inline rule config that names no rule or gives no reason after ` -- `, so nobody can switch a rule off without saying why. |
| [`must-use-result`](packages/eslint-plugin-mission-adjacent/docs/rules/must-use-result.md) | JSF AV 115, AUTOSAR A0-1-2, Power of 10 rule 7 | default | A dropped `Result`. `void` says you meant it. |
| [`require-using`](packages/eslint-plugin-mission-adjacent/docs/rules/require-using.md) | AUTOSAR A18-5-2, JPL D-60411 rule 9, stretched | default | A disposable local that nothing releases or hands on. `using` releases it. |
| [`no-weak-random`](packages/eslint-plugin-mission-adjacent/docs/rules/no-weak-random.md) | GLI-19 §5.3.1, NV TS1 §1.400(2)(b), 25 CFR 547.14(c)(1) | gaming | Reading `Math.random`. A proxy: it can't tell outcome code from UI code. |
| [`no-modulo-bias`](packages/eslint-plugin-mission-adjacent/docs/rules/no-modulo-bias.md) | 25 CFR 547.14(f)(2), (f)(4), GLI-19 §5.2.3(a) | gaming | `%` and multiply-and-floor on bits from `getRandomValues` or `randomBytes`. A proxy: bits passed through a function get past it. |

`must-use-result` and `require-using` need type information.

### Why two complexity rules

`cyclomatic-complexity` defaults to 20, JSF AV 3's number. The other values on
the menu each have a source: 10 (McCabe, and NIST SP 500-235), 15 (NASA NPR
7150.2D, SWE-220), 20 (JSF). Set your own below 10 and the message stops citing
anyone.

Plain cyclomatic complexity counts every `||`, `??` and `?:` as a branch. A flat
run of field defaults scores high and reads fine. On the shared test fixtures the
flat run scores 21 and a deeply nested function scores 18... the readable one
looks worse. Cognitive complexity turns that around: runs of the same operator
count once and nesting compounds, so the flat run drops to 10 and the nested one
climbs to 50.

Cognitive complexity isn't from any safety standard. The number is Sonar's, and
the message says so. [ADR 0008](docs/adr/0008-rules-that-cite-a-standard-and-rules-that-dont.md)
covers the split between rules that cite a standard and rules that don't.

## Postgres

[squawk](https://squawkhq.com/) 2.70.0, pinned exactly, run on migration files.
The configs are in [`configs/postgres/`](configs/postgres/). Baseline is squawk's
defaults. Strict adds two bans squawk leaves off: a new enum value reaches clients
that don't know it, and an RLS change decides who sees which rows.

Of the 53 rules strict runs, 28 rest on something the PostgreSQL 18 manual says,
in 22 rows (PG-1 to PG-22). The other 25 are squawk's own call, mostly about
deploys: code that's still running breaks when a migration drops or renames what
it uses. Those are listed under "Not from any standard" with a reason each.
[`docs/research/postgres.md`](docs/research/postgres.md) has the reading behind
both lists.

Pass the Postgres version on the command line, since some rules depend on it.
Run one command per migrations folder when they deploy to different versions:

```sh
pnpm exec squawk --pg-version=17 migrations/*.sql
```

[`docs/adopting.md`](docs/adopting.md#postgres) covers transactions and what
squawk can't see.

`sqlc vet` in strict is planned and not built.

## Layers

Some rules only matter in one industry. Those go in opt-in layers on top of the
rigor, never in the core configs
([ADR 0011](docs/adr/0011-industry-rules-go-in-opt-in-layers.md)).

Gaming is the first. [`docs/applicability.md`](docs/applicability.md) has 16
gaming rows under "Gaming layer": RNG, money arithmetic, what ships, data
integrity and audit logs. Four of them point at rules every repo already runs.
RNG-1 is enforced by `no-weak-random` and RNG-2 by `no-modulo-bias`, and in Go by
gosec G404 and three ruleguard rules. Most of the rest are review rows, with the
wording a reviewer checks.

Turn it on at install time:

```sh
bash "$dir/install.sh" "$tag" --rigor baseline --layer gaming
```

That adds the config's `gaming` export to `mission-adjacent.eslint.mjs` and
records the layer in the stamp, so a rerun keeps it. `--layer none` takes it off.
In a Go module it also adds G404 to `.golangci.yml` and writes
`mission-adjacent/rules-gaming.go`. Postgres has no gaming rules. Without the
installer, spread `gaming` after the rest:

```js
import missionAdjacent, { gaming } from 'eslint-config-mission-adjacent';

export default [
  ...missionAdjacent,
  ...gaming,
  { languageOptions: { parserOptions: { projectService: true } } },
];
```

[`docs/research/gaming-standards.md`](docs/research/gaming-standards.md) says what
each source requires and what it doesn't.

## Where the rules come from

Every rule here traces to a safety-critical coding standard, the PostgreSQL
manual or OWASP ASVS, or says it doesn't. I only draw on sources that are free
to read, and I claim conformance to none of them.
[`docs/applicability.md`](docs/applicability.md) goes rule by rule: page number,
whether it applies to each stack, and what here enforces it. CI fails if that
table names a rule that's off, or if a rule strict runs has neither a row nor a
reason it has none. For Postgres and Go it runs squawk or golangci-lint on each
rule's sample to check.

- [Power of 10](https://spinroot.com/gerard/pdf/P10.pdf) (Holzmann, IEEE
  Computer 39(6), June 2006). Ten rules for safety-critical code from NASA/JPL's
  Laboratory for Reliable Software. Six pages. The most readable thing here.
- [JSF AV C++](https://stroustrup.com/JSF-AV-rules.pdf) (Lockheed Martin,
  Doc. 2RDU00001 Rev C, 2005). The C++ standard for the F-35's avionics.
  Stroustrup hosts the free copy.
- [AUTOSAR C++14](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf).
  C++ rules for cars. The file sits under AUTOSAR's R22-11 folder, but the text
  is Release 19-03 and marks itself obsolete. Rule IDs here come from that text.
- [NUREG/CR-6463](https://www.nrc.gov/reading-rm/doc-collections/nuregs/contract/cr6463/index.html)
  (US Nuclear Regulatory Commission). Review guidelines for the languages used in
  nuclear plant safety systems.
- [JPL D-60411](https://web.archive.org/web/2023/https://lars-lab.jpl.nasa.gov/JPL_Coding_Standard_C.pdf),
  JPL's C coding standard.
- [NASA NPR 7150.2D](https://swehb.nasa.gov/display/SWEHBVD), NASA's software
  engineering requirements. The source for the complexity limit of 15 and for
  MC/DC (modified condition/decision coverage) on safety-critical code.
- [NIST SP 500-235](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication500-235.pdf)
  (Watson and McCabe, 1996), structured testing, and McCabe's
  [A Complexity Measure](https://doi.org/10.1109/TSE.1976.233837) (IEEE TSE, 1976).
  Where cyclomatic complexity and its limit of 10 come from.
- [Cognitive Complexity](https://www.sonarsource.com/docs/CognitiveComplexity.pdf)
  (G. Ann Campbell, SonarSource). Not a safety standard. The method behind
  `cognitive-complexity`.
- [PostgreSQL 18 manual](https://www.postgresql.org/docs/18/). The locks each
  command takes and what it rewrites. The source for the Postgres rows.
- [OWASP ASVS 5.0.0](https://github.com/OWASP/ASVS/tree/v5.0.0_release/5.0/en),
  the Application Security Verification Standard. Requirements by ID and level.
  The source for the gosec security rows. CC BY-SA 4.0, so the summaries here
  are paraphrased.
- [CWE Top 25 (2025)](https://cwe.mitre.org/top25/archive/2025/2025_cwe_top25.html)
  (MITRE). Each security row gives its CWE and, where it has one, its rank.

The gaming layer cites GLI-19 v4.0, GLI-11 v3.0, 25 CFR 547, Nevada Technical
Standards 1 and 6, and Ontario's Registrar's Standards for Internet Gaming. Those
are product and operations standards, not coding standards, and they only apply
to repos that opt in.

The standards overlap because they copied each other. AUTOSAR calls itself an
"add-on on MISRA", and JPL D-60411 names MISRA-C and Power of 10 as its two main
influences.

MISRA is sold, not free, so it's never quoted or linked here. Where a MISRA rule comes up, it's by number only.

The wording in this repo is mine. No standard's text is reproduced.

### Further reading

These didn't feed the rules. They're good free companions:

- [SEI CERT C](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/)
  (Carnegie Mellon SEI). Rule by rule, security first. Covers ground the safety
  standards skip.
- [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines)
  (Stroustrup and Sutter). A living document the others cross-reference.

## Why review is still a rung

No tool proves properties of TypeScript code the way Polyspace or Astrée prove
whole classes of bugs can't happen in C, and there probably can't be one. The
deep properties, like "this loop ends" or "this cache stays bounded", are left
for review. The rungs above it exist to keep that pile small.
[`docs/design.md`](docs/design.md) has the long version.

## Buying software

Most of what a small shop runs, it bought. [`docs/vendor-questions.md`](docs/vendor-questions.md)
is what to ask a vendor about how their code gets built, checked and patched,
with each question tied to a public source.
It's also [on the site](https://daresthedevil.github.io/mission-adjacent/vendor-questions),
which reads easier and prints clean.

## Packages

| Package | Shipped | What |
|---|---|---|
| [`eslint-plugin-mission-adjacent`](packages/eslint-plugin-mission-adjacent) | packed into each release | the rules |
| [`eslint-config-mission-adjacent`](packages/eslint-config-mission-adjacent) | packed into each release | the config |
| [`packages/harness`](packages/harness) | never | this repo's own checks, below |

Not on npm. The installer copies the tarballs in instead.

The rest of the repo:

- `configs/postgres/`: the two squawk configs.
- `configs/go/`: the two golangci-lint configs, `golangci-lint.mod` pinning
  golangci-lint for `go run -modfile`, the ruleguard rules, `rules.go` and
  `rules-gaming.go`, and `lint/`, golangci-lint's `main` plus my own analyzers.
  `scripts/compose-golangci.sh` adds a layer to a config.
- `configs/powershell/`: the two PSScriptAnalyzer settings files.
  `scripts/psscriptanalyzer.ps1` is the wrapper that goes into PowerShell repos.
- `samples/<stack>/<rule>/`: a `bad` file each rule has to catch, and sometimes a
  `good` one it has to leave alone. `typescript/`, `postgres/`, `go/` and
  `powershell/` so far,
  plus `typescript-gaming/` and `go-gaming/` for the layer. Go samples are named
  `<linter>`, `<linter>-<rule>` or `ruleguard-<rule>`.
- `scripts/install.sh` and `scripts/install-edit.mjs`: the installer.
  `scripts/check-go-freeze.sh` goes into Go repos and fails CI when the freeze
  commit moves.
  `scripts/build-release.sh <tag> <dir>` builds the folder a release uploads.
  It refuses unless HEAD is the tag and nothing has changed.
- `docs/research/`: what I read for each stack and layer, with dates and page
  numbers.

The harness checks. CI runs all but the last. Details in
[`packages/harness/README.md`](packages/harness/README.md):

| Command | Checks |
|---|---|
| `verify:exhibits` | each TypeScript sample fires its rule, or stays quiet if it's good |
| `verify:postgres` | each Postgres sample fires under the rigor it claims |
| `verify:go` | each Go sample fires under the rigor it claims, and every linter strict turns on has one. Needs Go 1.26 or later |
| `verify:powershell` | each PowerShell sample fires under the rigor it claims, every rule strict runs has one, and the wrapper passes strict. Needs pwsh 7.4.6 or later |
| `check:applicability` | the table matches the JSON, every rule it names is on, every rule strict runs is covered |
| `check:examples` | `docs/examples/` matches what golangci-lint, PSScriptAnalyzer and squawk say about the samples now |
| `check:rule-docs` | each rule page's Fails snippets fire the rule and its Passes snippets don't |
| `test:install` | the installer, end to end, in scratch repos. Needs the network, so `pnpm test` skips it |
| `check:suppressions` | no file's suppression count went up. For target repos to copy |

## Not built yet

- Python configs.
- `sqlc vet` in strict Postgres.
- `no-unbounded-collection-growth`: flag `Map.set`, `push` and
  `addEventListener` with nothing that evicts or removes. A proxy. After that, a
  property-test helper for the loop bounds `bounded-loops` can't see.

## License

MIT. See [LICENSE](LICENSE). The warranty disclaimer in the license and the
notice above both apply.
