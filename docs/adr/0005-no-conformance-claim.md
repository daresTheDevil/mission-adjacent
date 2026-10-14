# 0005. No conformance claim, a plain disclaimer, and nothing named after MISRA

Date: 2026-06-03
Updated: 2026-10-14
Status: accepted
Enforceability: review (a legal line, not something a tool checks)

## Context

Two risks.

1. MISRA's rule text is copyrighted and its name is a trademark. JPL's public coding standard (D-60411) lists its two MISRA levels as "(omitted)". Naming this after MISRA, claiming MISRA conformance or copying MISRA's wording is a legal problem.
2. "The rules that fly Mars landers" could talk someone into wiring this into something that matters. A name with safety-critical pedigree on an ESLint preset that looks official is how a stranger ends up using it where a failure hurts someone.

## Decision

- Nothing named after MISRA, no claim of MISRA conformance, no MISRA wording. Rule text is mine. Free standards (Power of 10, JSF AV C++, AUTOSAR C++14, NUREG/CR-6463, JPL D-60411, NASA NPR 7150.2D) get cited by section and page. A paid standard gets cited by rule number only, never quoted.
- No conformance claim of any kind. Conforms to none, certifies nothing.
- The README opens with a plain disclaimer: not certified, validated, or fit for safety-critical, life-critical or mission-critical use. It's a requirement, same as the naming.
- The name is `mission-adjacent`, to be published unscoped as `eslint-config-mission-adjacent` and `eslint-plugin-mission-adjacent`. Near mission-critical, and not claiming to be it. The tagline is "the rules that fly Mars landers, minus the part where it has to land." It stays despite risk 2, because its second half is the disclaimer.
- The docs don't claim the standards reached the same rules independently. They borrowed from each other: AUTOSAR C++14 calls itself an "add-on on MISRA", JSF AV C++ tags its rules with the MISRA rule each came from, and JPL D-60411 names MISRA-C 2004 and Power of 10 as its two main influences.

## Alternatives

- "Inspired by MISRA" for the pull. Rejected. Trademark risk, and it invites the confusion the disclaimer is there to prevent.
- Claim the standards converged on their own. Rejected. It's false, and the first person who knows the field will say so.
- A scoped name. Rejected. Unscoped is simpler to publish and reads better.

## Consequences

- Later decisions inherit this. A proxy is labeled a proxy ([0002](0002-property-tests-belong-in-ci.md)), an install line that doesn't work yet is marked as such, and the history of the standards stays accurate.
- The disclaimer is what stands between "strong defaults" and someone getting hurt by a misused ESLint preset.
