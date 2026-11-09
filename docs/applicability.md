# Applicability

<!-- Generated from applicability.json. Edit that, then run `pnpm --filter harness applicability`. -->

Each rule this project cites, what it says, whether it applies to each stack, and what in this repo enforces it there. A row gets one line per stack it has a verdict for. Every row was checked against the source text. The harness fails CI if a row names a rule that is off or missing, or if a plugin rule has no row.

Kind is why the rule exists: `runtime` (the engine gets it wrong or leaves it unspecified), `env` (depends on the engine or platform), `quality`, or `confusion` (people misread it). Check is `exact` when the enforcement proves the property, `proxy` when it catches the obvious cases and nothing else, and `none` when nothing enforces it.

The layout follows MISRA C:2025 Addendum 6 and MISRust, which do this for Rust. There are no MISRA rows, because the MISRA rule text is paid and this project only cites what anyone can read.

## [Power of 10](https://spinroot.com/gerard/pdf/P10.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| P10-1 | p.2, rule 1 | Keep control flow simple. No goto, no setjmp/longjmp, no recursion, direct or indirect. | env, quality | TypeScript | Partly. No goto or setjmp in TS, labels are the only jump left. The recursion ban applies: stack depth is engine-defined and most engines skip tail calls. | `mission-adjacent/no-unbounded-recursion` (spine)<br>`no-labels` (default)<br>tsc: allowUnusedLabels=false | proxy |
| P10-2 | p.2, rule 2 | Every loop has a fixed upper bound a tool can prove statically. Loops meant to run forever must provably never end. | quality | TypeScript | Yes. Loops work the same. Iterators, generators and for await make the bound harder to see. They still need one. | `mission-adjacent/bounded-loops` (spine) | proxy |
| P10-3 | p.2-3, rule 3 | No dynamic memory allocation after initialization. | env | TypeScript | No. Objects, closures, strings and arrays all allocate, and the GC belongs to the engine. Bounded memory has to be measured, not linted. | nothing | none |
| P10-4 | p.3, rule 4 | A function fits on one printed page, one line per statement or declaration. About 60 lines. | quality | TypeScript | Yes. Language-neutral. | `max-lines-per-function` (default, off for test files) | proxy |
| P10-5 | p.3-4, rule 5 | Average at least two side-effect-free Boolean assertions per function, each with an explicit recovery. Trivially true ones don't count. | quality | TypeScript | Yes. Language-neutral. A throwing guard clause is the TS spelling of the source's assert-and-return-error pattern. | `mission-adjacent/require-assertion-density` (spine) | proxy |
| P10-6 | p.4, rule 6 | Declare data objects at the smallest possible scope. | quality, confusion | TypeScript | Yes. let and const are block-scoped. var and mutable module-level state are the gaps. | `no-var` (default, from strictTypeChecked)<br>`prefer-const` (default, from strictTypeChecked) | proxy |
| P10-7 | p.4, rule 7 | Callers check every non-void return value (cast to void to drop one on purpose). Each function checks its own parameters. | runtime, quality | TypeScript | Partly. The return half carries over, and `void expr` is the explicit discard. The parameter half is mostly done by types, except values that came in through any, JSON or a cast. | `mission-adjacent/must-use-result` (default)<br>`@typescript-eslint/no-floating-promises` (default)<br>tsc: strict | proxy |
| P10-8 | p.4-5, rule 8 | Limit the preprocessor to includes and simple macros. No token pasting, varargs or recursive macros; justify conditional compilation. | confusion, quality | TypeScript | No. TS has no preprocessor. Mapping it to eval is my analogy. Build-time env flags are the real analog and nothing checks them. | `no-eval` (default)<br>`no-new-func` (default)<br>`@typescript-eslint/no-implied-eval` (default, from strictTypeChecked) | proxy |
| P10-9 | p.5, rule 9 | Restrict pointers: one dereference level, none hidden in macros or typedefs, no function pointers. | quality | TypeScript | Partly. No raw pointers, but references alias freely and every callback is a function pointer. The function-pointer ban can't be followed in normal TS. | nothing | none |
| P10-10 | p.5, rule 10 | Compile with every warning on at the most pedantic setting, zero warnings. Run static analyzers daily, zero warnings. | quality | TypeScript | Yes. Language-neutral. tsc plus type-aware lint is the TS version. | tsc: every flag in tsconfig.strict.json<br>typescript-eslint `strictTypeChecked` (default)<br>static-analysis | exact |

## [JSF AV C++](https://www.stroustrup.com/JSF-AV-rules.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| JSF AV 1 | §3.2, p.12 | A function holds at most 200 logical source lines of code. A 'will' rule. | quality | TypeScript | Yes. Language-neutral. My 60-line cap is far stricter. | `max-lines-per-function` (default, off for test files) | proxy |
| JSF AV 3 | §3.2, p.12; Appendix A p.66 | Cyclomatic complexity 20 or less per function. A switch with many cases may go over. | quality | TypeScript | Yes. Language-neutral. Counting && \|\| ?? as decisions only raises the score, so a pass here is a pass under AV 3. | `mission-adjacent/cyclomatic-complexity` (spine) | exact |
| JSF AV 15 | §4.4.3, p.18; Appendix A p.69 | Provide run-time checking (defensive programming). For SEAL 1/2, hazard analysis decides which checks: overflow, bounds, range. | runtime | TypeScript | Yes. Types are erased at run time. Anything from any, JSON.parse or I/O needs a real check. | `mission-adjacent/require-assertion-density` (spine)<br>review | proxy |
| JSF AV 110 | §4.13.1, p.41 | No function takes more than 7 arguments. Some constructors may. A 'will' rule. | quality | TypeScript | Yes. Language-neutral. An options object counts as one argument, same as a struct in C++. | `max-params` (default) | exact |
| JSF AV 113 | §4.13.2, p.41 | Functions have a single exit point, unless that would obscure the logic. A 'will' rule. | quality | TypeScript | Partly. Applies as written, but its own exception covers guard clauses. Power of 10 rule 1 says early error returns are fine. Not shipped (ADR 0006). The config README has an opt-in no-restricted-syntax selector. | nothing | none |
| JSF AV 115 | §4.13.2, p.41 | If a function returns error information, the caller tests it. A 'will' rule. | runtime, quality | TypeScript | Yes. Result types and rejected promises are the TS forms of returned error information. | `mission-adjacent/must-use-result` (default)<br>`@typescript-eslint/no-floating-promises` (default)<br>`@typescript-eslint/no-misused-promises` (default) | proxy |
| JSF AV 119 | §4.13.4, p.42 | No direct or indirect recursion. Allowed for SEAL 3 or general-purpose code, or when the max depth is proven to fit. | env, runtime | TypeScript | Yes. Stack size is engine-defined and overflow is a RangeError at run time. The proven-depth exception maps to recursion over a structure with a known bound. | `mission-adjacent/no-unbounded-recursion` (spine) | proxy |
| JSF AV 142 | §4.16, p.47 | Initialize every variable before use. Exception: a name that must exist before its value arrives, like stream input. | runtime | TypeScript | Partly. No garbage reads in JS. let/const throw in the TDZ, var and unset fields read undefined. tsc's definite-assignment check covers most cases. | tsc: strict (definite assignment, strictPropertyInitialization)<br>`@typescript-eslint/init-declarations` (loud)<br>`no-var` (default, from strictTypeChecked) | proxy |
| JSF AV 151 | §4.18, p.49 | No bare numeric literals; use named constants. 0 and 1 are fine where they're plain logic. A 'will' rule. | quality | TypeScript | Yes. Language-neutral. The config also lets -1 through, which the source doesn't list. | `@typescript-eslint/no-magic-numbers` (loud, ignores -1, 0 and 1) | exact |
| JSF AV 170 | §4.22, p.52 | No more than 2 levels of pointer indirection. | quality | TypeScript | No. TS has no pointer syntax. A reference is one level by construction, and nested properties aren't indirection in the C sense. | nothing | none |
| JSF AV 180 | §4.23, p.54 | No implicit conversions that may lose information. Turn on compiler warnings for value-destroying conversions. | runtime, confusion | TypeScript | Partly. No int narrowing, but JS coerces in ==, unary +, string concat. Bitwise ops truncate to int32 and integers past 2^53 lose precision. | `eqeqeq` (default)<br>`no-implicit-coercion` (default)<br>`@typescript-eslint/restrict-plus-operands` (default, from strictTypeChecked)<br>`@typescript-eslint/restrict-template-expressions` (default, from strictTypeChecked)<br>`@typescript-eslint/strict-boolean-expressions` (loud) | proxy |
| JSF AV 188 | §4.24, p.56 | Labels only in switch statements. | quality | TypeScript | Partly. A JavaScript switch has no labels, so that means none. Labels in TS only serve labeled break and continue. | `no-labels` (default)<br>tsc: allowUnusedLabels=false | exact |
| JSF AV 189 | §4.24, p.56 | No goto. Exception: goto may break out of nested loops when the alternative is worse. | quality | TypeScript | Partly. TS has no goto. Labeled break/continue is the closest thing, and breaking out of nested loops is the case AV 189 allows. | `no-labels` (default)<br>tsc: allowUnusedLabels=false | exact |
| JSF AV 194 | §4.24, p.57 | A switch that doesn't test every enumeration value has a final default. | quality, confusion | TypeScript | Yes. Unions and enums make this checkable by the type checker. | `@typescript-eslint/switch-exhaustiveness-check` (default) | exact |
| JSF AV 206 | §4.26, p.59 | No heap allocation or deallocation after initialization. | env | TypeScript | No. Same as Power of 10 rule 3. Allocation is implicit and the GC is the engine's. | nothing | none |
| JSF AV 209 | §4.28.1, p.60 | Don't use int, short, long, float, double directly; typedef fixed-size equivalents per compiler. | env | TypeScript | No. number is an IEEE-754 double on every engine. There's no platform-sized type to replace. | nothing | none |

## [AUTOSAR C++14](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| AUTOSAR A0-1-2 | §6.0.1, p.22 | Use the return value of any non-void function except overloaded operators. A cast to void marks a deliberate discard. | runtime, quality | TypeScript | Yes. Same idea. `void expr` is the TS discard. | `mission-adjacent/must-use-result` (default)<br>`@typescript-eslint/no-floating-promises` (default) | proxy |
| AUTOSAR A4-7-1 | §6.4.7, p.71 | An integer expression must not lose data through overflow, underflow or wrap-around. | runtime | TypeScript | Partly. No fixed-width ints, but number loses integer precision past 2^53, bitwise ops wrap at 32 bits and typed arrays wrap on store. | nothing | none |
| AUTOSAR A7-5-2 | §6.7.5, p.149 | No direct or indirect recursion. Exempt: variadic-template and constexpr recursion, which run at compile time. | env, runtime | TypeScript | Yes. Same stack-depth problem. The compile-time exemptions have no run-time TS equivalent. | `mission-adjacent/no-unbounded-recursion` (spine) | proxy |
| AUTOSAR A8-5-0 | §6.8.5, p.171 | All memory is initialized before it's read. Static storage is zero-initialized and needs nothing extra. | runtime | TypeScript | Partly. Same as JSF AV 142. JS never reads garbage, it reads undefined or throws in the TDZ. | tsc: strict (definite assignment, strictPropertyInitialization)<br>`@typescript-eslint/init-declarations` (loud) | proxy |
| AUTOSAR A18-5-2 | §6.18.5, p.345 | No non-placement new or delete expressions. Hand dynamic objects to smart pointers or RAII managers. | runtime, quality | TypeScript | Partly. Memory is GC'd, so the literal rule is moot. Handles, locks and connections still need an owner, and `using` is the RAII analog. | `mission-adjacent/require-using` (default) | proxy |
| AUTOSAR A18-5-7 | §6.18.5, p.352; §1 Background p.9 | If the allocator's worst-case time isn't known, allocate and free only in non-realtime phases such as init. | env | TypeScript | No. Same as Power of 10 rule 3. JS has no non-allocating phase to move allocation into. | nothing | none |

## [NUREG/CR-6463](https://www.nrc.gov/reading-rm/doc-collections/nuregs/contract/cr6463/index.html)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| NUREG/CR-6463 2.4.3.2 | §2.4.3.2, p.2-24 | Each variable serves a single purpose. | quality, confusion | TypeScript | Yes. Language-neutral. | `no-param-reassign` (default)<br>`prefer-const` (default, from strictTypeChecked) | proxy |
| NUREG/CR-6463 4.2.2.1 | §4.2.2.1, p.4-43 to 4-44 | Handle exceptions locally. In C/C++, check errno after math library calls and check fopen/fseek results before going on. | runtime | TypeScript | Partly. Checking I/O results carries over. errno doesn't exist; JS math returns NaN or Infinity instead of failing. | `mission-adjacent/must-use-result` (default)<br>`@typescript-eslint/no-floating-promises` (default) | proxy |

## [JPL D-60411](https://web.archive.org/web/2023/https://lars-lab.jpl.nasa.gov/JPL_Coding_Standard_C.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| JPL D-60411 Rule 9 | LOC-2, p.11 | Avoid locks on shared data. If used, nest them in one documented order, and unlock in the function that locked. | runtime, quality | TypeScript | Partly. One thread per realm, but async code holds locks, handles and transactions across awaits. `using` keeps the release in the acquiring scope. | `mission-adjacent/require-using` (default) | proxy |

## [NPR 7150.2D](https://swehb.nasa.gov/display/SWEHBVD)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| NPR 7150.2D SWE-219 | §3.7.4 | Safety-critical software components get 100 percent MC/DC test coverage. | quality | TypeScript | Yes. Any language with Boolean decisions. && \|\| ?? and optional chaining all add conditions. | nothing | none |
| NPR 7150.2D SWE-220 | §3.7.5 | Safety-critical components have cyclomatic complexity 15 or lower. Exceedances need a reviewed, justified waiver. | quality | TypeScript | Yes. Language-neutral metric. | `mission-adjacent/cyclomatic-complexity` (spine, ships at 20; needs max: 15 to match) | exact |

## Not from any standard

- `mission-adjacent/cognitive-complexity`: Campbell's Cognitive Complexity, with Sonar's default of 15. No safety standard defines it. It ships because plain cyclomatic complexity can't tell a flat run of defaults from real nesting, and the message says whose number it is.
