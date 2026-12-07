# no-unbounded-recursion

Power of 10 rule 1 and AUTOSAR A7-5-2 ban recursion outright, direct or indirect. JSF AV 119 bans it too, unless you can prove the stack holds the deepest call.

I don't ban it. Recursion with a base case is ordinary TypeScript. This flags a function that calls itself before any `if`, `switch`, `throw` or plain `return` in its body, which is what recursion with no base case looks like. `return n * f(n - 1)` with nothing before it counts as unguarded. A self-call on the right of `&&`, `||` or `??` (or `&&=`, `||=`, `??=`) or in a branch of `?:` counts as guarded, and so does one after a loop or block with a guard inside. The name is the function's own or the variable it's assigned to, so arrow functions count. A parameter that shadows that name is a different variable, and calling it isn't recursion.

An async function that calls itself after an `await`, like a polling loop, gets flagged too. The stack survives. The loop still never ends.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
function walk(node: TreeNode): void {
  walk(node.next);
}

const factorial = (n: number): number => n * factorial(n - 1);
```

</td>
<td>

```ts
function walk(node: TreeNode | null): void {
  if (node === null) return;
  walk(node.next);
}
```

</td>
</tr>
</table>

## What it can't do

A lot.

- A guard that exists but never fires.
- `a` calling `b` calling `a`. The three sources all say "directly or indirectly" and this only does the first half.
- `this.foo()` calling itself, and methods in general.
- A self-call inside a nested function or callback, like `xs.map((x) => walk(x))`.
- A self-call inside a loop, block or `try`.

If you want the rule the standards actually wrote, ban recursion in review. This catches the version that blows the stack on the first call.
