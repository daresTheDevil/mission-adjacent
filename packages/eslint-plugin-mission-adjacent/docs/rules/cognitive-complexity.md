# cognitive-complexity

Not from a safety standard. None of them define this. The method is G. Ann Campbell's [Cognitive Complexity](https://www.sonarsource.com/docs/CognitiveComplexity.pdf) (SonarSource, rule S3776) and the default of 15 is Sonar's. The message says so every time it fires.

It's here because cyclomatic complexity punishes the wrong code. On the fixtures in `tests/fixtures/complexity.ts`, a flat run of field defaults scores cyclomatic 21 and a deeply nested mess scores 18. Cognitive scores the same two at 10 and 50.

## Scoring

- `if`, loops, `switch`, `catch`, ternary: +1, plus 1 for each level of nesting.
- `else` and `else if`: +1 flat.
- A run of the same logical operator: +1 for the run. `a && b && c` is 1. `a && b || c` is 2.
- A nested function: nothing, but its body is one level deeper.
- `break label` or `continue label`: +1 flat.
- A function that calls itself by name: +1, once.

That's Campbell's paper (version 1.7, August 2023), and the tests hold the rule to the paper's own worked examples.

## Options

| Option | Default | What it does |
|---|---|---|
| `max` | `15` | Highest score allowed |

There's no standard behind 15, so there's no floor either. Pick what your code can live with.

## What it can't do

- It measures shape. A flat function that does eleven unrelated things scores low.
- Campbell also charges recursion through other functions, and `this.method()` calling itself. This only sees a function calling its own name.
