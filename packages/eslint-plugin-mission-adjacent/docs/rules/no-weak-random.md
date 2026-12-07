# no-weak-random

Gaming layer only. Off unless the repo spreads `gaming` from the config.

Flags reading `Math.random`. It makes no promise about its algorithm, and the gaming standards want the RNG behind an outcome to be cryptographically strong:

- [GLI-19 v4.0](https://gaminglabs.com/wp-content/uploads/2026/11/GLI-19-v4.0-Standards-for-Interactive-Gaming-Systems.pdf) §5.3.1, p.38: "The RNG used in the exclusive determination of game outcomes in a Gaming Platform shall be cryptographically strong or provide a comparable or greater level of unpredictability".
- [Nevada Technical Standard 1](https://gaming.nv.gov/siteassets/content/regs/technical-standard-1.pdf) §1.400(2)(b), p.15, for devices approved on or after 2027-01-01: "Make use of a CSPRNG".
- [25 CFR 547](https://www.ecfr.gov/current/title-25/chapter-III/subchapter-H/part-547) §547.14(c)(1): "It must not be feasible to predict future outputs of an RNG, even if the algorithm and the past sequence of outputs are known."

It's a proxy.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
const stop = Math.floor(Math.random() * stops);
const pick = Math['random'];
const { random } = Math;
```

</td>
<td>

```ts
import { randomInt } from 'node:crypto';

const stop = randomInt(stops);
crypto.getRandomValues(new Uint32Array(1));
```

</td>
</tr>
</table>

## Options

None.

## What it can't do

- It can't tell outcome code from UI code. GLI-19 says a weak RNG is fine for anything that doesn't decide an outcome, like a shuffle animation. Disable the line and say so.
- `Math` reached through an alias passes: `const m = Math; m.random()`, and `globalThis.Math.random()`.
- A computed key it can't read, like `Math[key]`, passes.
- Third-party PRNGs pass. So does a seeded generator you wrote yourself.
- A local or a parameter named `Math` isn't the global one, so it passes.
- `Math.random()` in a Vue `<template>` isn't seen. Only the `<script>` block is. Move the roll into the script, where it belongs anyway.
