# 0012. Go: golangci-lint pinned in its own modfile, frozen by commit, no autofix

Date: 2026-11-10
Status: accepted. Amended 2026-11-10: `go run` instead of `go tool`, and the `_lint` wrapper, see Delivery. Amended 2026-11-11: the rules hash in the wrapper, see Consequences. Amended 2026-12-07: the GPL-3.0 §2 quote stopped mid-sentence, now in full, see Consequences.
Enforceability: static-lint (the configs and the pin), review (the choices)

## Context

[0010](0010-every-stack-copied-in-with-a-rigor.md) puts Go in scope with golangci-lint at baseline and strict. Three things TypeScript settled don't carry over: how the tool reaches a target's CI, how existing problems get frozen, and whether the install runs an autofix. The reading behind each is in [research/go.md](../research/go.md), checked on 2026-11-10 with golangci-lint v2.15.0 and Go 1.27.4.

- golangci-lint's docs say "We don't recommend using `go tool`" and recommend the release binary. Their reasons are mostly about one shared `go.mod`. With a dedicated modfile, the build used the same 207 module versions as the release binary and found the same 58 issues on a sample.
- A release binary refuses a module whose `go` line is newer than the Go it was built with. v2.15.0 was built with go1.27.0.
- golangci-lint has no suppressions file. What it has is a filter that only reports issues on lines changed since a git revision.
- `--fix` with the default linters turned `fmt.Printf(s)` into `fmt.Print("%s", s)`. govet and staticcheck each fix the same line their own way. It compiles and prints a literal `%s`.
- 0010's line "rules that catch wrong results are baseline" sits under review rules. TypeScript's baseline already runs function length, complexity and parameter count, which catch nothing wrong on their own.

## Decision

- Delivery. The installer writes `golangci-lint.mod` and `golangci-lint.sum` pinning golangci-lint by tag. CI runs `go run -mod=readonly -modfile=golangci-lint.mod github.com/golangci/golangci-lint/v2/cmd/golangci-lint run ./...` from the repo root. The target's own `go.mod` never gets golangci-lint's dependencies. It builds with the target's Go, which has to be 1.26 or later.
- Not `go tool`, which this ADR first said. `go tool` takes no `-mod` and ignores it in `GOFLAGS`, so in any repo with a `vendor/` folder it fails with "inconsistent vendoring" before golangci-lint starts. `go run -mod=readonly` ignores `vendor/` for the build, lints the repo's vendored packages as they are, and fails if the sum file doesn't match. Same modfile, same 207 modules. Seen on Go 1.27.4.
- The wrapper, added with the recursion analyzer. golangci-lint only flags recursion with no way out, and a module plugin needs a binary built with it. The installer copies golangci-lint's public `main` plus mission-adjacent's analyzers into `mission-adjacent/_lint/`, and CI runs `go run -mod=readonly -modfile=golangci-lint.mod ./mission-adjacent/_lint run ./...`. Copied in, not fetched by module path. That way there's no second Go module to release, the install stamp pins it, it works offline and behind proxies, and it's readable in the target repo. The `_` keeps it out of the target's `./...`, so its build and `go mod tidy` never see golangci-lint's imports. Same modfile, nothing new to download. Not `golangci-lint custom`, which clones golangci-lint from GitHub on every build.
- Freezing. On the first Go install, the installer records HEAD in the stamp and writes `issues.new-from-rev` with it. Only lines changed since then are linted. A rerun carries the commit over. Moving it is a reviewed change, and a check fails when it moves outside an installer run, like `check-suppressions.ts` does for counts.
- No autofix. The installer never runs `--fix` on Go code, and no shipped config sets `issues.fix`. Frozen lines stay frozen whether they're fixed or not, so the freeze doesn't need it.
- Rigor. Go baseline matches TypeScript baseline: everything that catches wrong results, plus function length (funlen 60), complexity (gocyclo, gocognit), parameter count (revive argument-limit 7), globals (gochecknoglobals) and parameter reassignment (revive modifies-parameter). Strict adds what `loud` adds for TypeScript: magic numbers, forced type assertions, error comparisons, shadowing, `unsafe`. The "wrong results" line in 0010 stays the rule for review rows.
- Configs list linters with `default: none`, so a golangci-lint bump can't turn new ones on. `max-issues-per-linter`, `max-same-issues` and `uniq-by-line` are switched off, since each hid issues on the sample.

## Alternatives

- The release binary with a sha256 per platform. golangci-lint's own advice. Rejected as the default: CI has to reach github.com, the repo carries one hash per platform, and the binary breaks the day a repo moves to a newer Go than it was built with. It's the fallback when `go run` causes trouble, and switching only touches the installer.
- golangci-lint's `install.sh`. Rejected. It pins a version and checks the download against a checksum file from the same release, which catches corruption, not a replaced release.
- Docker. Rejected. Pins well by digest, but needs containers in CI and covers Linux only.
- `go install` into the target's `go.mod` or a shared `tool` block. Rejected. golangci-lint's dependencies would mix with the target's.
- `issues.new-from-merge-base: main`. Rejected. On main the merge base is HEAD, so a new issue committed to main passed with exit 0. In a shallow clone it passed everything. The pinned commit fails closed: in a shallow clone it reported all 59 frozen issues and the build failed.
- A `//nolint` on every existing issue. Closest to per-line suppression, and `nolintlint --fix` prunes stale ones. Rejected. It edits hundreds of lines of someone else's code, and nothing I found writes them.
- Exclusion rules per file and linter. Rejected. It freezes a whole linter in a whole file, looser than ESLint's counts.
- A fix pass at install with a build check after it, the way TypeScript runs typecheck around `--fix`. Rejected. The printf rewrite compiles. A build check can't see it. Tests might, and the installer can't assume there are any.
- Reading 0010 literally for Go: only wrong-result rules at baseline. Rejected. Go baseline would be weaker than TypeScript baseline, and the same repo would get a different bar per language.

## Consequences

- A Go target needs Go 1.26 or later. The installer refuses older ones.
- Each Go repo carries a 926-line `golangci-lint.sum`. The first lint compiles golangci-lint, about 9 seconds on a laptop, then it's cached.
- CI needs full history, or at least the pinned commit. Without it every frozen issue comes back and the build fails, which is the point.
- What the freeze misses, in adopting.md: a frozen long function can keep growing without touching its `func` line, moved code brings its old issues back, and nothing records a count that goes down.
- The lint cache ignores changes to a ruleguard rules file (golangci-lint#1999, open since 2021). The wrapper reports version `(devel)`, so golangci-lint salts its cache with a hash of the wrapper binary, and each release builds the rules' sha256 into that binary. A hand edit to an installed rules file still gets old results.
- Every golangci-lint bump gets the same check as typescript-eslint in [0004](0004-config-layers-strict-type-checked.md): linter defaults and IDs rechecked, samples rerun.
- golangci-lint is GPL-3.0. Building and running it in CI is fine. A custom binary that leaves CI needs a look first. The wrapper is built on the target's machines and never shipped as a binary. GPL-3.0 §2: "You may make, run and propagate covered works that you do not convey, without conditions so long as your license otherwise remains in force." My reading, not a lawyer's.
- Stock golangci-lint can't run the strict config, since it doesn't know `norecursion`.
