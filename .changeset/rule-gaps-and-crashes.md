---
'eslint-plugin-mission-adjacent': patch
'eslint-config-mission-adjacent': patch
---

- `require-using` no longer crashes ESLint 10 on a disposable in a block at the top of a file. Loops, blocks, a namespace and a class `static {}` at module level are left alone, like the rest of the module. Passing the value as a JSX prop counts as handing it on.
- `cyclomatic-complexity` no longer overflows the stack on a huge array literal.
- `bounded-loops` no longer overflows the stack on a loop with a huge body.
- `no-modulo-bias` catches an array filled in place by `getRandomValues(a)`, and lets `% 2` up to `% 256` through, since a power of two that small divides the range.
- `must-use-result` catches a dropped `Result` behind `!`, `as`, `satisfies`, `?:`, `&&`, `||`, `??`, a comma, or in a tagged template.
- `no-weak-random` catches `Math` as a default value, `function f({ random } = Math)`.
- `no-unbounded-recursion` catches a function assigned to an existing variable, `later = () => later()`.
- `cognitive-complexity` counts that assigned self-call as recursion too.
