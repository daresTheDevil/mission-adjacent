# 0004. The config layers strict-type-checked and adds only what's missing

Date: 2026-06-03
Updated: 2026-10-14. 2026-12-07: `require-disable-reason` makes six syntax-only rules, and `vue`, `untyped` and `gaming` make six exports.
Status: accepted
Enforceability: static-lint

## Context

The safety-critical standards, translated to TypeScript, look like a lot of rules. Most of them already exist. `typescript-eslint` ships `no-explicit-any`, the `no-unsafe-*` family, `no-floating-promises` and the rest. Writing those again would mean maintaining a worse copy.

What's left after subtracting `typescript-eslint` is small: rules it doesn't have, some core ESLint rules its presets don't turn on, one check that sits in no preset, and one that sits in a preset I don't want.

## Decision

The default export is `js.configs.recommended`, then `tseslint.configs.strictTypeChecked`, then:

- The plugin's rules. Five work on syntax alone (`require-assertion-density`, `bounded-loops`, `no-unbounded-recursion`, `cyclomatic-complexity`, `cognitive-complexity`). Two need types (`must-use-result`, `require-using`).
- `@typescript-eslint/switch-exhaustiveness-check`, turned on by hand. It's in no preset, not even `strict-type-checked`, and it's the compiler proving every union member is handled.
- `@typescript-eslint/prefer-nullish-coalescing`, turned on by hand. It lives in the stylistic preset. That's the one rule from stylistic, not all of it.
- A short list of core rules, each with a source. That list is [0009](0009-core-rules-the-config-turns-on.md).

Three exports:

- `default`: all of the above. Needs type information.
- `spine`: the five syntax-only rules, with its own file pattern and parser, so it works alone with no tsconfig.
- `loud`: stricter rules that report thousands of things on old code. Spread after the default, adopted behind bulk suppressions (`docs/adopting.md`).

A tsconfig preset ships alongside (`eslint-config-mission-adjacent/tsconfig`), for what the compiler can check itself.

## Alternatives

- Write the hygiene rules again. Rejected. `typescript-eslint` did it and maintains it.
- Pull in all of the stylistic preset to get `prefer-nullish-coalescing`. Rejected. Its formatting rules fight how I write.
- Assume `switch-exhaustiveness-check` comes with `strict`. It doesn't, in typescript-eslint 8. That's why it's turned on by hand.

## Consequences

- What's new here is the plugin. The rest is `typescript-eslint` and ESLint configured carefully. That's worth having, and it isn't novel.
- What sits in which preset has moved before. The facts above were checked against typescript-eslint 8.60.1. Check again when it moves.
- `spine` lowers the bar. Someone can try the plugin on a repo before setting up typed linting.
- A rule written with `typescript-eslint`'s `RuleCreator` doesn't type-check inside core's `defineConfig()`. Types only. The config casts the plugin once, in `index.js`.
