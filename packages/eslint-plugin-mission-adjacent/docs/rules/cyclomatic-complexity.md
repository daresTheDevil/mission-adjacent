# cyclomatic-complexity

JSF AV 3: cyclomatic complexity of 20 or less. McCabe's own number was 10. NIST SP 500-235 says 10, or 15 with a written reason. NASA NPR 7150.2D (SWE-220) caps safety-critical code at 15. The default here is 20.

Counts exactly what ESLint's core `complexity` rule counts, and a test runs both over the same code to keep it that way. Start at 1, add 1 for each `if`, `case`, loop, `catch`, ternary, `&&` / `||` / `??`, `&&=` / `||=` / `??=`, default value and `?.`. Nested functions, class field initializers and static blocks are scored on their own.

## Options

| Option | Default | What it does |
|---|---|---|
| `max` | `20` | Highest complexity allowed |

Set `max` below 10 and the message stops citing a standard, because no standard asks for that. The number is then yours and the message says so.

## Known problem

A function that defaults forty fields with `a || b || ''` scores over 80 and is perfectly readable. Plain cyclomatic complexity can't tell that from real nesting. [cognitive-complexity](cognitive-complexity.md) exists because of this. Run both.

JSF AV also lets a large dispatch `switch` through. This rule doesn't know which switches those are, so disable the line for that case and nothing else.

## Why not ESLint's `complexity`

Core counts the same nodes, but its message can't name where the number came from. This one names the standard the number came from, and stops naming it below 10, where no standard goes.
