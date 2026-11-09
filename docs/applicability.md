# Applicability

<!-- Generated from applicability.json. Edit that, then run `pnpm --filter harness applicability`. -->

Each rule this project cites, what it says, whether it applies to each stack, and what in this repo enforces it there. A row gets one line per stack it has a verdict for. Every row was checked against the source text. The harness fails CI if a row names a rule that is off or missing, or if a plugin rule or a rule a strict config runs has neither a row nor a reason it has none.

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

## [PostgreSQL 18](https://www.postgresql.org/docs/18/)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| PG-1 | CREATE INDEX, CONCURRENTLY | A standard index build locks out writes, but not reads, on the table until it's done. CONCURRENTLY doesn't. | env | Postgres | Yes. squawk flags every CREATE INDEX without CONCURRENTLY, even on a table created earlier in the same file. | squawk `require-concurrent-index-creation` (baseline) | exact |
| PG-2 | DROP INDEX, CONCURRENTLY | A normal DROP INDEX takes ACCESS EXCLUSIVE on the table and blocks every other access until it's done. | env | Postgres | Yes. squawk flags DROP INDEX without CONCURRENTLY. | squawk `require-concurrent-index-deletion` (baseline) | exact |
| PG-3 | REINDEX, CONCURRENTLY and Notes | REINDEX locks out writes on the table and takes ACCESS EXCLUSIVE on the index, which blocks nearly every query on the table. | env | Postgres | Yes. squawk flags REINDEX without CONCURRENTLY. | squawk `require-concurrent-reindex` (baseline) | exact |
| PG-4 | CREATE INDEX, Building Indexes Concurrently; DROP INDEX, CONCURRENTLY; ALTER TABLE, DETACH PARTITION | CREATE INDEX, DROP INDEX and DETACH PARTITION can't run CONCURRENTLY inside a transaction block. A failed concurrent build leaves an INVALID index that still costs every write, and a unique one keeps enforcing. | env | Postgres | Yes. squawk only flags CREATE INDEX CONCURRENTLY, and only when it sees a BEGIN in the file or assume_in_transaction is set. It misses DROP INDEX, REINDEX and DETACH PARTITION CONCURRENTLY inside BEGIN, which Postgres rejects at run time anyway. Review: after a concurrent build, check pg_index.indisvalid. | squawk `ban-concurrent-index-creation-in-transaction` (baseline) | proxy |
| PG-5 | ALTER TABLE, Description and DETACH PARTITION | ALTER TABLE takes ACCESS EXCLUSIVE unless the subform says otherwise. DETACH PARTITION only says otherwise with CONCURRENTLY. | env | Postgres | Yes. squawk flags DETACH PARTITION without CONCURRENTLY. | squawk `require-concurrent-partition-detach` (baseline) | exact |
| PG-6 | VACUUM, Description; CLUSTER, Description | VACUUM FULL and CLUSTER hold ACCESS EXCLUSIVE on the table for the whole rewrite. | env | Postgres | Yes. squawk only fires when pg_version is 19 or later, because its fix, REPACK (CONCURRENTLY), is new in 19. 19 was at RC 1 on 2026-11-09. On 18 and earlier nothing here flags VACUUM FULL or CLUSTER. | squawk `prefer-repack` (baseline, pg_version 19+) | proxy |
| PG-7 | 13.3.4 Deadlocks; 19.11.1 lock_timeout | A transaction waiting for a table or row lock waits indefinitely. lock_timeout aborts the wait, and it's 0, meaning off, by default. | env | Postgres | Yes. squawk flags a file with DDL that doesn't set lock_timeout first. The manual doesn't say how long to wait or that later queries queue behind the waiting DDL. Both are from practice. | squawk `require-lock-timeout` (baseline) | exact |
| PG-8 | 19.11.1 statement_timeout | statement_timeout aborts a statement that runs longer than the limit, and it's 0, meaning off, by default. | env | Postgres | Yes. squawk flags a file with DDL that doesn't set statement_timeout. The number is the repo's call. | squawk `require-statement-timeout` (baseline) | exact |
| PG-9 | ALTER TABLE, ADD table_constraint and Notes | ADD FOREIGN KEY takes SHARE ROW EXCLUSIVE on both tables and scans for violations, locking out updates until commit. NOT VALID skips the scan. VALIDATE CONSTRAINT later takes only SHARE UPDATE EXCLUSIVE. | env | Postgres | Yes. squawk flags a foreign key or CHECK added to an existing table without NOT VALID. | squawk `adding-foreign-key-constraint` (baseline)<br>squawk `constraint-missing-not-valid` (baseline) | exact |
| PG-10 | ALTER TABLE, SET/DROP NOT NULL | SET NOT NULL scans the whole table under ACCESS EXCLUSIVE, unless a valid CHECK constraint already proves there are no NULLs. | env | Postgres | Yes. squawk flags SET NOT NULL. | squawk `adding-not-nullable-field` (baseline) | exact |
| PG-11 | ALTER TABLE, Notes | Adding a column with a volatile default, a stored generated column, an identity column, or a domain type that has constraints rewrites the table and its indexes. A non-volatile default doesn't. | env | Postgres | Yes. squawk flags volatile defaults, stored generated columns and identity columns. It misses a column of a constrained domain type. PG-14 catches the domain when it's created. | squawk `adding-field-with-default` (baseline) | proxy |
| PG-12 | ALTER TABLE, ADD table_constraint and ADD table_constraint_using_index | Most forms of ADD table_constraint take ACCESS EXCLUSIVE, so a plain ADD UNIQUE or ADD PRIMARY KEY builds its index under it. Adding the constraint USING INDEX, on an index built CONCURRENTLY first, is fast. | env | Postgres | Yes. squawk flags ADD UNIQUE without USING INDEX, and a column added to an existing table with PRIMARY KEY inline. | squawk `disallowed-unique-constraint` (baseline)<br>squawk `adding-serial-primary-key-field` (baseline) | exact |
| PG-13 | ALTER TABLE, Notes | Changing a column's type rewrites the table and its indexes, unless the old type is binary coercible to the new one. Even then the indexes may be rebuilt. | env | Postgres | Yes. squawk flags every type change, including binary-coercible ones like text to varchar that skip the rewrite. Those still take ACCESS EXCLUSIVE. | squawk `changing-column-type` (baseline) | exact |
| PG-14 | ALTER DOMAIN, ADD domain_constraint; ALTER TABLE, Notes | Adding a constraint to a domain checks every column that uses it. Adding a column of a domain type that has constraints rewrites the table. | env | Postgres | Yes. squawk flags a constraint added to a domain, and a domain created with one. | squawk `ban-alter-domain-with-add-constraint` (baseline)<br>squawk `ban-create-domain-with-constraint` (baseline) | exact |
| PG-15 | 8.7.4 Implementation Details; ALTER TYPE, Notes | Enum values can't be removed and their order can't change, short of dropping the type. A value added inside a transaction block can't be used until commit. | quality | Postgres | Yes. A new value reaches code that doesn't know it, and the order can't be fixed later. squawk flags ADD VALUE without BEFORE or AFTER at baseline, and any ADD VALUE at strict. | squawk `require-enum-value-ordering` (baseline)<br>squawk `ban-add-enum-value` (strict) | exact |
| PG-16 | 5.9 Row Security Policies | With row security on and no policy for the table, a default-deny policy applies: no rows are visible or can be modified. The table's owner usually isn't subject to it. | confusion | Postgres | Yes. Turning it on or off changes what every role sees at once, and a test run as the owner won't notice. squawk flags ENABLE, DISABLE, FORCE and NO FORCE ROW LEVEL SECURITY at strict. | squawk `ban-alter-row-level-security` (strict) | exact |
| PG-17 | TRUNCATE, CASCADE | CASCADE truncates every table with a foreign key to the named ones, and every table those pull in. | confusion | Postgres | Yes. squawk flags TRUNCATE ... CASCADE. | squawk `ban-truncate-cascade` (baseline) | exact |
| PG-18 | BEGIN, Description and Notes | Everything after BEGIN runs in one transaction until COMMIT or ROLLBACK. A BEGIN inside a transaction block only warns and changes nothing. | confusion | Postgres | Yes. squawk flags a BEGIN with no COMMIT, and a BEGIN or COMMIT repeated inside a transaction. | squawk `ban-uncommitted-transaction` (baseline)<br>squawk `transaction-nesting` (baseline) | exact |
| PG-19 | 4.1.1 Identifiers and Key Words | Postgres uses at most 63 bytes of an identifier and truncates the rest. | confusion | Postgres | Yes. squawk flags an identifier over 63 bytes. | squawk `identifier-too-long` (baseline) | exact |
| PG-20 | 8.1.1 Integer Types, Table 8.2 | integer tops out at 2,147,483,647 and smallint at 32,767. | env | Postgres | Yes. squawk flags int and smallint columns. It can't tell a column that grows from one that doesn't. | squawk `prefer-bigint-over-int` (baseline)<br>squawk `prefer-bigint-over-smallint` (baseline) | proxy |
| PG-21 | 8.3 Character Types | character(n) is blank-padded and usually the slowest of the three character types. In most situations text or varchar should be used instead. | confusion | Postgres | Yes. squawk flags char(n). | squawk `ban-char-field` (baseline) | exact |
| PG-22 | 8.5.1.3 Time Stamps | In a timestamp without time zone, Postgres silently ignores any time zone in the input. | confusion | Postgres | Yes. squawk flags timestamp without time zone. | squawk `prefer-timestamp-tz` (baseline) | exact |

## Gaming layer

Opt-in. These rows apply to a repo installed with `--layer gaming`, on top of its rigor. A row that names a core rule is already on in every repo.

### [GLI-19 v4.0](https://gaminglabs.com/wp-content/uploads/2026/11/GLI-19-v4.0-Standards-for-Interactive-Gaming-Systems.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| RNG-1 | §5.3.1, p.38 | The RNG that decides game outcomes is cryptographically strong, or at least as unpredictable. | runtime | TypeScript | Yes. Math.random makes no promise about its algorithm. The gaming layer's no-weak-random will flag it. Until then, review: "Outcomes come from crypto.randomInt or crypto.getRandomValues, never Math.random or a seeded PRNG." | nothing | none |
| RNG-1 | §5.3.1, p.38 | The RNG that decides game outcomes is cryptographically strong, or at least as unpredictable. | runtime | Postgres | Yes. The manual (18, §9.3) says random() is "not suitable for cryptographic applications". Review: "No outcome is drawn with random() in SQL." | nothing | none |
| RNG-3 | §5.3.3(a), p.39 | Initial seeding uses an unpredictable entropy source. A timestamp alone isn't one. | runtime | TypeScript | Yes. With outcomes from the OS CSPRNG there is no seed to get wrong. Review, only for a hand-rolled generator: "The seed comes from the OS CSPRNG, not a timestamp or a constant, and two instances can't share one." | nothing | none |
| RNG-5 | §5.2.1, p.36 | No undisclosed switches or parameters that could influence randomness or fair play. | quality | TypeScript | Yes. Review: "No env var, flag, header or config key reaches the RNG, the scaler or the paytable unless it's in the submitted documentation." | nothing | none |
| RNG-5 | §5.2.1, p.36 | No undisclosed switches or parameters that could influence randomness or fair play. | quality | Postgres | Yes. Review: "No env var, flag, header or config key reaches the RNG, the scaler or the paytable unless it's in the submitted documentation." | nothing | none |
| MONEY-4 | §6.7.1(f), p.61 | If fractional credits are rounded, the rounding is disclosed to the player. | confusion | TypeScript | Yes. Review: "Rounding mode and increment are named constants used by one function, and they match the player-facing rules." | nothing | none |
| MONEY-4 | §6.7.1(f), p.61 | If fractional credits are rounded, the rounding is disclosed to the player. | confusion | Postgres | Yes. Review: "Rounding mode and increment are named constants used by one function, and they match the player-facing rules." | nothing | none |
| LOG-1 | §2.6.6, p.20 | Each significant event or change records when, who did or authorized it, why, and the value before and after. | quality | TypeScript | Yes. Review: "The code that changes money or game config records who, why, and the before and after values, in the same transaction as the change." | nothing | none |
| LOG-1 | §2.6.6, p.20 | Each significant event or change records when, who did or authorized it, why, and the value before and after. | quality | Postgres | Yes. Review: "Each table holding money or game config has a trigger writing old row, new row, actor and reason to an audit table the application role can't update or delete." | nothing | none |
| LOG-3 | §2.2.1-2.2.2, p.10 | Time-stamp all transactions, games and configuration changes, with every component on one synchronized clock. | env | TypeScript | Yes. Review: "Timestamps come from the database or one server clock, never the client." | nothing | none |
| LOG-3 | §2.2.1-2.2.2, p.10 | Time-stamp all transactions, games and configuration changes, with every component on one synchronized clock. | env | Postgres | Yes. Stored instants keep their offset (PG-22), and that rule already runs at baseline. Clock sync is ops. | squawk `prefer-timestamp-tz` (baseline) | proxy |

### [25 CFR 547](https://www.ecfr.gov/current/title-25/chapter-III/subchapter-H/part-547)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| RNG-2 | §547.14(f)(2), (4) | A scaler may discard values that don't map uniformly onto the range, but uses the first one that does. Bias is no worse than 1 in 50 million. | confusion | TypeScript | Yes. x % n on random bits is biased unless n divides the range. The gaming layer's no-modulo-bias will flag it, as a proxy. Until then, review: "Ranges come from crypto.randomInt, not % or Math.floor on random bytes." | nothing | none |
| RNG-2 | §547.14(f)(2), (4) | A scaler may discard values that don't map uniformly onto the range, but uses the first one that does. Bias is no worse than 1 in 50 million. | confusion | Postgres | Yes. Review: "No game outcome is scaled in SQL." | nothing | none |
| RNG-4 | §547.14(e)(1), (3), (5) | Software uses RNG output as soon as it's returned. Nothing discards or selects outputs, or adjusts outcomes by the history of prizes. | quality | TypeScript | Yes. Review: "Outside the scaler's rejection loop, nothing re-draws, skips or reorders RNG output, and nothing that picks an outcome reads hold, RTP or past payouts." | nothing | none |
| RNG-4 | §547.14(e)(1), (3), (5) | Software uses RNG output as soon as it's returned. Nothing discards or selects outputs, or adjusts outcomes by the history of prizes. | quality | Postgres | Yes. Review: "Outside the scaler's rejection loop, nothing re-draws, skips or reorders RNG output, and nothing that picks an outcome reads hold, RTP or past payouts." | nothing | none |
| MONEY-3 | §547.9(b)(3)-(5); §547.11(b)(6) | Accounting data updates in full when the event happens, every modification records who made it, and a transfer can't exceed the account's balance. | quality | Postgres | Yes. No squawk rule looks for a missing constraint. Review: "The wager debit, the outcome and the credit commit in one transaction, or the round is stored as pending and resolved later. Nothing updates a balance without a ledger row. Every balance column has a non-negative constraint in the schema." | nothing | none |

### [GLI-11 v3.0](https://gaminglabs.com/wp-content/uploads/2018/09/GLI-11-Gaming-Devices-V3-0.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| MONEY-1 | §5.4.1, p.90-91 | Meters count in credits equal to the denomination, or in currency with eight digits for dollars and two for cents. | runtime | TypeScript | Yes. No source says integers, but fixed units mean fixed point. A rule for this needs its own design. Review: "Meters and money are whole credits or cents, or a decimal type. No float arithmetic on them." | nothing | none |
| MONEY-1 | §5.4.1, p.90-91 | Meters count in credits equal to the denomination, or in currency with eight digits for dollars and two for cents. | runtime | Postgres | Yes. No squawk rule flags real, double precision or money columns. Review: "Meters and money are whole credits or cents, or a decimal type. No float arithmetic on them." | nothing | none |
| DATA-1 | §2.11.1-2.11.3, p.24 | Critical memory errors are detected before an outcome is shown, unrecoverable corruption stops play, and the error isn't cleared automatically. | quality | TypeScript | Yes. On a server this means fail closed. no-empty catches a swallowed error and must-use-result a dropped one. Neither proves a failed integrity check stops play. | `no-empty` (default)<br>`mission-adjacent/must-use-result` (default) | proxy |
| DATA-1 | §2.11.1-2.11.3, p.24 | Critical memory errors are detected before an outcome is shown, unrecoverable corruption stops play, and the error isn't cleared automatically. | quality | Postgres | Partly. Ops, not lint: data checksums on the cluster. | nothing | none |
| DATA-2 | §4.15.1, p.72 | After an interruption, the game recovers to the state it was in right before. | quality | TypeScript | Yes. Review: "Game state is persisted before the outcome is shown, and a restart resumes or resolves every open round." | nothing | none |
| DATA-2 | §4.15.1, p.72 | After an interruption, the game recovers to the state it was in right before. | quality | Postgres | Yes. Review: "Game state is persisted before the outcome is shown, and a restart resumes or resolves every open round." | nothing | none |

### [NV TS1](https://gaming.nv.gov/siteassets/content/regs/technical-standard-1.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| MONEY-2 | §1.800(1)(a), p.17 | Meters hold at least ten digits, up to 9,999,999,999. GLI-11 §5.4.1 adds that they roll over to zero at their maximum. | env | TypeScript | Yes. A number holds ten digits exactly, far under 2^53. Rollover is review: "Each meter wraps at its published modulus in one function, and every consumer computes deltas modulo the same value." | nothing | none |
| MONEY-2 | §1.800(1)(a), p.17 | Meters hold at least ten digits, up to 9,999,999,999. GLI-11 §5.4.1 adds that they roll over to zero at their maximum. | env | Postgres | Yes. integer stops at 2,147,483,647 (PG-20). squawk's bigint rules already run at baseline, so the layer adds nothing. They can't tell a meter from any other int column. Rollover is review: "Each meter wraps at its published modulus in one function, and every consumer computes deltas modulo the same value." | squawk `prefer-bigint-over-int` (baseline)<br>squawk `prefer-bigint-over-smallint` (baseline) | proxy |

### [Ontario RSIG](https://www.agco.ca/en/lottery-and-gaming/guides/registrars-standards-internet-gaming)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| SHIP-1 | 5.61 | Development code shall not be present in the production environment. | quality | TypeScript | Yes. no-debugger catches the obvious leftover. Keeping test files and devDependencies out of production imports needs a dependency-cruiser rule, which isn't built. | `no-debugger` (default) | proxy |
| SHIP-1 | 5.61 | Development code shall not be present in the production environment. | quality | Postgres | Yes. Review: "No seed or fixture migrations run in production." | nothing | none |

### [NV TS6](https://gaming.nv.gov/uploadedFiles/gamingnvgov/content/Home/Features/TechnicalStandard6.pdf)

| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |
|---|---|---|---|---|---|---|---|
| SHIP-2 | §6.140(1), p.6 | Software that determines win or loss lives on the server, not in player software. | env | TypeScript | Yes. A dependency-cruiser rule could stop client code importing outcome or RNG modules. Not built. Review: "Nothing in the client bundle draws or decides an outcome." | nothing | none |
| LOG-2 | §6.170(3), p.7 | Logged data is unalterable, unless it goes to a separate logging device. | quality | Postgres | Yes. Review: "Audit and ledger tables are append-only: REVOKE UPDATE, DELETE from the application role." | nothing | none |

## Not from any standard

- `mission-adjacent/cognitive-complexity`: Campbell's Cognitive Complexity, with Sonar's default of 15. No safety standard defines it. It ships because plain cyclomatic complexity can't tell a flat run of defaults from real nesting, and the message says whose number it is.
- `squawk/adding-required-field`: squawk's default. A new NOT NULL column with no default fails on a table with rows, and old code's inserts fail once it's there. Postgres reports both, but no manual page says to avoid it.
- `squawk/ban-alter-identity`: Not in the manual. It's a deploy rule: code that's still running inserts the way it did before, and changing identity can make those inserts fail. squawk's default.
- `squawk/ban-drop-column`: Not in the manual. It's a deploy rule: code that's still running still reads the column, and the data doesn't come back. squawk's default.
- `squawk/ban-drop-constraint`: Not in the manual. It's a deploy rule: code that's still running may rely on the constraint, for example as an ON CONFLICT arbiter. squawk's default.
- `squawk/ban-drop-database`: Not in the manual. It's a deploy rule: code that's still running still uses it, and the data doesn't come back. squawk's default.
- `squawk/ban-drop-default`: Not in the manual. It's a deploy rule: code that's still running omits the column on insert and gets NULL or an error. squawk's default.
- `squawk/ban-drop-domain`: Not in the manual. It's a deploy rule: code that's still running still uses the domain. squawk's default.
- `squawk/ban-drop-extension`: Not in the manual. It's a deploy rule: code that's still running still calls what the extension provides. squawk's default.
- `squawk/ban-drop-function`: Not in the manual. It's a deploy rule: code that's still running still calls the function. squawk's default.
- `squawk/ban-drop-generated-expression`: Not in the manual. It's a deploy rule: code that's still running expects the column computed, and gets NULL instead. squawk's default.
- `squawk/ban-drop-not-null`: Not in the manual. It's a deploy rule: code that's still running doesn't expect NULL in the column. squawk's default.
- `squawk/ban-drop-schema`: Not in the manual. It's a deploy rule: code that's still running still uses the schema, and the data doesn't come back. squawk's default.
- `squawk/ban-drop-sequence`: Not in the manual. It's a deploy rule: code that's still running still uses the sequence. squawk's default.
- `squawk/ban-drop-table`: Not in the manual. It's a deploy rule: code that's still running still reads the table, and the data doesn't come back. squawk's default.
- `squawk/ban-drop-type`: Not in the manual. It's a deploy rule: code that's still running still uses the type. squawk's default.
- `squawk/ban-drop-view`: Not in the manual. It's a deploy rule: code that's still running still reads the view. squawk's default.
- `squawk/ban-duplicate-column-assignments`: squawk's default. Postgres rejects the statement at run time and squawk says so before it ships. I didn't find the error on the manual's UPDATE page.
- `squawk/ban-set-schema`: Not in the manual. It's a deploy rule: code that's still running uses the old schema-qualified name. squawk's default.
- `squawk/prefer-identity`: squawk's default. The manual calls serial "merely a notational convenience" but doesn't say to avoid it.
- `squawk/prefer-robust-stmts`: squawk's default. A migration that fails halfway can be rerun if each statement is guarded with IF EXISTS or IF NOT EXISTS. It fires on every ADD CONSTRAINT, since the DROP CONSTRAINT IF EXISTS guard trips ban-drop-constraint, so constraint adds need a squawk-ignore line.
- `squawk/prefer-text-field`: squawk's default. Its reason is the ACCESS EXCLUSIVE lock to change a varchar(n) length later. The manual says there's no speed reason to pick a limit, not that a limit is wrong.
- `squawk/renaming-column`: Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.
- `squawk/renaming-object`: Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.
- `squawk/renaming-table`: Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.
- `squawk/unused-ignore`: squawk's default. Flags a squawk-ignore comment that names a rule squawk doesn't have. Keeps the ignores honest.
