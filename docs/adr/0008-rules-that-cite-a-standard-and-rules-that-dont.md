# 0008. Rules that cite a standard and rules that don't, starting with complexity

Date: 2026-06-04
Updated: 2026-10-14
Status: accepted
Enforceability: static-lint (the rules), review (which side a rule goes on)

## Context

Until complexity, every rule here either had no threshold or took its number from a standard. Nothing had forced the question: does this project ever ship a number nobody published?

Cyclomatic complexity forced it. It fits otherwise: the count for a function never changes, it's computed per function the way an ESLint visitor works, and the threshold isn't made up. McCabe (1976) said 10. NIST SP 500-235 says 10, or 15 with a written reason. NASA NPR 7150.2D (SWE-220) caps safety-critical code at 15. JSF AV 3 says 20. The published numbers sit between 10 and 20.

Plain cyclomatic complexity has a known blind spot. It counts every `||`, `??` and `?:` as a branch. A mapper that does `field_a || fieldA || ''` across forty fields scores over 80 and reads fine: a flat run of defaults, no nesting, nothing to hold in your head. On a real app I measured a 45-line endpoint at 27 (all defaults, fine), a 135-line CSV mapper at 60 (all defaults, fine), and a 319-line merge function at 95 (half defaults, half a real function doing six jobs). The number didn't rank how bad they were. Only reading what produced it did.

Fixing that means a counting method no safety standard defines. G. Ann Campbell's Cognitive Complexity (SonarSource) discounts the flat runs and weights nesting. Its threshold is Sonar's, not a standard's.

## Decision

There are two kinds of rule, and both ship:

1. Cites a standard. The threshold, or the yes-or-no verdict, comes from a named free standard, and the message cites it. A rule of this kind never ships a number I made up.
2. Doesn't. The idea comes from the same place, but the method or the number is mine or someone else's, like Sonar's. Its doc says so in plain words: what the standard says, what this does instead, whose number it is, and why.

Which kind a rule is goes in its doc. Mislabeling one as the other is as bad as a fake conformance claim ([0005](0005-no-conformance-claim.md)). `docs/applicability.json` lists the second kind under `notFromAStandard`, and the harness fails if a plugin rule is in neither place.

Complexity is the first case, as two rules:

- `cyclomatic-complexity` cites a standard. Default 20, from JSF AV 3, the loosest published number and so the one with the fewest false positives. The other values have sources too: 10 (McCabe, NIST) and 15 (NASA SWE-220). Below 10 the message stops citing anyone, because nobody asks for that.
- `cognitive-complexity` doesn't. Campbell's method, Sonar's default of 15, and the message says whose number it is every time it fires. On the shared test fixtures, cyclomatic scores a flat run of defaults 21 and a deeply nested function 18. Cognitive scores them 10 and 50.

`cyclomatic-complexity` is reimplemented rather than wrapping core's `complexity`. It counts exactly what core counts, and a parity test holds it there: eleven samples scored by both rules, compared. Deleting one counted node type makes that test fail.

## Alternatives

- Wrap core's `complexity` with a new default and stop. Rejected as the whole answer. It's three lines anyone can write in their own config, and it leaves the blind spot.
- Ship cognitive complexity only. Rejected. Without the rule that follows the standard, there's nothing to deviate from, and the deviation stops being easy to judge.
- Only ever ship rules that cite a standard. Rejected, though it was close. It keeps the pitch simple and leaves the blind spot in. It would also force every future idea of this kind to be turned down on principle, when the real objection was only ever "don't pretend a standard backs it".
- Wrap core's `complexity` inside `cyclomatic-complexity` instead of counting. Rejected. Keeping the message that cites a standard would mean catching core's reports and rewriting them, which is more fragile than counting. The parity test covers the risk of drifting from core.
- A fixed threshold with no option. Rejected. The legitimate values are a short list with sources. Hiding them would make anyone who wants NASA's 15 fork the rule.

## Consequences

- Rules that don't cite a standard are a named, allowed kind. A future one ships, labeled, citing its real method, never implying a standard backs it.
- `cognitive-complexity` is the one place this ships a number no safety standard published. That's allowed because it's labeled and the blind spot is shown with numbers. Another made-up threshold would need the same case made for it.
- If core's `complexity` changes what it counts, the parity test fails and `cyclomatic-complexity` follows.
