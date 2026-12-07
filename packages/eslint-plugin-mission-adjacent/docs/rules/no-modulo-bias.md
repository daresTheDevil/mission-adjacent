# no-modulo-bias

Gaming layer only. Off unless the repo spreads `gaming` from the config.

Flags `%` and multiply-and-floor on random bits. Scaling 32 random bits into 0 to 99 with `bits % 100` makes the low numbers come up a little more often, because 2^32 isn't a multiple of 100. The standards want scaling unbiased:

- [25 CFR 547](https://www.ecfr.gov/current/title-25/chapter-III/subchapter-H/part-547) §547.14(f)(4): "A scaling algorithm is considered to be unbiased if the measured bias is no greater than 1 in 50 million."
- 25 CFR 547.14(f)(2): the scaler "may discard numbers that do not map uniformly onto the required range but must use the first number in sequence that does map correctly to the range".
- [GLI-19 v4.0](https://gaminglabs.com/wp-content/uploads/2026/11/GLI-19-v4.0-Standards-for-Interactive-Gaming-Systems.pdf) §5.2.3(a), p.37: "All scaling, shuffling, and mapping algorithms used shall be unbiased."

None of them names modulo bias. 547.14(f)(2) describes rejection sampling, which is the fix. `crypto.randomInt` does that, and Node documents it as avoiding modulo bias. Its range has to be under 2^48.

It's a proxy.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
import { randomBytes } from 'node:crypto';

const a = crypto.getRandomValues(new Uint32Array(1))[0] % n;
const b = randomBytes(4).readUInt32BE(0) % n;

function draw(n: number): number {
  const bits = randomBytes(4).readUInt32LE(0);
  return Math.floor((bits / 2 ** 32) * n);
}
```

</td>
<td>

```ts
import { randomInt } from 'node:crypto';

const roll = randomInt(n);
const odd = i % 2;
```

</td>
</tr>
</table>

## What counts as random bits

- `getRandomValues(...)` or `randomBytes(...)`, called bare or as a method, then indexed (`out[0]`) or read with a `readUInt*` or `readBigUInt64*` method.
- A `const` in the same function set from one of those, including `const [bits] = getRandomValues(...)`.
- A `const` array the same function fills in place, MDN's way: `const a = new Uint32Array(1); crypto.getRandomValues(a);`, then `a[0]`.
- Any arithmetic on those, like `(bits >>> 0) % n`.

`% n` passes when `n` is a literal power of two up to 256. That divides a byte's range, so it divides every range here, and the result is exact. `randomBytes(1)[0] % 2` is a fair coin.

Multiply-and-floor means `Math.floor` around arithmetic with a `*` in it. `Math.floor(bits / 2)` passes, since halving keeps every result equally likely.

## Options

None.

## What it can't do

- Bits passed into a function, held in a `let`, or held in a `const` from an outer function get past it.
- Bias built any other way gets past it, like `Math.round`, `| 0`, or a lookup table with a length that doesn't divide the range.
- It's stricter than 547 on 64-bit inputs. My arithmetic, not any source's: `x % n` over k uniform bits is biased by about n / 2^k, so 64 bits passes 547's 1 in 50 million for any range a game uses. It flags them anyway. Use `randomInt` and the question goes away.
