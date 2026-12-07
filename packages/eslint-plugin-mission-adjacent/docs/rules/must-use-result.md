# must-use-result

JSF AV 115: if a function returns error information, test it. AUTOSAR A0-1-2 and Power of 10 rule 7 say the same about any return value.

typescript-eslint already catches a dropped promise. This catches a dropped `Result`: a call, or an awaited call, whose value is one of the types named in `types` and that nothing reads.

Needs type information.

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
declare function save(row: Row): Result<number, Error>;
declare function saveAsync(row: Row): Promise<Result<number, Error>>;

save(row);
await saveAsync(row);
repo?.save(row);
```

</td>
<td>

```ts
const saved = save(row);
if (!saved.ok) throw saved.error;

void save(row);
```

</td>
</tr>
</table>

`void` is how you say you meant to drop it.

A statement can drop a call without being one. These all count: `save(row)!;`, `save(row) as Result<number, Error>;`, `ok ? save(a) : save(b);` (both branches), `ok && save(row);`, `ok || save(row);`, `x ?? save(row);`, every part of `(save(a), save(b));`, and a tagged template like ``sql`delete from t`;``.

## Options

| Option | Default | What it does |
|---|---|---|
| `types` | `['Result']` | Type names that must not be dropped |

## What it can't do

- Matching is by type name. Crude, but it's also how you'd explain the rule to a person. A type called `Result` that isn't one gets flagged. A result type called something else doesn't, until you add its name.
- It only looks at expression statements. `const r = save(row);` with `r` never read is `no-unused-vars`' job.
- An unawaited `saveAsync(row)` is a floating promise. `no-floating-promises` reports that one, and this rule stays out of it.

## Prior art

[eslint-plugin-neverthrow](https://github.com/mdbetancourt/eslint-plugin-neverthrow) has a `must-use-result` rule for neverthrow's `Result`. It only knows that one library, and its last release was 1.1.4 in November 2021. This one works on any type you name.
