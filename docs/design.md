# Design

How this is built and why. The decisions, with what I rejected, are in
[`adr/`](adr/). This ties them together.

> Not certified, validated, or fit for safety-critical use. See the README.

## The ladder

A person reviewing code gives a different answer on a different day. A lint rule
doesn't. So every check goes as high up the ladder as it fits: type system, lint,
property tests, static analysis, and review last. The table, with what each rung
costs, is in [ADR 0001](adr/0001-push-checks-up-the-ladder.md).

Property tests matter most for this. They're the only rung that checks behavior,
"does this parser round-trip", "does this counter ever pass N", with a check that
runs on every build instead of someone's judgment. Code that adopts this is
expected to have them ([ADR 0002](adr/0002-property-tests-belong-in-ci.md)).
Nothing here enforces that yet. Pin the fast-check seed in CI, or a failure can
come and go between runs.

## What's left for review

Whether the tests checked the right things, and enough of them. That needs the
requirements, and those live in someone's head. It's small and it never gets to
zero ([ADR 0007](adr/0007-whats-left-is-review.md)).

## Proxies

The higher the rung, the less it can prove. `tsc` covers null safety and
exhaustiveness and not much else. "This loop ends" and "this cache stays
bounded" are the properties that matter most, and no TypeScript tool decides
them. For those this ships a check that catches the obvious cases, and labels it
a proxy.

## Where the rules come from

I only use standards that are free to read, the wording here is mine, and I
claim conformance to none of them ([ADR 0005](adr/0005-no-conformance-claim.md)).

[applicability.md](applicability.md) goes rule by rule: page number, whether it
applies to TypeScript, Go and Postgres, and what here enforces it. It's generated
from a data file, and CI fails if a row names a rule that's off, or a rule strict
runs has neither a row nor a reason it has none.

The standards overlap because they borrowed from each other. AUTOSAR C++14
calls itself an "add-on on MISRA", JSF AV C++ tags its rules with the MISRA rule
each came from, and JPL D-60411 names MISRA-C 2004 and Power of 10 as its two
main influences.

## What ships

`typescript-eslint`'s `strict-type-checked` already covers most of the hygiene
([ADR 0004](adr/0004-config-layers-strict-type-checked.md)). The plugin adds
what it doesn't have. The config wires both together, and a tsconfig preset
(`eslint-config-mission-adjacent/tsconfig`) handles what the compiler can.

| Idea | TypeScript form | Highest rung | Where |
|---|---|---|---|
| No unbounded recursion | a self-call with no guard before it | lint (proxy) | plugin `no-unbounded-recursion` |
| Bounded loops | `while (true)`/`for (;;)` with no exit; for real loops, a counter that throws past N and a property test that tries to reach N | lint (proxy), property test | plugin `bounded-loops`, your tests |
| Assertions | at least two in every function of three statements or more | lint (counts only) | plugin `require-assertion-density` |
| Use every result | a dropped `Result`, a floating promise | lint | plugin `must-use-result`, `no-floating-promises` |
| Release what you open | a disposable with no `using` | lint | plugin `require-using` |
| Every disable says why | an `eslint-disable` with no rule named or no reason after ` -- ` | lint | plugin `require-disable-reason` |
| Initialize before use | definite assignment, `noUncheckedIndexedAccess` | type system | tsconfig preset |
| No goto or labels | `no-labels`, `no-unreachable` | lint | config (core) |
| Bounded complexity and size | `cyclomatic-complexity`, `cognitive-complexity`, `max-lines-per-function`, `max-params` | lint | plugin and config |
| No implicit conversion | `eqeqeq`, `no-implicit-coercion`, `no-unsafe-*` | type system and lint | config |
| Exhaustiveness | `switch-exhaustiveness-check`, `never` | type system | config (no preset turns it on) |
| Single exit | not built; a `no-restricted-syntax` selector in the config README | lint (opt-in) | [ADR 0006](adr/0006-single-exit-not-built.md) |

## Tooling, as of 2026-10-14

Checked against typescript-eslint 8.60.1, ESLint 10.4.1, TypeScript 6.0.3 and
fast-check 4.8.0. This goes stale. Check again before trusting it.

- TypeScript 7.0 has no compiler API, and typescript-eslint's parser needs one
  for every rule, typed or not. typescript-eslint
  [can't support TypeScript 7](https://github.com/typescript-eslint/typescript-eslint/issues/12518)
  until it has one, which TypeScript plans for 7.1. Until then users install
  `@typescript/typescript6` under the name `typescript`. Every checker call the
  typed rules make goes through
  [`src/types.ts`](../packages/eslint-plugin-mission-adjacent/src/types.ts), so moving to TypeScript 7.1's API means changing one file.
- Flat config uses `defineConfig()` from `eslint/config`. `tseslint.config()` is
  deprecated in typescript-eslint 8.
- `switch-exhaustiveness-check` is in no preset, not even `strict-type-checked`.
  It's the compiler proving every union member is handled, so the config turns it
  on by hand.
- `prefer-nullish-coalescing` lives in the stylistic preset. The config turns on
  that one rule instead of pulling in all of stylistic.
- A rule written with typescript-eslint's `RuleCreator` doesn't type-check inside
  core's `defineConfig()`. Types only, the rules run fine. The config casts the
  plugin once, in `index.js`.

## Why review is still a rung

There's no open-source Polyspace for TypeScript, and there probably can't be.
Sound abstract interpretation, the method behind Polyspace, Astrée, Frama-C and
IKOS, proves a whole class of error can't happen. It needs static types and a
call graph it can see before the code runs. C bans function pointers (Power of 10
rule 9) to keep the call graph static. In JavaScript `obj.method()` is a lookup
at run time, so the call graph can't be known ahead of time. TypeScript's types
are erased at run time and unsound on purpose (`as any`).

In C you'd use Astrée before you'd lean on review. TypeScript has no Astrée.
Making code more analyzable (branded types, no `any`, exhaustive unions, parsing
at the boundary) moves a property from "someone has to check" to "`tsc` proves
it".

### Why JavaScript is built this way

Three things block sound analysis, and JavaScript needs all three:

- Dynamic dispatch. `obj.method()` is a lookup at run time, and that's what makes
  duck typing, monkey-patching, polyfills, proxies and runtime mocks work. A
  polyfill is prototype mutation. `Array.prototype.includes` reached old browsers
  by patching the prototype live. Pin the call graph and all of that goes.
- `eval` and code generated at run time. REPLs, devtools running against a live
  page, hot module reload and template engines all rest on "a string can become
  code", and nothing can analyze code that doesn't exist yet.
- Shape that changes at run time. Hand a function half an object and fill the
  rest in later. Sloppy, and also why a prototype takes ten minutes instead of an
  hour.

A prover needs a closed world: the whole program known before it runs. JavaScript
was built for an open one. Code arrives over the network, from strangers, a piece
at a time, into a page that's already running.

So a provable JavaScript would be a different language, for programs you compile
whole and ship sealed. Rust, OCaml, Elm and PureScript work that way and stay
niche on the web.

TypeScript sits between. It keeps most of the flexibility and adds enough type
structure to make specific properties provable when you want them. Each `as any`
you delete closes off a small piece of the world so `tsc` can prove something
about what's left.

## Other tools

| Tool | Catches | Cost | Verdict |
|---|---|---|---|
| `tsc` strict and `never` | exhaustiveness, null safety (proved) | free | the one real prover; lean on it hardest |
| fast-check and Vitest | behavior properties | free | the property rung; expected in code that adopts this |
| dependency-cruiser | import cycles, package boundaries | free, MIT | in CI here |
| Opengrep | taint across functions within one file (`--taint-intrafile`) | free, LGPL-2.1 | the one I'd pick; not across files; not in CI here yet |
| Semgrep CE | taint inside one function | free, LGPL-2.1 | runs the same rules as Opengrep, with less analysis |
| type-coverage | how much of the code is `any` | free, MIT | a number to ratchet; in CI here |
| StrykerJS | logic no test pins down (mutation testing) | free, Apache-2.0 | report first, then a floor |
| Supercov | MC/DC for JavaScript and TypeScript | free, MIT | matched Clang on 27 checked cases; `&&` outside `if` and loops gets branch coverage only; young, one maintainer |
| CodeQL | the best taint analysis | free for public repos, paid for private | not in CI here yet |
| loop termination | no production tool, any language | | proxy only for now: `bounded-loops`, `no-unbounded-recursion` |
| bounded memory | nothing. Power of 10 rule 3 has no counterpart under a garbage collector | | not covered |
| LemmaScript | TypeScript with `//@` specs, proved in Dafny or Lean 4 | free, MIT, tech preview | watching, not recommending |

[adopting.md](adopting.md) covers putting this on code that already exists,
including type-coverage, Stryker and Supercov.
