# 0007. What's left is review

Date: 2026-06-03
Updated: 2026-10-14
Status: accepted
Enforceability: review

## Context

The ladder in [0001](0001-push-checks-up-the-ladder.md) pushes checks off the bottom rung. Whatever's left, the checks no tool can decide the same way every time, lands on a person reviewing the code. That job needs a boundary, or review drifts back into re-checking what the rungs above already cover.

Nothing proves properties of TypeScript the way sound analyzers like Astrée do for C. Why is in [design.md](../design.md#why-review-is-still-a-rung).

## Decision

Review is the bottom rung and only the bottom rung. In this order:

1. Check the rungs above are on: the strict tsconfig, the lint config, property tests ([0002](0002-property-tests-belong-in-ci.md)), static analysis. A rung that's off is the most important thing review can find, because everything it should have caught has quietly moved down to review.
2. Judge what no tool here can decide. Does this loop end, beyond the obvious cases `bounded-loops` catches? Is this cache bounded? Do these assertions check anything worth checking? Is every boundary parsed? Did the tests check the right things, and enough of them?

Review findings are a second opinion. They never gate a build.

## Alternatives

- Review re-checks everything, the gates included. Rejected. That redoes the reliable rungs with the unreliable one.
- Review judges only code and assumes the gates ran. Rejected. A gate that's off and nobody noticed is worse than any single bad line.

## Consequences

- Review's most useful finding is usually a gate that's off.
- Every rule that moves up the ladder makes this list shorter.
