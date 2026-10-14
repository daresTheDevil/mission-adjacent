# 0009. Which core ESLint rules the config turns on

Date: 2026-10-14
Status: accepted
Enforceability: static-lint

## Context

`typescript-eslint`'s presets don't include ESLint's own recommended set. Without it, `no-empty`, `no-fallthrough` and `no-unreachable` are all off. Beyond that, some ideas from the standards already exist as core ESLint rules and only need turning on.

Every rule the config turns on needs a reason. A rule with no source is noise someone has to argue with later.

## Decision

The default export includes `js.configs.recommended`, and these:

| Rule | Setting | Source |
|---|---|---|
| `eqeqeq` | `always` | JSF AV 180, no implicit conversion that loses information. Mapping `==` to it is mine. |
| `no-implicit-coercion` | on | Same. |
| `no-eval`, `no-new-func` | on | Power of 10 rule 8 limits the preprocessor. `eval` is the closest thing JavaScript has. That mapping is mine. |
| `no-labels` | on | JSF AV 188, labels only in a `switch`. JavaScript's `switch` has no labels, so none. AV 189 allows a `goto` out of nested loops. This doesn't. Pull the loops into a function and return. |
| `no-param-reassign` | on | NUREG/CR-6463 2.4.3.2, a variable has one purpose. |
| `max-lines-per-function` | 60, blank lines and comments skipped | Power of 10 rule 4, about one printed page. Off in test files, where a `describe` is a function. |
| `max-params` | 7 | JSF AV 110. |

`loud` adds `@typescript-eslint/no-magic-numbers` (JSF AV 151) and `@typescript-eslint/init-declarations` (JSF AV 142), along with three `typescript-eslint` rules that are mine: `strict-boolean-expressions` with numbers, strings and nullable objects refused, `no-unsafe-type-assertion` and `prefer-readonly-parameter-types`.

Not turned on:

- Core `complexity`. `cyclomatic-complexity` counts the same thing and cites a source ([0008](0008-rules-that-cite-a-standard-and-rules-that-dont.md)).
- `max-depth`. `cognitive-complexity` already charges for nesting, and two rules on the same thing means two messages for one problem.
- A single-exit rule ([0006](0006-single-exit-not-built.md)).

Each row in `docs/applicability.md` that names one of these is checked against what ESLint resolves for the export, so this table and the config can't drift apart without CI failing.

## Alternatives

- Turn on everything core has that sounds related. Rejected. Every rule without a reason is one someone disables in anger, and then the rest of the config looks optional too.
- Leave core alone and rely on `typescript-eslint`. Rejected. Its presets turn off core rules it replaces and don't turn on the rest.

## Consequences

- Each core rule here traces to a standard, or says the mapping is mine.
- Adding a core rule means adding a row here and, if a standard backs it, a row in `docs/applicability.json`.
