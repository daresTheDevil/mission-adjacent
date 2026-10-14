# 0001. Push every check as high up the ladder as it goes

Date: 2026-06-03
Updated: 2026-10-14
Status: accepted
Enforceability: review (this is the principle the other ADRs carry out)

## Context

This started as "write TypeScript the way C is written, so proof becomes possible". That's wrong. TypeScript can't be made soundly provable. It's unsound on purpose (`as any`), its types are erased at run time, and its call graph is a lookup at run time. Chasing proof in TypeScript is chasing something the language can't give.

What I care about is different. A person reviewing code gives a different answer on a different day. A lint rule doesn't, and it runs on every commit for free.

## Decision

Push every check as far up this ladder as the language allows, so review decides as little as possible:

| Rung | Who decides | Same answer every run? | Cost |
|---|---|---|---|
| Type system | `tsc` | yes, and it's a proof | free |
| Lint | ESLint | yes | free |
| Property tests | fast-check and Vitest | yes, if the seed is pinned | free |
| Static analysis | dependency-cruiser, and Opengrep when it's wired up | yes | free |
| Review | a person | no | the expensive one |

Only what can't be checked mechanically in TypeScript is left for review. The `Enforceability` field on every ADR here uses the same words (`type-system | static-lint | property-test | static-analysis | review`), so a decision says which rung holds it.

## Alternatives

- Make TypeScript provable like C. Rejected. It can't be done, and [0007](0007-whats-left-is-review.md) says why.
- Organize rules by severity (red, yellow, green). Rejected in favor of the ladder and the 2x2 in [0003](0003-sort-rules-on-two-axes.md). Severity ranks how bad a violation is. The ladder ranks who can decide it the same way every time, and only that one makes review smaller.

## Consequences

- Review gets smaller. It never gets to zero. "Did the tests check the right things, and enough of them?" needs requirements that live in someone's head ([0007](0007-whats-left-is-review.md)).
- Making code easier to analyze (branded types, no `any`, exhaustive unions, parsing at the boundary) moves properties from review up to the type system. That's why the config turns on the totality checks ([0004](0004-config-layers-strict-type-checked.md)).
- The higher the rung, the less it can prove. `tsc` never changes its answer and proves a sliver. The strongest properties, loop termination and bounded caches, are the ones no TypeScript tool decides. For those this ships a proxy ([0002](0002-property-tests-belong-in-ci.md)): a check that catches the obvious cases and is labeled as such.
