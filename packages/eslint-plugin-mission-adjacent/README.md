# eslint-plugin-mission-adjacent

ESLint rules for TypeScript, drawn from safety-critical coding standards (Power
of 10, JSF AV C++, AUTOSAR C++14, JPL D-60411, NASA NPR 7150.2D, NIST SP 500-235).
These are the rules `typescript-eslint` doesn't already have. Two more come from
gaming standards and are opt-in.

> **Not certified, validated, or fit for safety-critical, life-critical or
> mission-critical use.** Don't use it where a failure can hurt someone. It
> conforms to no standard, certifies nothing, and comes with no warranty. If you
> need real certification, you need DO-178C, ISO 26262 or IEC 62304 tooling and
> an auditor, not an ESLint plugin. See the
> [project README](https://github.com/daresTheDevil/mission-adjacent#readme).

## Rules

Each rule has a doc in [`docs/rules/`](docs/rules/) with what it flags, where the
idea comes from, and what it misses.

These six work on syntax alone:

| Rule | Comes from | What it flags |
|---|---|---|
| [`require-assertion-density`](docs/rules/require-assertion-density.md) | Power of 10 rule 5 | Functions over a few statements with fewer than two assertions. A throwing guard clause counts. |
| [`bounded-loops`](docs/rules/bounded-loops.md) | Power of 10 rule 2 | `while (true)`, `do ... while (true)` and `for (;;)` with nothing that leaves the loop. A proxy: it can't prove a bound. |
| [`no-unbounded-recursion`](docs/rules/no-unbounded-recursion.md) | Power of 10 rule 1, JSF AV 119, AUTOSAR A7-5-2 | A function or arrow that calls itself before any guard. A proxy for unbounded stack. |
| [`cyclomatic-complexity`](docs/rules/cyclomatic-complexity.md) | JSF AV 3, NASA SWE-220, NIST SP 500-235 | McCabe complexity over the limit, counted exactly like core `complexity`. |
| [`cognitive-complexity`](docs/rules/cognitive-complexity.md) | Campbell, not a safety standard | Nesting-weighted complexity over Sonar's 15. |
| [`require-disable-reason`](docs/rules/require-disable-reason.md) | Mine, like Go's nolintlint | An `eslint-disable` or inline rule config that names no rule or gives no reason after ` -- `. |

These two need type information:

| Rule | Comes from | What it flags |
|---|---|---|
| [`must-use-result`](docs/rules/must-use-result.md) | JSF AV 115, AUTOSAR A0-1-2, Power of 10 rule 7 | A `Result` (or any type you name) that nothing reads. |
| [`require-using`](docs/rules/require-using.md) | AUTOSAR A18-5-2, JPL D-60411 rule 9, stretched | A disposable local that nothing releases or hands on. |

These two are for the gaming layer, and only the config's `gaming` export turns them on:

| Rule | Comes from | What it flags |
|---|---|---|
| [`no-weak-random`](docs/rules/no-weak-random.md) | GLI-19 §5.3.1, NV TS1 §1.400(2)(b), 25 CFR 547.14(c)(1) | Reading `Math.random`. A proxy: it can't tell outcome code from UI code. |
| [`no-modulo-bias`](docs/rules/no-modulo-bias.md) | 25 CFR 547.14(f)(2), (f)(4), GLI-19 §5.2.3(a) | `%` and multiply-and-floor on random bits. A proxy: bits passed through a function get past it. |

## Complexity limits

`cyclomatic-complexity` takes a `max`. The default is 20, from JSF AV 3. 10 is
McCabe's and NIST's, and 15 is NASA's (SWE-220). Below 10 the message stops
citing anyone, because nobody asks for that.

`cognitive-complexity` is there because plain cyclomatic complexity counts every
`||`, `??` and `?:`. A flat run of field defaults scores higher than real
nesting. Its default of 15 is Sonar's, and the message says so.

## Install

Not on npm. `install.sh` from a
[release](https://github.com/daresTheDevil/mission-adjacent/releases) copies the
packed plugin and config into your repo. See the
[project README](https://github.com/daresTheDevil/mission-adjacent#install).

You want [`eslint-config-mission-adjacent`](../eslint-config-mission-adjacent)
too. It turns these on and sets up the parser.

Needs `eslint` 8.57 to 10.x and `typescript` >=5.4.0 <6.1.0.

## License

MIT. The warranty disclaimer in the license and the notice above both apply.
