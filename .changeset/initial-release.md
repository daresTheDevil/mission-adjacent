---
'eslint-plugin-mission-adjacent': minor
'eslint-config-mission-adjacent': minor
---

First release.

The plugin has seven rules. Five work on syntax alone: `require-assertion-density`, `bounded-loops`, `no-unbounded-recursion`, `cyclomatic-complexity` and `cognitive-complexity`. Two need type information: `must-use-result` and `require-using`.

The config has three exports. The default is ESLint recommended, `typescript-eslint` strict-type-checked, a short list of core rules and every plugin rule. `spine` is the five syntax-only rules and works without a tsconfig. `loud` is stricter rules meant to go in behind bulk suppressions. A strict tsconfig ships as `eslint-config-mission-adjacent/tsconfig`.

Not certified or fit for safety-critical use.
