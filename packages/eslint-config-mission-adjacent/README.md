# eslint-config-mission-adjacent

ESLint flat config for TypeScript. `typescript-eslint`'s strictest preset, the
checks no preset turns on, and every core rule in
[`eslint-plugin-mission-adjacent`](../eslint-plugin-mission-adjacent). The gaming
rules wait in `gaming`.

> **Not certified, validated, or fit for safety-critical, life-critical or
> mission-critical use.** Don't use it where a failure can hurt someone. It
> conforms to no standard, certifies nothing, and comes with no warranty. If you
> need real certification, you need DO-178C, ISO 26262 or IEC 62304 tooling and
> an auditor, not an ESLint preset. See the
> [project README](https://github.com/daresTheDevil/mission-adjacent#readme).

## Install

Not on npm. `install.sh` from a
[release](https://github.com/daresTheDevil/mission-adjacent/releases) copies the
packed plugin and config into your repo and writes `mission-adjacent.eslint.mjs`,
which is the first example below, plus `loud` at strict. See the
[project README](https://github.com/daresTheDevil/mission-adjacent#install).

## Use

Six exports.

The default needs type information, so point it at your tsconfig:

```js
// eslint.config.js
import config from 'eslint-config-mission-adjacent';

export default [
  ...config,
  {
    languageOptions: { parserOptions: { projectService: true } },
  },
];
```

`must-use-result` and `require-using` only run on TypeScript files. For files no
tsconfig includes, use `untyped` below.

`spine` is the six core plugin rules that work on syntax alone, with their own parser
setup. No tsconfig needed:

```js
import { spine } from 'eslint-config-mission-adjacent';

export default spine;
```

`loud` is stricter rules that report thousands of things on old code. Spread it
after the default. On code that already exists, read
[`docs/adopting.md`](https://github.com/daresTheDevil/mission-adjacent/blob/main/docs/adopting.md)
first.

```js
import config, { loud } from 'eslint-config-mission-adjacent';

export default [
  ...config,
  ...loud,
  {
    languageOptions: { parserOptions: { projectService: true } },
  },
];
```

`vue` gives `.vue` files the default's rules and leaves the parser to your Vue
setup. It needs `vue-eslint-parser` 10.4.0 or later. `untyped` turns off every
rule that needs types. It has no `files`, so wrap it in a block that has some:

```js
import { defineConfig } from 'eslint/config';
import config, { untyped, vue } from 'eslint-config-mission-adjacent';

export default defineConfig(
  config,
  vue,
  { languageOptions: { parserOptions: { projectService: true } } },
  { files: ['tests/**', 'scripts/**', '*.mjs'], extends: [untyped] },
);
```

`gaming` is the gaming layer. It's off unless you spread it after the rest, and
it has no `files`, so it reaches `.vue` too. Today that's
`no-weak-random` and `no-modulo-bias`. See
[ADR 0011](https://github.com/daresTheDevil/mission-adjacent/blob/main/docs/adr/0011-industry-rules-go-in-opt-in-layers.md).

```js
import config, { gaming } from 'eslint-config-mission-adjacent';

export default [
  ...config,
  ...gaming,
  {
    languageOptions: { parserOptions: { projectService: true } },
  },
];
```

## tsconfig

What the compiler can check, it should. `eslint-config-mission-adjacent/tsconfig`
turns on `strict` plus 11 checks it leaves out, like `noUncheckedIndexedAccess`
and `exactOptionalPropertyTypes`. Extend it:

```json
{ "extends": "eslint-config-mission-adjacent/tsconfig" }
```

On an existing codebase, expect `exactOptionalPropertyTypes` alone to keep you busy
for a while.

## Single exit

Not shipped. Guard clauses are fine here, and most of the standards this draws on dropped the rule ([ADR 0006](https://github.com/daresTheDevil/mission-adjacent/blob/main/docs/adr/0006-single-exit-not-built.md)). If you're held to JSF AV 113 or MISRA C 15.5 anyway, core ESLint can do it:

```js
import config from 'eslint-config-mission-adjacent';

export default [
  ...config,
  {
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'ReturnStatement:not(:function > BlockStatement > ReturnStatement:last-child)',
        message: 'Single exit: return only as the last statement of the function.',
      }],
    },
  },
];
```

It flags any `return` that isn't the last statement of its function body, including both returns in an `if`/`else`. Nested functions are checked on their own. It's a proxy: `throw` isn't counted. If you already set `no-restricted-syntax`, add this entry to your list, since a later block replaces the options instead of merging them.

## License

MIT. The warranty disclaimer in the license and the notice above both apply.
