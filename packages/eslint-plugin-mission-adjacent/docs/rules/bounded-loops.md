# bounded-loops

Power of 10 rule 2: every loop has a fixed upper bound.

ESLint can't prove a loop terminates. Nothing that only reads syntax can. So this flags the one shape that is infinite on its face: `while (true)`, `do ... while (true)` or `for (;;)` with no `break`, `return` or `throw` in the body.

It's a proxy.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
while (true) {
  poll();
}
```

</td>
<td>

```ts
while (true) {
  if (done()) break;
  poll();
}

for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
  poll();
}
```

</td>
</tr>
</table>

## Options

None.

## What it can't do

- Any loop with a real condition passes, whether or not the condition ever goes false.
- A bare `break` inside a `switch` or an inner loop doesn't count, because it only leaves that. `break outer` aimed at this loop or past it does. A `return` or `throw` counts from anywhere except a nested function.
- `while (1)` is caught. `while (alwaysTrue)` is not.

If a loop is meant to run forever, disable the line and say why.
