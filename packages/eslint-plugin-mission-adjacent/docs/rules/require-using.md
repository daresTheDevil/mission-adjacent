# require-using

AUTOSAR A18-5-2 bans naked `new` and `delete` so that memory always has an owner that frees it. JPL D-60411 rule 9 wants the unlock in the same function as the lock. Stretching that to every resource is my step, not theirs, and in TypeScript the owner is `using`.

This flags a local `const` or `let` holding something disposable (its type is assignable to the global `Disposable` or `AsyncDisposable`) when the function made it, with a call, `new` or a literal, and neither releases it nor hands it to anyone else. A value read from a property or another variable is borrowed, and whoever made it releases it. `any` and `never` don't count, since they're assignable to everything.

Needs type information, TypeScript 5.4 or later, and `esnext.disposable` (or a lib that includes it) in the tsconfig. Without that lib there's no `Disposable` to check against, and the rule reports nothing at all.

<!-- check-setup
interface Handle extends Disposable {
  readLine(): string;
}
declare function open(path: string): Handle;
declare const CONFIG_PATH: string;
-->

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
function firstLine(path: string): string {
  const file = open(path);
  return file.readLine();
}
```

</td>
<td>

```ts
function firstLine(path: string): string {
  using file = open(path);
  return file.readLine();
}

function openConfig(): Handle {
  const file = open(CONFIG_PATH);
  return file;
}
```

</td>
</tr>
</table>

If `readLine` throws, nothing closes the file. If it doesn't throw, nothing closes the file either.

## Handing it on

Any of these and the rule assumes the next owner deals with it:

- returned or yielded, including through `as`, `!`, `await`, a branch of `?:`, or `??`
- passed as an argument, or as a JSX prop, `<Viewer h={h} />`
- assigned somewhere, or put in an object or array
- captured by a closure
- released by hand with `x[Symbol.dispose]()`

A `close()` in a `finally` still gets flagged, with its own message. It works until someone adds a path that skips it. `using` can't be skipped.

That's generous. It keeps the noise down.

Module-level declarations are left alone. A pool that lives as long as the process is not a leak. Module level means not inside any function, so a loop, a block, a namespace or a class `static {}` at the top of a file counts too.

## Options

| Option | Default | What it does |
|---|---|---|
| `ignore` | `[]` | More type names to leave alone even though they're disposable. Subclasses match too. |

## Node

Some of Node's own types are disposable and are always left alone:

| Type | Why |
|---|---|
| `Timeout`, `Immediate`, `Server`, `Socket`, `ChildProcess`, `Worker` | Meant to keep running after the function that starts them returns. `using` on a server or a timer closes it right then. |
| `Readable`, `Writable` | Disposing a stream destroys it. A write stream loses whatever hasn't flushed, and Node's docs say to call `end()` instead. Streams close themselves when they end or fail. |
| `Interface` (readline) | Usually set up with `rl.on(...)` and left running. It closes when its input ends. |

These only match types that `@types/node` declares, plus anything that extends them. A disposable `Server` of your own still gets flagged. File handles, `Dir`, `DatabaseSync` and temp dirs aren't on the list, because those are the leaks this rule is for.

## What it can't do

It doesn't follow the handle after it's handed on. Pass it to a function that drops it and the leak is still there.

It can't tell a call that makes a resource from one that lends you a shared one. `const conn = pool.primary()` gets flagged. Disable the line, or add the type to `ignore`.

A stream you open and never read is a leak, and this doesn't see it.

Destructuring is skipped. `const [h] = [open('a')]` never gets checked, because only a plain name is.
