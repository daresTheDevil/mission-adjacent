# require-assertion-density

Power of 10 rule 5 asks for an average of at least two assertions per function. This asks it of every function over a few statements, which is stricter, because an average can't be checked one function at a time.

Off for test files in the shipped config. In a test the test is the check.

This counts them. It can't tell whether they assert anything worth asserting. That part is still review.

Two things count as an assertion:

- a call to a name in `assertionNames`
- a guard clause that throws, `if (cond) throw ...`

The second is there because that's how preconditions get written in TypeScript.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
function payout(bet: number, odds: number): number {
  const gross = bet * odds;
  const tax = gross * TAX_RATE;
  return gross - tax;
}
```

</td>
<td>

```ts
function payout(bet: number, odds: number): number {
  if (bet <= 0) throw new RangeError('bet must be positive');
  if (odds < 1) throw new RangeError('odds must be at least 1');
  const gross = bet * odds;
  return gross - gross * TAX_RATE;
}
```

</td>
</tr>
</table>

## Options

| Option | Default | What it does |
|---|---|---|
| `minAssertions` | `2` | Assertions a function needs. 2 is the Power of 10 number |
| `minStatements` | `3` | Functions with fewer statements are skipped. This number is mine |
| `assertionNames` | `['assert', 'assert.ok', 'assertNever', 'invariant']` | Callee names that count. A member call matches on the full path |
| `countThrowGuards` | `true` | Count `if (cond) throw ...` |

## What it can't do

It will pass a function with `assert(true)` in it twice. If people start writing that, the rule isn't the problem.
