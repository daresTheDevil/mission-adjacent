# require-disable-reason

An `eslint-disable` comment, or an inline `/* eslint rule: ... */` config, names the rules it's for and says why after ` -- `. Without that, nobody reviewing can tell what was waved through, or whether it still needs to be.

Not from a standard. It's the TypeScript side of golangci-lint's nolintlint with `require-specific` and `require-explanation`, which both Go configs turn on.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
const report = 'ok';

// eslint-disable-next-line no-console
console.log(report);

// eslint-disable-next-line -- old code
console.log(report);
```

</td>
<td>

```ts
const report = 'ok';

// eslint-disable-next-line no-console -- the CLI prints the report to stdout
console.log(report);
```

</td>
</tr>
</table>

The reason goes after two or more dashes with a space on each side. That's ESLint's own syntax, so the reason shows up wherever ESLint reports the disable.

## Options

None.

## What it can't do

- A blanket `/* eslint-disable */` or `// eslint-disable-line`, with no rule named, hides this rule's report about itself. ESLint applies a disable before any rule's report gets out, so no rule can see past it. A blanket `eslint-disable-next-line` only covers the next line, so it's caught. A list with nothing in it, like `, -- x` or `'' -- x`, names no rule either, because ESLint splits on commas and strips quotes first. This finds the others, empty lists included:

  ```sh
  git grep -nE 'eslint-disable(-line)?[^[:alnum:]@-]*(--.*)?(\*/|$)'
  ```

- It checks that there's a reason, not that it's a good one. `-- fix later` passes. That's for review.
- Comments in a Vue `<template>` aren't seen. Those belong to eslint-plugin-vue.
- `eslint-enable` needs no reason.
