# 0006. Single exit isn't built

Date: 2026-10-14
Status: accepted
Enforceability: static-lint (opt-in, see the config README)

## Context

Single exit means one `return`, as the last statement of the function.

JSF AV 113 requires it, except where it "would obscure or otherwise significantly complicate (such as the introduction of additional variables)" the control logic. NUREG/CR-6463 §2.1.2.4 asks for it and allows more than one exit "if they increase readability". ISO 26262-6 and IEC 61508-3 list it. Those two are paywalled. I've only seen them quoted inside AUTOSAR.

Most of the other standards this repo draws on have dropped it:

- Power of 10, rule 1: "this rule does not require that all functions have a single point of return".
- AUTOSAR C++14 rejects MISRA C++:2008 6-6-5 and JSF AV 113 (Release 19-03 text, pp.410 and 442). Table C.2 (p.508) says the only reason for single exit is releasing resources on an early return, RAII already covers that, and single exit "is considered to decrease code readability".
- MISRA C++:2023 has no single-exit rule.
- MISRA C went from required (2004, 14.7) to advisory (2012, 15.5) to disapplied for C itself (2025, per vendor summaries).
- MISRA C:2025 Addendum 6 marks 15.5 disapplied for Rust.
- C++ Core Guidelines NR.2: "Don't insist on having only a single return-statement in a function."

The MISRA C++:2023 and MISRA C history come from vendor summaries and a published rule list, not the standards themselves.

TypeScript has `finally` and `using`, so the cleanup argument doesn't carry over. The readability argument is what `cyclomatic-complexity` and `cognitive-complexity` are for. And guard clauses are how this repo is written.

## Decision

No single-exit rule in the plugin and nothing in the configs. The config README has a `no-restricted-syntax` entry for anyone who has to follow it. It flags every `return` that isn't the last statement of its function body. JSF AV 113 stays in the applicability table as not enforced.

## Alternatives

- Build a rule and ship it off. The first version of this ADR chose that, and the rule never got written. Rejected: a rule I'd never turn on still needs tests, docs and upkeep, and core ESLint does it with one selector.
- Point at `eslint-plugin-max-return-statements-per-function` set to 1. Rejected: last published in 2022, its peer range stops at ESLint 8 so `npm install` fails without `--legacy-peer-deps`, and it counts returns without checking the one left is at the end.
- Turn it on by default. Rejected for everything in Context.

## Consequences

- The selector is a proxy. `throw` isn't counted as an exit.
- Anyone with their own `no-restricted-syntax` entries has to put this one in the same list. A later config block replaces the rule's options, it doesn't merge them.
- If a standard this repo cites brings single exit back for languages with scoped cleanup, this gets revisited.
