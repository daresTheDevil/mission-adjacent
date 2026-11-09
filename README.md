<p align="center">
  <img src=".github/banner.png" alt="mission-adjacent: it's probably fine" width="100%">
</p>

# mission-adjacent

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](package.json)

ESLint rules and a config that push TypeScript as close to safety-critical coding
standards as the tooling allows.

Near mission-critical, and not claiming to be it. The rules that fly Mars
landers, minus the part where it has to land.

---

> ## Not for safety-critical use
>
> **This is not certified, validated, or fit for safety-critical, life-critical
> or mission-critical use.** Don't use it where a failure can hurt someone. If you
> need real certification, you need DO-178C, ISO 26262 or IEC 62304 tooling and an
> auditor, not an ESLint preset.
>
> It conforms to no standard and certifies nothing. It's provided as-is, with no
> warranty of any kind.

---

## The idea

A lint rule gives the same answer every run. A person reviewing code doesn't. So
every check goes as high up this ladder as it fits, and review gets only what no
tool here can decide:

| Rung | Who decides | Same answer every run? |
|---|---|---|
| Type system | `tsc` | yes, and it's a proof |
| Lint | ESLint | yes |
| Property tests | fast-check and Vitest | yes, if you pin the seed |
| Static analysis | dependency-cruiser | yes |
| Review | a person | no |

Some checks catch the obvious cases of a problem and can't prove it's absent.
Those are labeled proxies, everywhere they appear.

`typescript-eslint` already covers most of the hygiene. The plugin adds rules it
doesn't have. A couple exist elsewhere in other forms, and each rule's doc says
where. The config layers them on `typescript-eslint`'s strictest preset.

The reasoning is in [`docs/design.md`](docs/design.md). The decisions, with what
I rejected, are in [`docs/adr/`](docs/adr/).

## Install

Not on npm yet. Everything below is how it will work once it is.

```sh
# once published:
pnpm add -D eslint-config-mission-adjacent eslint typescript-eslint typescript
```

Needs `eslint` 9 or 10, `typescript` >=5.4.0 <6.1.0, Node 22 or later.

TypeScript 7.0 has no compiler API, and typescript-eslint's parser needs one for
every rule, typed or not. typescript-eslint
[can't support TypeScript 7](https://github.com/typescript-eslint/typescript-eslint/issues/12518)
until it has one. TypeScript plans that for 7.1. Until then, install TypeScript 6
under the name `typescript`:

```json
"devDependencies": {
  "typescript": "npm:@typescript/typescript6@^6.0.2"
}
```

That package's compiler is called `tsc6`. To keep TypeScript 7's `tsc` as well,
install it under another name, like `"@typescript/native": "npm:typescript@^7.0.2"`.

## Usage

Flat config (`eslint.config.js`). Five exports.

The default is ESLint's recommended rules, `typescript-eslint`'s
`strict-type-checked`, a short list of core rules, `switch-exhaustiveness-check`
(which no preset turns on), `prefer-nullish-coalescing` (taken from the stylistic
preset on its own) and every rule in the plugin. It needs type information, so
point it at your tsconfig:

```js
import missionAdjacent from 'eslint-config-mission-adjacent';

export default [
  ...missionAdjacent,
  {
    languageOptions: { parserOptions: { projectService: true } },
  },
];
```

`spine` is the five plugin rules that work on syntax alone, with their own
parser setup. No tsconfig needed. Start here to try it on an existing repo before
wiring up typed linting:

```js
import { spine } from 'eslint-config-mission-adjacent';

export default spine;
```

`loud` is stricter rules, like `no-magic-numbers` and
`strict-boolean-expressions`, that will report thousands of things on old code.
Spread it after the default.

The default only touches JavaScript and TypeScript files. `vue` gives `.vue`
files the same rules and leaves the parser to your Vue setup. It needs
`vue-eslint-parser` 10.4.0 or later. Older ones report every binding only the
template reads.

`untyped` turns off every rule that needs types. Use it on files no tsconfig
includes, or the type-aware rules crash on them. It has no `files` of its own:

```js
import { defineConfig } from 'eslint/config';
import missionAdjacent, { untyped, vue } from 'eslint-config-mission-adjacent';

export default defineConfig(
  missionAdjacent,
  vue,
  { languageOptions: { parserOptions: { projectService: true } } },
  { files: ['tests/**', 'scripts/**'], extends: [untyped] },
);
```

Put your own rule overrides after all of it. Whatever comes last wins.
On code that already exists, read [`docs/adopting.md`](docs/adopting.md) first.
It covers freezing what's there with bulk suppressions and stopping the count
from growing.

## The rules

Seven rules in `eslint-plugin-mission-adjacent`. Each has a doc in
[`packages/eslint-plugin-mission-adjacent/docs/rules/`](packages/eslint-plugin-mission-adjacent/docs/rules/).

| Rule | Comes from | In | What it flags |
|---|---|---|---|
| `require-assertion-density` | Power of 10 rule 5 | spine | Functions with fewer assertions than the minimum. Power of 10 asks for an average of two. This asks it of every function over a few statements. Off in test files. |
| `bounded-loops` | Power of 10 rule 2 | spine | `while (true)` and `for (;;)` with no `break`, `return` or `throw` that leaves the loop. A proxy: it catches the obvious cases, it can't prove a bound. |
| `no-unbounded-recursion` | Power of 10 rule 1, JSF AV 119, AUTOSAR A7-5-2 | spine | A function, arrow included, that calls itself with no guard before the call. A proxy for unbounded stack. |
| `cyclomatic-complexity` | JSF AV 3, NASA SWE-220, NIST SP 500-235, McCabe | spine | McCabe complexity over the limit, counted exactly like ESLint's core `complexity`. |
| `cognitive-complexity` | Campbell, not a safety standard | spine | Nesting-weighted complexity over Sonar's 15. |
| `must-use-result` | JSF AV 115, AUTOSAR A0-1-2, Power of 10 rule 7 | default | A dropped `Result`. `void` says you meant it. |
| `require-using` | AUTOSAR A18-5-2, JPL D-60411 rule 9, stretched | default | A disposable local that nothing releases or hands on. `using` releases it. |

The last two need type information.

### Why two complexity rules

`cyclomatic-complexity` defaults to 20, JSF AV 3's number. The other values on
the menu each have a source: 10 (McCabe, and NIST SP 500-235), 15 (NASA NPR
7150.2D, SWE-220), 20 (JSF). Set your own below 10 and the message stops citing
anyone.

Plain cyclomatic complexity counts every `||`, `??` and `?:` as a branch. A flat
run of field defaults scores high and reads fine. On the shared test fixtures the
flat run scores 21 and a deeply nested function scores 18... the readable one
looks worse. Cognitive complexity turns that around: runs of the same operator
count once and nesting compounds, so the flat run drops to 10 and the nested one
climbs to 50.

Cognitive complexity isn't from any safety standard. The number is Sonar's, and
the message says so. [ADR 0008](docs/adr/0008-rules-that-cite-a-standard-and-rules-that-dont.md)
covers the split between rules that cite a standard and rules that don't.

## Where the rules come from

Every rule here traces to a safety-critical coding standard, or says it doesn't.
I only draw on standards that are free to read, and I claim conformance to none
of them.
[`docs/applicability.md`](docs/applicability.md) goes rule by rule: page number,
whether it applies to TypeScript, and what here enforces it. CI fails if that
table names a rule that's off.

- [Power of 10](https://spinroot.com/gerard/pdf/P10.pdf) (Holzmann, IEEE
  Computer 39(6), June 2006). Ten rules for safety-critical code from NASA/JPL's
  Laboratory for Reliable Software. Six pages. The most readable thing here.
- [JSF AV C++](https://stroustrup.com/JSF-AV-rules.pdf) (Lockheed Martin,
  Doc. 2RDU00001 Rev C, 2005). The C++ standard for the F-35's avionics.
  Stroustrup hosts the free copy.
- [AUTOSAR C++14](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf).
  C++ rules for cars. The file sits under AUTOSAR's R22-11 folder, but the text
  is Release 19-03 and marks itself obsolete. Rule IDs here come from that text.
- [NUREG/CR-6463](https://www.nrc.gov/reading-rm/doc-collections/nuregs/contract/cr6463/index.html)
  (US Nuclear Regulatory Commission). Review guidelines for the languages used in
  nuclear plant safety systems.
- [JPL D-60411](https://web.archive.org/web/2023/https://lars-lab.jpl.nasa.gov/JPL_Coding_Standard_C.pdf),
  JPL's C coding standard.
- [NASA NPR 7150.2D](https://swehb.nasa.gov/display/SWEHBVD), NASA's software
  engineering requirements. The source for the complexity limit of 15 and for
  MC/DC (modified condition/decision coverage) on safety-critical code.
- [NIST SP 500-235](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication500-235.pdf)
  (Watson and McCabe, 1996), structured testing, and McCabe's
  [A Complexity Measure](https://doi.org/10.1109/TSE.1976.233837) (IEEE TSE, 1976).
  Where cyclomatic complexity and its limit of 10 come from.
- [Cognitive Complexity](https://www.sonarsource.com/docs/CognitiveComplexity.pdf)
  (G. Ann Campbell, SonarSource). Not a safety standard. The method behind
  `cognitive-complexity`.

The standards overlap because they copied each other. AUTOSAR calls itself an
"add-on on MISRA", and JPL D-60411 names MISRA-C and Power of 10 as its two main
influences.

MISRA is sold, not free, so it's never quoted or linked here. Where a MISRA rule comes up, it's by number only.

The wording in this repo is mine. No standard's text is reproduced.

### Further reading

These didn't feed the rules. They're good free companions:

- [SEI CERT C](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/)
  (Carnegie Mellon SEI). Rule by rule, security first. Covers ground the safety
  standards skip.
- [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines)
  (Stroustrup and Sutter). A living document the others cross-reference.

## Why review is still a rung

No tool proves properties of TypeScript code the way Polyspace or Astrée prove
whole classes of bugs can't happen in C, and there probably can't be one. The
deep properties, like "this loop ends" or "this cache stays bounded", are left
for review. The rungs above it exist to keep that pile small.
[`docs/design.md`](docs/design.md) has the long version.

## Packages

| Package | Published | What |
|---|---|---|
| [`eslint-plugin-mission-adjacent`](packages/eslint-plugin-mission-adjacent) | yes, once it's on npm | the rules |
| [`eslint-config-mission-adjacent`](packages/eslint-config-mission-adjacent) | yes, once it's on npm | the config |
| `packages/harness` | never | this repo's own checks: the applicability table, the suppression-growth check, and sample code each rule should catch |

## Not built yet

`no-unbounded-collection-growth`: flag `Map.set`, `push` and
`addEventListener` with nothing that evicts or removes. A proxy. After that, a
property-test helper for the loop bounds `bounded-loops` can't see.

## License

MIT. See [LICENSE](LICENSE). The warranty disclaimer in the license and the
notice above both apply.
