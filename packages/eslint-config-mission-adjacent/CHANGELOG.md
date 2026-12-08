# eslint-config-mission-adjacent

## 0.6.0

### Minor Changes

- The Go configs turn on gosec's security rules. Baseline gets G201 and G202 for SQL built from strings, and G701 to G710 for untrusted data reaching SQL, a shell, a path, a URL, a page, a log, a mail server, a template, a decoder or a redirect. Strict adds G101 for credentials in the source, skipped in `_test.go`. Each rule cites OWASP ASVS 5.0.0 by requirement, with its CWE and 2025 Top 25 rank. No change to the ESLint rules. (#48)

### Patch Changes

- Updated dependencies
  - eslint-plugin-mission-adjacent@0.6.0

## 0.5.0

### Minor Changes

- Add `mission-adjacent/require-disable-reason` to every config, at both rigors. An `eslint-disable` comment, or an inline `/* eslint rule: ... */` config, has to name its rules and say why after `--`. It's the TypeScript side of the nolintlint settings the Go configs already have. The installer's rerun freezes the ones already there, like any new rule.

### Patch Changes

- 27b4140: `no-modulo-bias` now catches a bare `getRandomValues(...)`, imported from `node:crypto`. The doc always said it did. Only `crypto.getRandomValues(...)` was caught.
- dfdc29e: - `require-using` no longer crashes ESLint 10 on a disposable in a block at the top of a file. Loops, blocks, a namespace and a class `static {}` at module level are left alone, like the rest of the module. Passing the value as a JSX prop counts as handing it on.
  - `cyclomatic-complexity` no longer overflows the stack on a huge array literal.
  - `bounded-loops` no longer overflows the stack on a loop with a huge body.
  - `no-modulo-bias` catches an array filled in place by `getRandomValues(a)`, and lets `% 2` up to `% 256` through, since a power of two that small divides the range.
  - `must-use-result` catches a dropped `Result` behind `!`, `as`, `satisfies`, `?:`, `&&`, `||`, `??`, a comma, or in a tagged template.
  - `no-weak-random` catches `Math` as a default value, `function f({ random } = Math)`.
  - `no-unbounded-recursion` catches a function assigned to an existing variable, `later = () => later()`.
  - `cognitive-complexity` counts that assigned self-call as recursion too.
- Updated dependencies
- Updated dependencies [27b4140]
- Updated dependencies [dfdc29e]
  - eslint-plugin-mission-adjacent@0.5.0

## 0.4.1

### Patch Changes

- No change to the ESLint rules or the config. A Go upgrade that changes the ruleguard rules now misses golangci-lint's cache by itself, so nobody runs `cache clean` by hand and CI's cache key doesn't need the rules files.
- Updated dependencies
  - eslint-plugin-mission-adjacent@0.4.1

## 0.4.0

### Minor Changes

- No change to the ESLint rules or the config. Go gets a goto ban, the gaming layer and a recursion ban at strict. A Go repo's lint command changes to `go run -mod=readonly -modfile=golangci-lint.mod ./mission-adjacent/_lint run ./...`, and its `go.mod` gets one requirement, `github.com/quasilyte/go-ruleguard/dsl`.

### Patch Changes

- Updated dependencies
  - eslint-plugin-mission-adjacent@0.4.0

## 0.3.0

### Minor Changes

- No change to the rules or the config. The release moves the install to `mission-adjacent/` at the repo root, out of `vendor/`, and adds Go: a golangci-lint config at baseline or strict, golangci-lint pinned in its own module file, and existing problems frozen at the install commit.

### Patch Changes

- Updated dependencies
  - eslint-plugin-mission-adjacent@0.3.0

## 0.2.1

### Patch Changes

- df472f2: Turn off `@typescript-eslint/no-unnecessary-type-assertion`. It calls a cast unnecessary when the cast is what picks a generic's type, like `getQuery(event) as Params`, and its autofix deletes it, which breaks the typecheck.
- Updated dependencies [df472f2]
  - eslint-plugin-mission-adjacent@0.2.1

## 0.2.0

### Minor Changes

- 62a0035: Add the gaming layer: the config's `gaming` export, off unless you spread it after the rest, and two rules in it. `no-weak-random` flags reading `Math.random`, after GLI-19 §5.3.1, Nevada TS1 §1.400(2)(b) and 25 CFR 547.14(c)(1). `no-modulo-bias` flags `%` and multiply-and-floor on random bits, after 25 CFR 547.14(f) and GLI-19 §5.2.3(a).

### Patch Changes

- Updated dependencies [62a0035]
  - eslint-plugin-mission-adjacent@0.2.0

## 0.1.0

### Minor Changes

- edcc0d8: First release. Installed with `install.sh`, not from npm.

  The plugin has seven rules. Five work on syntax alone: `require-assertion-density`, `bounded-loops`, `no-unbounded-recursion`, `cyclomatic-complexity` and `cognitive-complexity`. Two need type information: `must-use-result` and `require-using`.

  The config has five exports. The default is ESLint recommended, `typescript-eslint` strict-type-checked, a short list of core rules and every plugin rule. `spine` is the five syntax-only rules and works without a tsconfig. `loud` is stricter rules meant to go in behind bulk suppressions. `vue` gives `.vue` files the same rules. `untyped` turns off every rule that needs types. A strict tsconfig ships as `eslint-config-mission-adjacent/tsconfig`.

  The release also carries squawk configs for Postgres migrations, baseline and strict.

  Not certified or fit for safety-critical use.

### Patch Changes

- Updated dependencies [edcc0d8]
  - eslint-plugin-mission-adjacent@0.1.0
