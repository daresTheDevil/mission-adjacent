# Go with golangci-lint

Question: what does a Go stack look like here, at baseline and strict, delivered by the installer, with old code frozen and new code held to the bar?

Checked on 2026-11-10.

What shipped differs in three places. The install moved out of `vendor/` in v0.3.0. The lint command runs `./mission-adjacent/_lint`, not the module path. And no CI cache key is needed, since each release builds the rules' sha256 into the wrapper. [ADR 0012](../adr/0012-go-lint-delivery-and-freezing.md) has what shipped.

golangci-lint v2.15.0 covers most of the applicability rows that apply to Go, a lot of them as proxies. Go makes five of them moot outright. Three need an analyzer golangci-lint doesn't have. Freezing works, but not the way ESLint's does: golangci-lint filters by git diff lines, not counts, and that changes what slips through. Delivery has one blocker in the current installer: it writes to `vendor/`, and in a Go module that breaks the build.

Every claim below links to its source or says "seen", meaning I ran it. Anything I didn't check says "Unverified".

## Sources

| Source | Version, date | URL | Notes |
|---|---|---|---|
| golangci-lint | v2.15.0, 2026-10-16, commit `25c5369` | [release](https://github.com/golangci/golangci-lint/releases/tag/v2.15.0), [source at tag](https://github.com/golangci/golangci-lint/tree/v2.15.0) | GPL-3.0. Docs read from `docs/content/` at the tag, which is what golangci-lint.run serves. Its `install.sh` was byte-identical to the site's on the day. |
| golangci-lint binary | `golangci-lint-2.15.0-darwin-arm64.tar.gz` | same release | sha256 `d1e40948…47d5` matched `checksums.txt`. `gh attestation verify` passed. `version`: built with go1.27.0. |
| gosec | v2.29.0, 2026-08-25 | [source](https://github.com/securego/gosec/tree/v2.29.0) | The version golangci-lint v2.15.0 pins in its `go.mod`. Apache-2.0. |
| Go | 1.27.4, released 2026-11-10 | [go.dev/dl](https://go.dev/dl/), [spec](https://go.dev/ref/spec) | Spec read from `doc/go_spec.html` in the release, "Language version go1.27". |
| Linter modules | errcheck v1.30.0, gocyclo v0.6.0, gochecknoglobals v0.2.2, revive v1.17.1, revgrep v0.8.0, go-ruleguard/dsl v0.3.23, plugin-module-register v0.1.2 | pinned in golangci-lint's `go.mod` | Read from the module cache. |

How I ran things: Go 1.27.4 and the release binary in a scratch directory with their own `GOPATH`, `GOCACHE` and lint cache. One sample module with a function per rule, committed to a scratch git repo for the freeze tests. Nothing touched this repo.

## 1. Version and config format

- Current stable: v2.15.0, published 2026-10-16. v2.14.0 was 2026-09-24. v2.0.0 was 2025-03-24. ([releases](https://github.com/golangci/golangci-lint/releases))
- The binary is built with go1.27.0. Go 1.27.4 came out today. Patch versions don't matter: the check compares language versions only ([`pkg/goutil/version.go`](https://github.com/golangci/golangci-lint/blob/v2.15.0/pkg/goutil/version.go)).
- Config is `version: "2"`, then `linters`, `formatters`, `issues`, `output`, `run`, `severity` ([`.golangci.reference.yml`](https://github.com/golangci/golangci-lint/blob/v2.15.0/.golangci.reference.yml)). `linters.default` is `standard`, `all`, `none` or `fast`. `standard` is errcheck, govet, ineffassign, staticcheck and unused (`help linters --json`, seen). Settings live under `linters.settings.<name>`, exclusions under `linters.exclusions`. Formatters (gofmt, goimports, gci, gofumpt, golines, swaggo) have their own `formatters` block.
- There's no include or extends key anywhere in the reference config. One file per run. The installer has to compose base, rigor and layers into a single `.golangci.yml`.
- The CI install page says pin a version, and warns that `default: all` fails builds when a bump adds a linter ([ci.md](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/install/ci.md)). So: `default: none` and an explicit list.

Supported Go versions. The FAQ says two things ([faq.md](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/faq.md)): "The same as the Go team (the 2 latest minor versions)" and "golangci-lint supports Go versions lower or equal to the Go version used to compile it." Those disagree. The code only enforces the second: it refuses a module whose `go` line is newer than the Go it was built with, "the Go language version (%s) used to build golangci-lint is lower than the targeted Go version". Building it from source needs Go 1.26.0 ([go.mod](https://github.com/golangci/golangci-lint/blob/v2.15.0/go.mod)). Go itself supports a release "until there are two newer major releases" ([release policy](https://go.dev/doc/devel/release)), so today that's 1.26 and 1.27.

Defaults that hide problems, all from the reference config:

- `issues.max-issues-per-linter` is 50 and `issues.max-same-issues` is 3. Set both to 0.
- `issues.uniq-by-line` is true. On my sample it hid forcetypeassert and revive behind errcheck on the same line (seen). Set it to false.
- revive's `confidence` defaults to 0.8. `modifies-parameter` reports at 0.5 ([source](https://github.com/mgechev/revive/blob/v1.17.1/rule/modifies_param.go)), so it never fires until confidence is lowered (seen).
- gocritic's ruleguard logs and skips a broken rules file unless `failOn` is set. Set `failOn: all`.

## 2. Applicability, the Go column

Same verdicts as the other columns: `exact` when the check proves the property, `proxy` when it catches the obvious cases, `none` when nothing does. "Seen" means my sample triggered it, or didn't.

What fired on the sample: errcheck on `os.Remove("x")`, forcetypeassert on `x.(int)`, govet shadow on a shadowed `err`, gosec G115 on `int32(x int64)`, G103 on `unsafe.Pointer`, G404 on `math/rand.Intn` and `math/rand/v2.N`, exhaustive on a missing enum case, revive argument-limit on 8 parameters, revive unconditional-recursion and staticcheck SA5007 on `func F(n int) int { return F(n) }`, gochecknoglobals on `var counter int`, mnd on 2, 3, 7, 10 and 52. What passed every linter: `Fact(n-1)` recursion, mutual recursion, `goto`, `a++` past `math.MaxInt32`, `rand.NewChaCha8(seed).Uint64()`, `rand.NewSource(1).Int63()`, and `binary.BigEndian.Uint64(b) % 52`.

### Where Go makes a rule moot

- Implicit conversions. "Explicit conversions are required when different numeric types are mixed in an expression or assignment" ([spec, Numeric types](https://go.dev/ref/spec#Numeric_types)). Untyped constants still convert, and the compiler rejects one that overflows.
- Uninitialized reads. Every variable gets "the zero value for its type" ([spec, The zero value](https://go.dev/ref/spec#The_zero_value)). The hazard left is a nil map or pointer, and that panics. It doesn't read garbage.
- Pointer arithmetic. Only through `unsafe`, which "must be vetted manually for type safety and may not be portable" ([spec, Package unsafe](https://go.dev/ref/spec#Package_unsafe)).
- Compiler warnings. There aren't any. Unused imports, variables and labels are errors ("It is illegal to define a label that is never used", [spec](https://go.dev/ref/spec#Label_scopes)).
- Heap rules. Garbage collected, same as TypeScript.

### Where Go is worse than it looks

- Integer overflow wraps. "Overflow does not cause a run-time panic", signed or unsigned ([spec, Integer overflow](https://go.dev/ref/spec#Integer_overflow)). gosec G115 only sees conversions.
- `int`, `uint` and `uintptr` are 32 or 64 bits by platform ([spec](https://go.dev/ref/spec#Numeric_types)). A ten-digit meter in `int` fits on 64-bit and not on 32-bit.
- Recursion doesn't throw. A goroutine stack grows to 1 GB on 64-bit, then "the program crashes" ([runtime/debug.SetMaxStack](https://pkg.go.dev/runtime/debug#SetMaxStack)). TypeScript at least gets a catchable RangeError.
- `goto` exists. It can't jump into a block or over a declaration ([spec, Goto statements](https://go.dev/ref/spec#Goto_statements)), and that's all that limits it.

### Proposed rows

Rigor in brackets. "new" means the rule doesn't exist yet.

| Rule | Go applies | Enforced by | Check |
|---|---|---|---|
| P10-1 | Partly. No setjmp. goto exists. Recursion applies, and a stack overflow crashes the process. | ruleguard `goto` rule (baseline, new)<br>revive `unconditional-recursion` (baseline)<br>staticcheck SA5007 (baseline) | proxy. Only infinite recursion is caught. `Fact(n-1)` passed everything, seen. Matching TS's `no-unbounded-recursion` needs an analyzer, section 6. |
| P10-2 | Yes. `for {}` is the unbounded form. | nothing | none. Analyzer, later. |
| P10-3 | No. GC, same as TS. | nothing | none |
| P10-4 | Yes. | funlen `lines: 60`, `statements: -1` (baseline, off for `_test.go`) | proxy. Mirrors the TS row. |
| P10-5 | Yes. A guard clause returning an error is the Go spelling. | nothing | none. Analyzer, later. |
| P10-6 | Yes. Package-level vars are the gap. No hoisting. | gochecknoglobals (baseline) | proxy. It allows `Err*` error vars, `_`, `version`, `regexp.MustCompile` results and `//go:embed` ([README](https://github.com/leighmcculloch/gochecknoglobals/blob/v0.2.2/README.md)). |
| P10-7 | Partly. `_ = f()` is Go's cast to void, and errcheck allows it with `check-blank: false`. Any non-error result can be dropped silently by an expression statement. | errcheck (baseline)<br>govet `unusedresult` (baseline, govet default) | proxy. `unusedresult` knows a fixed list of functions. |
| P10-8 | Partly. No preprocessor. `//go:build` is the conditional compilation, and nothing checks it's justified. govet `buildtag` checks syntax only. | nothing | none. Review: "Every `//go:build` constraint says why in a comment." |
| P10-9 | Partly. No pointer arithmetic without unsafe. `**T` and function values are normal Go. | gosec G103 (strict) | proxy. Covers the unsafe part only. |
| P10-10 | Yes. No warnings to turn on. govet plus staticcheck at zero issues is the Go version. | govet, staticcheck (baseline) | exact. Mirrors the TS row. |
| JSF AV 1 | Yes. | funlen (baseline) | proxy |
| JSF AV 3 | Yes. gocyclo counts `if`, `for`, `range`, each non-default `case` and `select` clause, `&&` and `\|\|`, and reports when the score is above the setting ([complexity.go](https://github.com/fzipp/gocyclo/blob/v0.6.0/complexity.go), [golangci wrapper](https://github.com/golangci/golangci-lint/blob/v2.15.0/pkg/golinters/gocyclo/gocyclo.go)). | gocyclo `min-complexity: 20` (baseline) | exact |
| JSF AV 15 | Yes. The runtime checks bounds and nil, it doesn't check overflow or narrowing. | gosec G115, G602 (baseline) | proxy |
| JSF AV 110 | Yes. | revive `argument-limit: 7` (baseline) | exact |
| JSF AV 113 | Partly. Not shipped, ADR 0006. | nothing | none |
| JSF AV 115 | Yes. An `error` result is the returned error information. | errcheck (baseline)<br>nilerr (baseline) | proxy. Unverified: an `err` overwritten before it's checked, which I'd expect ineffassign to catch when the store is dead. Not tested. |
| JSF AV 119 | Yes. See recursion above. | revive `unconditional-recursion`, staticcheck SA5007 (baseline) | proxy |
| JSF AV 142 | No. Zero values. | nothing | none |
| JSF AV 151 | Yes. | mnd (strict) | exact. 0 and 1 are always ignored ([reference](https://github.com/golangci/golangci-lint/blob/v2.15.0/.golangci.reference.yml)). `-1` passed on my sample, seen. |
| JSF AV 170 | Partly. `***T` compiles. | nothing | none |
| JSF AV 180 | No for implicit conversions, the compiler refuses them. Explicit narrowing still truncates silently. | compiler<br>gosec G115 (baseline) for explicit narrowing | exact |
| JSF AV 188 | Partly. Labels serve break, continue and goto. With goto banned, they only serve breaking out of nested loops, which AV 189 allows. | nothing | none |
| JSF AV 189 | Yes. | ruleguard `goto $_` (baseline, new) | exact. Every goto statement, seen. |
| JSF AV 194 | Yes, for const groups. Go has no enum type. | exhaustive with `default-signifies-exhaustive: true` (baseline) | proxy. Only enums exhaustive can detect: a named type with constants in its package. AV 194 allows a default, hence the setting. |
| JSF AV 206 | No. GC. | nothing | none |
| JSF AV 209 | Partly. `int`, `uint`, `uintptr` are platform-sized. Fixed-size types exist. | nothing | none. forbidigo could ban `int`. It would fire on every loop counter. |
| AUTOSAR A0-1-2 | Yes. `_ =` is the discard. | errcheck, govet `unusedresult` (baseline) | proxy |
| AUTOSAR A4-7-1 | Yes. Overflow wraps by spec. | gosec G115 (baseline) | proxy. Conversions only. `a++` past MaxInt32 passed every linter, seen. |
| AUTOSAR A7-5-2 | Yes. | same as JSF AV 119 | proxy |
| AUTOSAR A8-5-0 | No. Zero values. | nothing | none |
| AUTOSAR A18-5-2 | Partly. GC'd memory. Bodies, rows and files still need a `Close`, usually deferred. | bodyclose, sqlclosecheck, rowserrcheck (baseline) | proxy. Unverified: I didn't run these three on a sample. |
| AUTOSAR A18-5-7 | No. | nothing | none |
| NUREG/CR-6463 2.4.3.2 | Yes. | revive `modifies-parameter` (baseline, needs `confidence: 0.5`)<br>govet `shadow` (strict) | proxy. Mirrors TS's `no-param-reassign`. |
| NUREG/CR-6463 4.2.2.1 | Partly. Errors are values. Math returns NaN or Inf, no errno. | errcheck (baseline) | proxy |
| JPL D-60411 Rule 9 | Yes. Goroutines share memory. | nothing | none. govet `copylocks` flags a lock passed by value, seen, and that's a different rule. staticcheck didn't flag `defer mu.Lock()` after `mu.Lock()` on my sample. Review: "Every Lock has its deferred Unlock on the next line, in the same function." |
| NPR 7150.2D SWE-219 | Yes. | nothing | none. `go test -covermode` is statement coverage: "does this statement run?" ([cmd/go](https://pkg.go.dev/cmd/go#hdr-Testing_flags)). |
| NPR 7150.2D SWE-220 | Yes. | gocyclo (baseline, ships at 20; needs 15 to match) | exact |

Gaming layer rows:

| Rule | Go applies | Enforced by | Check |
|---|---|---|---|
| RNG-1 | Yes. | gosec G404 (gaming)<br>ruleguard rule for the sources G404 misses (gaming, new) | proxy. G404 is a call list ([rand.go](https://github.com/securego/gosec/blob/v2.29.0/rules/rand.go)). It flags `rand.New` but not `rand.NewChaCha8(seed).Uint64()` or `rand.NewSource(1).Int63()`, seen. Misses third-party PRNGs. |
| RNG-2 | Yes. | ruleguard modulo-bias rule (gaming, new) | proxy. Flags `%` on `binary.*.Uint{16,32,64}(b)`, also inside an integer conversion, 32-bit multiply-shift and `bits.Mul64`, seen. A plain `*` was dropped on 2026-12-07: it fired on protocol decoding, and a wrapping multiply never maps into a range anyway. Bits passed through a variable get past it, same as TS. The fix is `crypto/rand.Int`, "a uniform random value in [0, max)" ([crypto/rand](https://pkg.go.dev/crypto/rand#Int)). |
| RNG-3 | Yes. | nothing | none. Same review wording as TS. |
| RNG-4, RNG-5, MONEY-4, LOG-1, LOG-3, DATA-2 | Yes. | nothing | none. The TS review wording carries over unchanged. |
| MONEY-1 | Yes. | nothing | none. gaming-standards.md says proxy with forbidigo on `float32`/`float64`. forbidigo does flag `float64` in signatures and conversions, seen. But "money packages" is per repo, and repo-wide it fires on every float. I'd ship none and document the snippet. |
| MONEY-2 | Yes. `int64` holds ten digits. `int` doesn't on 32-bit. | gosec G115 (baseline) | proxy. Same shape as the Postgres row: the core rule already runs, the layer adds nothing. Rollover is review. |
| DATA-1 | Yes. | errcheck, nilerr (baseline) | proxy |
| SHIP-1, SHIP-2 | Yes. | nothing | none. gaming-standards.md wording. depguard could stop a client module importing outcome packages. Not built. |

`notFromAStandard` entries for Go: gocognit at 15 (Sonar's number, same as TS), nolintlint, forcetypeassert (mine, same idea as `no-unsafe-type-assertion` in loud), errorlint (mine), and every gosec rule I turn on that has no row.

Two things that don't fit the rows. math/rand/v2's `ChaCha8` type is documented as "a ChaCha8-based cryptographically strong random number generator", while the package says it "should not be used for security-sensitive work" ([source](https://pkg.go.dev/math/rand/v2#ChaCha8)). Seeded by the caller, it's as predictable as the seed. I'd ban it in the gaming layer and cite RNG-3. And errcheck excludes `crypto/rand.Read` by default, because since Go 1.24 it "never returns an error" and crashes instead ([excludes.go](https://github.com/kisielk/errcheck/blob/v1.30.0/errcheck/excludes.go), [crypto/rand](https://pkg.go.dev/crypto/rand#Read)). That's correct, not a gap.

## 3. Baseline and strict

ADR 0010 says rules that catch wrong results go in baseline and the rest in strict. That sentence sits under review rules. The TypeScript precedent is wider: its baseline is `default`, which already runs function length, cyclomatic and cognitive complexity, `max-params` and switch exhaustiveness. Applied literally, Go baseline would be weaker than TypeScript baseline. I followed the TS precedent: Go equivalents of `default` plus everything that catches wrong results go in baseline, Go equivalents of `loud` plus my own rules go in strict. Read 0010 literally and funlen, gocyclo, gocognit, revive argument-limit, gochecknoglobals and modifies-parameter move to strict.

Baseline:

```yaml
# mission-adjacent <tag> baseline
version: "2"
linters:
  default: none
  enable:
    - errcheck        # P10-7, JSF AV 115, A0-1-2
    - govet           # P10-10; default analyzers incl. copylocks, unusedresult
    - ineffassign     # P10-10
    - staticcheck     # P10-10, SA5007
    - unused          # P10-10
    - funlen          # P10-4, JSF AV 1
    - gocyclo         # JSF AV 3, SWE-220
    - gocognit        # Sonar's 15, not a standard
    - revive          # JSF AV 110, P10-1, NUREG 2.4.3.2
    - exhaustive      # JSF AV 194
    - gochecknoglobals # P10-6
    - gosec           # A4-7-1, JSF AV 15
    - nilerr          # JSF AV 115
    - bodyclose       # A18-5-2
    - sqlclosecheck   # A18-5-2
    - rowserrcheck    # A18-5-2
    - nolintlint      # keeps exceptions specific and pruned
    - gocritic        # ruleguard only, for goto
  settings:
    funlen: { lines: 60, statements: -1 }
    gocyclo: { min-complexity: 20 }
    gocognit: { min-complexity: 15 }
    exhaustive: { default-signifies-exhaustive: true }
    gosec:
      includes: [G109, G115, G602]
    revive:
      confidence: 0.5
      rules:
        - name: argument-limit
          arguments: [7]
        - name: unconditional-recursion
        - name: modifies-parameter
    nolintlint: { require-explanation: true, require-specific: true }
    gocritic:
      disable-all: true
      enabled-checks: [ruleguard]
      settings:
        ruleguard:
          rules: ${base-path}/<rules dir>/core.go
          failOn: all
  exclusions:
    rules:
      - path: _test\.go
        linters: [funlen]
issues:
  max-issues-per-linter: 0
  max-same-issues: 0
  uniq-by-line: false
```

G104 stays off. It duplicates errcheck on the same line, seen. gosec gets an explicit `includes` list because the default is every rule, about 60 of them, and each would need a row or a reason.

Strict adds:

- mnd (JSF AV 151).
- forcetypeassert (mine).
- errorlint (mine). It catches `err == ErrX` that misses wrapped errors, which is a wrong result. I left it at strict because its autofix changes behavior, section 7. It could argue its way into baseline.
- govet `enable: [shadow]` (NUREG 2.4.3.2).
- gosec `G103` added to `includes` (P10-9).

Gaming layer adds G404 to `includes` and the gaming ruleguard file. Both catch wrong results, so they're on at both rigors.

No formatters. The TS configs don't enforce style either.

## 4. Freezing existing problems

golangci-lint has no suppressions file. What it has ([reference](https://github.com/golangci/golangci-lint/blob/v2.15.0/.golangci.reference.yml), [FAQ](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/faq.md)):

- `issues.new-from-rev`, `new-from-merge-base`, `new-from-patch`, `new`, `whole-files`. All of them run `git diff <rev> --relative` through revgrep and keep only issues on added or changed lines ([diff.go](https://github.com/golangci/golangci-lint/blob/v2.15.0/pkg/result/processors/diff.go), [revgrep patch.go](https://github.com/golangci/revgrep/blob/v0.8.0/patch.go)). Untracked files count as wholly new. Paths are relative to where it runs, so it has to run from the repo root.
- `//nolint:<linter> // reason` per line, with nolintlint to keep them specific, explained and not stale.
- `linters.exclusions.rules` by path, linter, text or source regex.

The closest equivalent of "freeze what's there, fail on new" is `issues.new-from-rev: <adoption commit>` written into the config, so every line changed since adoption gets linted and nothing else does. I tested it against a scratch repo:

| Change after adoption | Reported? |
|---|---|
| New function with an unchecked error | Yes |
| Edit a line that had a frozen issue | Yes, all issues on that line |
| Insert lines above frozen issues | No. They shift and stay frozen. |
| Move a function within a file | Yes, everything in the moved lines |
| Rename a file, content unchanged, staged or committed | No. git's rename detection carries it. |
| Grow a frozen 81-line function to 91 lines | No |
| Raise a frozen `if` chain's nestif score from 6 to 10 | No |
| New issue committed straight to main, `new-from-merge-base=main` | No. Merge-base of main and HEAD is HEAD, so the diff is empty. Exit 0. |
| Same, with the pinned adoption commit | Yes |
| Shallow clone (`--depth 1`) with the pinned commit | Every frozen issue. `git diff` fails with "bad object", golangci-lint logs a warning and skips the filter ([runner.go L244](https://github.com/golangci/golangci-lint/blob/v2.15.0/pkg/lint/runner.go#L244)). 59 issues, exit 1. |
| Shallow clone, `new-from-merge-base=main` | 0 issues, exit 0 |
| No `.git` at all | Every issue, with "no version control repository found" |

So the pinned commit fails closed: a missing commit means everything is reported and the build goes red. `new-from-merge-base` fails open, on main and in shallow clones. `new-from-rev=HEAD~1` only diffs the last commit, so a three-commit PR has two commits nobody checks (from the source, not run).

What's different from ESLint's counts:

- Stricter in places. ESLint counts per file per rule, so fixing one problem and adding another in the same file passes. Here the new one is on a changed line and gets reported. Touching an old line means fixing it or adding a `//nolint`.
- Looser in one place that matters. funlen, gocyclo, gocognit and nestif report on one line, the `func` or the `if`. A frozen long function can keep growing forever without touching that line. ESLint has the same gap, since the count stays at 1. Neither notices.
- Moving code unfreezes it. A refactor that moves functions between files brings their old issues back.
- Nothing shows how much is frozen. There's no file like `eslint-suppressions.json` whose numbers go down. A full run without the pin gives the count, and nothing stores it.
- History rewriting. A feature branch rebased onto main is fine, the pin is on main. A squash or rewrite of main that drops the pin fails closed. CI needs `fetch-depth: 0`, or at least enough history to include the pin.
- Moving the pin forward is safe only right after a clean run. Moving it anywhere else re-freezes whatever changed in between. The pin needs a check like `check-suppressions.ts`: fail when it changes outside an installer run.

Rejected:

- `//nolint` on every existing issue. The closest thing to per-site suppression, and nolintlint `--fix` removes ones that no longer suppress anything (seen), which is the prune step. But it edits hundreds of lines of someone's code, and I found no golangci-lint command that writes them. Unverified that none exists outside the docs I read.
- Exclusion rules per file and linter. Freezes a whole linter for a whole file. Looser than ESLint's counts.

## 5. Delivery and pinning

The installer writes `vendor/mission-adjacent/`. In a Go module that's a blocker.

**With a `vendor/` directory present, the go command assumes vendoring. As soon as the module has one dependency, every build fails with "inconsistent vendoring", and golangci-lint fails the same way (seen). `go mod vendor` deletes `vendor/mission-adjacent/` (seen).** A Go repo needs the stamp somewhere else. A module with no dependencies builds fine, which is how this would slip through a toy test.

The options, against ADR 0010's "pinned tools only, CI can't be assumed to reach this repo":

| Option | Pinning | CI needs | Notes |
|---|---|---|---|
| Release binary plus sha256 | sha256 in the repo | github.com | Recommended by golangci-lint ([local.md](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/install/local.md)). 14.9 MB tarball, 40.6 MB binary on darwin-arm64. GitHub attestations exist and verify. One hash per platform to carry. |
| Official `install.sh` | Version only | github.com and golangci-lint.run | It checks the tarball against `checksums.txt` from the same release ([install.sh](https://github.com/golangci/golangci-lint/blob/v2.15.0/install.sh)). That catches a corrupt download, not a replaced release. |
| Docker `golangci/golangci-lint:v2.15.0` | Digest `sha256:fbfcfd12…c481` | A registry, and containers in CI | linux amd64 and arm64 ([Docker Hub](https://hub.docker.com/r/golangci/golangci-lint/tags)). |
| `go tool` with a dedicated modfile | `go.sum` hashes, checked against sum.golang.org | A Go module proxy | Built locally. golangci-lint says "We don't recommend using `go tool`". |

What golangci-lint says about `go install` and `go tool` ([local.md](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/install/local.md)): "aren't guaranteed to work. We recommend using binary installation." Seven reasons, roughly: the local Go version builds it, `-u` upgrades its dependencies, tool directives let tools change each other's dependencies, retagged dependencies break module hashes, `replace` directives don't apply, it can install from main, and it's slower. If you use `go tool` anyway, it says to use a dedicated module file, `go get -tool -modfile=golangci-lint.mod ...`. The `tool` directive is Go 1.24 or later ([Go 1.24 notes](https://go.dev/doc/go1.24#tools)), and `go tool` caches the built binary in the build cache.

I tried their method 1 at v2.15.0:

- No `replace` directives in v2.15.0's `go.mod`, so that reason doesn't apply to this version.
- The dedicated modfile keeps it out of the target's dependencies. That reason goes away too.
- The tool build's dependency list matched the release binary's: 207 modules, same versions (`go version -m`, seen). Both found the same 58 issues on my sample.
- First `go get -tool` took 16.6 s. The first `go tool golangci-lint` compiled in 8.8 s wall, 63 s CPU, on an M-series laptop. Cached after that.
- `golangci-lint.sum` is 926 lines.
- It builds with the target's own Go, so the "lower than the targeted Go version" error can't happen. With a release binary it can, whenever a repo moves to a newer Go than the binary was built with.
- It needs Go 1.26 or later to build.

Correction, found while building the installer: `go tool` refuses any repo with a `vendor/` folder, has no `-mod` flag, and ignores `-mod` in `GOFLAGS` (seen). The command that shipped is `go run -mod=readonly -modfile=golangci-lint.mod github.com/golangci/golangci-lint/v2/cmd/golangci-lint`, same pin, same cache. [ADR 0012](../adr/0012-go-lint-delivery-and-freezing.md) has it.

Recommendation: `go tool` with a dedicated modfile. It's against golangci-lint's advice, and I'd say so in an ADR. It's the same move as `squawk-cli` pinned in `package.json`: the ecosystem's lockfile pins it, and CI fetches it through the channel the repo already uses for its own dependencies. A Go build already needs a module proxy, and nothing else is added. It also grows into custom analyzers without changing delivery (section 6). Fallback for a repo that can reach GitHub and not a proxy: the release binary with a recorded sha256.

What the installer would write into a Go repo:

| Path | What |
|---|---|
| `.golangci.yml` | Composed from base, rigor and layers, stamped on the first line like `.squawk.toml`. Carries `issues.new-from-rev` once frozen. A rerun replaces the file, so the pin has to come from the stamp, not the file. |
| `golangci-lint.mod`, `golangci-lint.sum` | The tool modfile, golangci-lint pinned. Unverified: whether `-modfile` works from a subdirectory path. I only tried the repo root. |
| A ruleguard rules file | With `//go:build ruleguard`, in an ordinary directory. Not a dot directory, see below. |
| `go.mod`, `go.sum` | `require github.com/quasilyte/go-ruleguard/dsl v0.3.23`. That module has no dependencies of its own. |
| The stamp | Not under `vendor/`. A dot directory works for the stamp alone. |

The CI step is `go tool -modfile=golangci-lint.mod golangci-lint run ./...` from the repo root, with full history. Its lint cache key has to include the stamp, see section 6.

## 6. Custom rules

What exists:

- gosec G404 for math/rand and math/rand/v2, with the gaps in section 2.
- depguard bans whole import paths. `math/rand` and `math/rand/v2` could be denied in the gaming layer, and that would catch `NewChaCha8` too. Blunt, and it catches non-outcome uses as well. That's the same trade gaming-standards.md already makes for TS: ban everywhere, allow by path.
- forbidigo matches identifiers, with `analyze-types: true` resolving package paths. It can't see `%`.
- gocritic's ruleguard runs pattern rules from a Go file at lint time, inside the stock binary ([reference](https://github.com/golangci/golangci-lint/blob/v2.15.0/.golangci.reference.yml)). go-ruleguard's last release was v0.4.5, 2025-09-25, BSD-3-Clause, not archived.

ruleguard is enough for the gaming layer and for goto. On my sample, with the stock v2.15.0 binary, these rules fired where they should:

```go
//go:build ruleguard

package gorules

import "github.com/quasilyte/go-ruleguard/dsl"

func noWeakRandom(m dsl.Matcher) {
	m.Import("math/rand/v2")
	m.Match(`rand.NewChaCha8($*_)`, `rand.NewPCG($*_)`, `rand.NewZipf($*_)`).
		Report(`not for outcomes, use crypto/rand (GLI-19 v4.0 5.3.1)`)
}

func noModuloBias(m dsl.Matcher) {
	m.Import("encoding/binary")
	m.Match(`binary.$_.Uint64($_) % $_`, `binary.$_.Uint32($_) % $_`,
		`binary.$_.Uint64($_) * $_`, `binary.$_.Uint32($_) * $_`).
		Report(`biased, use crypto/rand.Int (25 CFR 547.14(f))`)
}

func noGoto(m dsl.Matcher) {
	m.Match(`goto $_`).Report(`no goto (JSF AV 189)`)
}
```

What it costs a target repo, all seen:

- The rules file imports `github.com/quasilyte/go-ruleguard/dsl`, and it has to resolve in the target module. Without it in `go.mod`, the run fails with "could not import". `failOn: all` makes that exit 3.
- `go mod tidy` drops that requirement if the rules file sits in a dot directory, because the go command skips those. Then the next lint fails. In an ordinary directory with the build tag, tidy keeps it and `go list ./...` leaves the package out.
- The lint cache ignores changes to the rules file. I added a rule and it didn't fire until `golangci-lint cache clean`. That's [golangci-lint#1999](https://github.com/golangci/golangci-lint/issues/1999), open since 2021-05-18. After an installer rerun, a warm cache in CI reports the old rules. Key the CI cache on the stamp.

What needs a real analyzer: direct recursion (P10-1, JSF AV 119, A7-5-2), bounded loops (P10-2), assertion density (P10-5). ruleguard has no function context, so it can't tell a call is to the enclosing function.

How analyzers plug in ([module-plugins.md](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/plugins/module-plugins.md)): write a `.custom-gcl.yml` naming the golangci-lint version and plugin modules, run `golangci-lint custom`, enable the linter under `linters.settings.custom` with `type: module`, run the resulting `./custom-gcl`. The builder runs `git clone https://github.com/golangci/golangci-lint.git` at the tag, then `go get`, `go mod tidy` and `go build` ([builder.go](https://github.com/golangci/golangci-lint/blob/v2.15.0/pkg/commands/internal/builder.go)). It stamps `time.Now()` into the binary, so two builds aren't byte-identical. Each target needs Go, git, github.com and a proxy wherever the build runs, plus somewhere to keep a 40 MB binary per platform. The older Go plugin system needs CGO and an exact toolchain match, and the docs say use module plugins instead.

There's a cheaper route. The plugin API is a public package ([plugin-module-register](https://github.com/golangci/plugin-module-register/blob/v0.1.2/register/register.go)), and golangci-lint's `main` only calls the public `pkg/commands.Execute` ([main.go](https://github.com/golangci/golangci-lint/blob/v2.15.0/cmd/golangci-lint/main.go)). I built a small module: that `main`, a blank import of a local analyzer package, and the analyzer registered through `register.Plugin`. Plain `go build`, module proxy only, no clone. It flagged `Fact` and `Forever` and nothing else on my sample. Delivered like the tool modfile in section 5, it costs the same: one more `go.mod`/`go.sum` pair, 977 lines of sum, and compile time once per cache. Two catches, both seen: analyzer names have to be valid identifiers (`no-unbounded-recursion` failed with "invalid analyzer name"), and the stock binary refuses a config that names an unknown plugin. Licensing: golangci-lint is GPL-3.0 and this repo is MIT. A binary linking both is GPL-3.0. That matters if binaries get distributed, not for building and running in CI. That's my reading, not a lawyer's.

## 7. Autofix

From `help linters --json` at v2.15.0, of the linters proposed above, these can fix: govet, staticcheck, revive, gocritic, nolintlint, errorlint. These can't: errcheck, gosec, funlen, gocyclo, gocognit, exhaustive, mnd, gochecknoglobals, forcetypeassert, nilerr, bodyclose, sqlclosecheck, rowserrcheck, ineffassign, unused.

What I saw with `--fix`:

- govet's `printf` fix turns `fmt.Printf(s)` into `fmt.Printf("%s", s)`. staticcheck's SA1006 turns it into `fmt.Print(s)`. Each is right alone. Together, both run, and the result is `fmt.Print("%s", s)`, which prints a literal `%s` before the string. It compiles. Both linters are in the `standard` set. I found no upstream issue for this exact pair. [#6904](https://github.com/golangci/golangci-lint/issues/6904), closed 2026-11-04 after v2.15.0, is nearby: conflicting fixes were skipped and their issues dropped from the output.
- errorlint rewrites `err == ErrX` to `errors.Is(err, ErrX)` and `err.(*MyErr)` to `errors.As`. That changes what matches when an error is wrapped. Usually what you wanted. Still a behavior change.
- perfsprint wrote `strconv.Itoa(x)` without adding the import, and the build broke. Not on my list.
- intrange and modernize rewrote `for i := 0; i < n; i++` to `for i := range n`, and left alone loops whose body changes `n` or the slice.
- nolintlint `--fix` deleted a directive that suppressed nothing and left the others. That's the prune step.

Go's equivalent of the type-inference break is a fix that compiles and runs differently, like the printf pair. The typecheck around the fix is free: compile errors come out as `typecheck` issues and can't be turned off ([FAQ](https://github.com/golangci/golangci-lint/blob/v2.15.0/docs/content/docs/welcome/faq.md)). It doesn't catch this. Tests might.

Proposal: the installer doesn't run `--fix` on Go code at adoption. The freeze doesn't need it, since old lines are frozen whether they're fixed or not. Never set `issues.fix` in a shipped config. If a fix pass is wanted later, `--enable-only` one linter at a time, then build and test before committing.

## Unverified

- Whether bodyclose, sqlclosecheck and rowserrcheck catch what their names say. I didn't run them.
- Whether ineffassign catches an `err` overwritten before it's checked.
- Whether `go tool -modfile=` works with the modfile outside the repo root.
- Whether golangci-lint has any way to generate `//nolint` comments for existing issues outside the docs I read.
- Everything was run on darwin-arm64 only. Not tried on Linux CI.

## Proposed tickets

In build order.

1. Keep Go repos out of `vendor/`.
   Move the stamp and anything else the installer writes for Go out of `vendor/mission-adjacent/`, at least when the target has a `go.mod`. Add an install test with a Go module that has one dependency, since a dependency-free module hides the failure.

2. Go baseline and strict configs, with samples.
   `configs/go/baseline.golangci.yml` and `strict.golangci.yml` as in section 3, `default: none`, the issue limits set to 0, revive at confidence 0.5. `samples/go/<linter>/bad.go` and `good.go`, and a `verify:go` script that runs the pinned golangci-lint on them, the same way `verify:postgres` runs squawk.

3. Go column in applicability.
   Add `go` verdicts from section 2 to `applicability.json`, Go entries under `notFromAStandard`, and make `check:applicability` fail when a linter or gosec rule the Go configs turn on has neither. Regenerate the page.

4. Installer: deliver golangci-lint through a tool modfile.
   Write `golangci-lint.mod`/`.sum` pinned to the tested version, and compose `.golangci.yml` from base, rigor and layers, since golangci-lint has no include. Stamp it. Refuse a Go older than 1.26. adopting.md gets the CI step, `fetch-depth: 0`, and a cache key that includes the stamp.

5. Freeze with a pinned adoption commit.
   On first install, record the commit in the stamp and write `issues.new-from-rev` from it. Carry it across reruns. Port `check-suppressions.ts` as a check that fails when the pin changes outside an installer run. adopting.md lists the gaps from section 4: growing frozen functions, moved code, shallow clones.

6. ruleguard rules file and goto ban.
   Rules file in an ordinary directory with `//go:build ruleguard`, the dsl requirement added to the target's `go.mod`, gocritic limited to ruleguard with `failOn: all`. First rule: `goto` for JSF AV 189. Install test runs `go mod tidy` and then the lint, to catch the dot-directory trap.

7. Gaming layer for Go.
   gosec G404 added to `includes`, and ruleguard rules for the sources G404 misses and for modulo bias, citing GLI-19 §5.3.1 and 25 CFR 547.14(f). Samples for each, rows marked `layer: gaming`.

8. ADR: Go delivery and freezing.
   Records the tool modfile against golangci-lint's own advice, freezing by line diff instead of counts, and no autofix at adoption. Each with the measurements from this note.

9. Custom analyzers through a wrapper module.
   A small module with golangci-lint's `main` and a local analyzer package, delivered like ticket 4. Start with direct recursion for P10-1, JSF AV 119 and A7-5-2. Bounded loops and assertion density after that. Check the GPL-3.0 question before any binary leaves CI.
