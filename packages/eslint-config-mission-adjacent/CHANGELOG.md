# eslint-config-mission-adjacent

## 0.1.0

### Minor Changes

- edcc0d8: First release. Installed with `install.sh`, not from npm.

  The plugin has seven rules. Five work on syntax alone: `require-assertion-density`, `bounded-loops`, `no-unbounded-recursion`, `cyclomatic-complexity` and `cognitive-complexity`. Two need type information: `must-use-result` and `require-using`.

  The config has five exports. The default is ESLint recommended, `typescript-eslint` strict-type-checked, a short list of core rules and every plugin rule. `spine` is the five syntax-only rules and works without a tsconfig. `loud` is stricter rules meant to go in behind bulk suppressions. `vue` gives `.vue` files the same rules. `untyped` turns off every rule that needs types. A strict tsconfig ships as `eslint-config-mission-adjacent/tsconfig`.

  The release also carries squawk configs for Postgres migrations, baseline and strict.

  Not certified or fit for safety-critical use.

### Patch Changes

- Updated dependencies [edcc0d8]
  - eslint-plugin-mission-adjacent@0.1.0
