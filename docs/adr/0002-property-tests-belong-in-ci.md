# 0002. Property tests belong in CI

Date: 2026-06-03
Updated: 2026-10-14
Status: accepted
Enforceability: property-test

## Context

Some questions are about behavior: will this parser round-trip any input, will this counter ever pass its limit. Ask a reviewer and the answer depends on who and when. `tsc` and ESLint can't answer them either. They need data flow the type system doesn't track and the syntax tree doesn't show.

Most TypeScript projects skip the rung in between. fast-check generates hundreds of inputs against a stated property and reports the smallest one that breaks it. With the seed pinned, it gives the same result on every build.

## Decision

Code that adopts this config is expected to have property tests in CI, next to the lint step. They're the only rung that can check behavior the static rungs can't reach. Nothing in the config can enforce that, so it's a written expectation, not a check. Pin the seed in CI, or a failure can show up on one run and vanish on the next.

Where a property can't be decided in TypeScript, like a real loop's termination or a cache's real bound, the pattern is a proxy: a counter that throws when it passes a limit, and a property test that feeds in inputs to try to reach that limit. It's labeled a proxy.

Tooling: fast-check 4 and Vitest, through `@fast-check/vitest` (`test.prop`, `it.prop`).

## Alternatives

- Leave property tests as a suggestion. Rejected. A suggested rung gets skipped, and review picks up the slack.
- Skip the rung and let review judge properties. Rejected. That's the variance [0001](0001-push-checks-up-the-ladder.md) exists to remove.

## Consequences

- The plugin's rules give a property test something to aim at. Assertions are preconditions and postconditions that run, and a property test throws inputs at them.
- Describe a proxy as a proof once and the project is lying about what it guarantees ([0005](0005-no-conformance-claim.md)).
- What a property test can't answer, "did you test the right property, and enough of them?", stays with review ([0007](0007-whats-left-is-review.md)).
