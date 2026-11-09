# Gaming regulator and test lab standards

Question: do GLI or other gaming regulators and test labs publish software or coding requirements this repo could cite for lint or review rules, the way it cites Power of 10, JSF AV C++, AUTOSAR C++14, NUREG/CR-6463, JPL D-60411 and NPR 7150.2D? Which requirements map to a lint rule or a review-only row, for TypeScript, Postgres, Go and Python?

Checked on 2026-11-09.

None of these is a coding standard. They're product and operations standards: what a certified system must do, and what a lab or auditor checks. A few requirements land on code anyway, mostly around the RNG, money arithmetic and audit trails. The rest is lab procedure, hardware, or process that belongs in branch protection and an ops runbook.

## Sources

Every row below was read in the source itself. Page numbers are the printed page, which matches the PDF page in every document here unless noted.

| Source | Version, date | Publisher | URL | Free? | Terms |
|---|---|---|---|---|---|
| GLI-11 Gaming Devices | v3.0, 2016-09-21 | Gaming Laboratories International | [PDF](https://gaminglabs.com/wp-content/uploads/2018/09/GLI-11-Gaming-Devices-V3-0.pdf) | yes | "All Rights Reserved". No license for reuse stated. |
| GLI-13 Monitoring and Control Systems and Validation Systems | v3.0, 2024-07-31 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2024/07/GLI-13-Monitoring-and-Control-Systems-and-Validation-Systems-v3-0.pdf) | yes | same |
| GLI-19 Interactive Gaming Systems | v4.0, 2026-11-03 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2026/11/GLI-19-v4.0-Standards-for-Interactive-Gaming-Systems.pdf) | yes | same |
| GLI-33 Event Wagering Systems | v2.0, 2026-11-03 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2026/11/GLI-33-v2.0-Standards-for-Event-Wagering-Systems.pdf) | yes | same |
| GLI-CMP Change Management Program Guide | v1.0, 2020-05-06 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2020/05/GLI-Change-Management-Program-Guide-v1.0.pdf) | yes | "Property of Gaming Laboratories International" |
| GLI-GSF-1 GIS Controls Audit, Common Controls | v1.1, 2025-09-30 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2024/06/GLI-GSF-1-v1.1-Gaming-Information-Security-GIS-Common-Controls-Audit-FINAL.pdf) | yes | "All Rights Reserved" |
| GLI-GSF-2 Gaming Technical Security Assessment | v1.0, 2025-02-07 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2025/02/GLI-GSF-2-v1.0-Gaming-Technical-Security-GTS-Assessment-Final.pdf) | yes | "All Rights Reserved" |
| GLI-27 Network Security Best Practices | v1.1, 2013-01-21 | GLI | [PDF](https://gaminglabs.com/wp-content/uploads/2018/09/GLI-27-Network-Security-Best-Practices-v1-1.pdf) | yes | Still served at that URL, no longer listed on the standards page. Says it's "not ... a direct regulatory standard". |
| 25 CFR Part 547, minimum technical standards for Class II gaming systems | text from 77 FR 58479, 2012-09-21; only §547.5 changed since (82 FR 61175, 2017-12-27); eCFR up to date as of 2026-11-05 | NIGC, via eCFR | [eCFR](https://www.ecfr.gov/current/title-25/chapter-III/subchapter-H/part-547) | yes | US government work, no copyright. eCFR calls itself an unofficial editorial compilation; the annual CFR on govinfo is the official text. |
| 25 CFR Part 543, MICS for Class II gaming | text from 77 FR 58712, 2012-09-21; §543.20 unamended; eCFR as above | NIGC, via eCFR | [eCFR](https://www.ecfr.gov/current/title-25/chapter-III/subchapter-H/part-543) | yes | same |
| NV Regulation 14 | Rev. 08/26 | Nevada Gaming Commission | [PDF](https://gaming.nv.gov/contentassets/d6342a488e944e6aa02337fa9d3c94e5/regulation-14-as-of-08-26.pdf) | yes | No terms stated |
| NV Technical Standard 1, Integrity of Gaming Devices | 2026-02-26 | Nevada Gaming Control Board | [PDF](https://gaming.nv.gov/siteassets/content/regs/technical-standard-1.pdf) | yes | No terms stated |
| NV Technical Standard 3, On-Line Slot Systems and Cashless Wagering Systems | Rev. 02/20 | NGCB | [PDF](https://gaming.nv.gov/uploadedFiles/gamingnvgov/content/Home/Features/TechnicalStandard3.pdf) | yes | No terms stated |
| NV Technical Standard 6, Interactive Gaming Systems | Rev. 2012-01-27 | NGCB | [PDF](https://gaming.nv.gov/uploadedFiles/gamingnvgov/content/Home/Features/TechnicalStandard6.pdf) | yes | No terms stated |
| NV MICS, Information Technology | Version 9, effective 2023-04-01 | NGCB | [PDF](https://gaming.nv.gov/uploadedFiles/gamingnvgov/content/divisions/audit/mics/v9-information-technology.pdf) | yes | No terms stated |
| NV MICS, Interactive Gaming | v9 in force, v9.1 effective 2026-12-01 | NGCB | [MICS page](https://www.gaming.nv.gov/divisions/audit/mics/min-internal-control-stds/) | yes | No terms stated |
| NV Notice 2012-51, Technical Policies | 2012-05-24 | NGCB | [Technical policies](https://gaming.nv.gov/regulations/technical-policies/) | yes | Cites old Reg 14.040 numbering |
| UK Remote gambling and software technical standards (RTS) | no version number; published 2021-02-02, updated 2025-10-31 | Gambling Commission | [HTML](https://www.gamblingcommission.gov.uk/standards/remote-gambling-and-software-technical-standards) | yes | Site terms: "Copying any of this material is not permitted without prior approval from the owner." Not under the Open Government Licence. |
| UK Testing strategy for compliance with the RTS | published 2021-02-09, updated 2025-10-31 | Gambling Commission | [HTML](https://www.gamblingcommission.gov.uk/strategy/testing-strategy-for-compliance-with-remote-gambling-and-software-technical) | yes | same |
| Ontario Registrar's Standards for Internet Gaming | in force 2022-04-04, page updated 2026-05-14 | AGCO | [HTML](https://www.agco.ca/en/lottery-and-gaming/guides/registrars-standards-internet-gaming) | yes | Crown copyright. Non-commercial use of "unsubstantial excerpts" allowed with credit. |
| N.J.A.C. 13:69O (internet gaming), 13:69N (sports wagering), 13:69E (gaming equipment) | 13:69O-1.8 current through 56 N.J.R. 1182(b), effective 2024-07-01, per the mirror | NJ Division of Gaming Enforcement | [LII mirror of 13:69O-1.8](https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-13-69O-1-8) | free to read | Official text is on LexisNexis's free public access site, behind terms I didn't accept. Quotes here come from the Cornell LII mirror and are unverified against Lexis. |
| BMM Testlabs | none | BMM | [bmm.com](https://bmm.com/) | n/a | No published coding or software standard. Service pages and a 2015 blog post on RNGs. |
| IGSA (formerly GSA): G2S, S2S, GAT and others | Policy Handbook v25, Feb 2026 | International Gaming Standards Association | [igsa.org/standards](https://igsa.org/standards/) | no | "IGSA Standards are available for Members only." Protocol specs, not coding rules. Copies to regulators are marked "IGSA confidential". |

All the GLI PDFs are free to download and none grants a reuse license. Quote a sentence and link to the PDF. Don't vendor the files.

## How the rows read

Each row gives the requirement, a short quote, then a mapping per stack where it fits. `exact` means a tool decides the property. `proxy` means a tool catches the obvious cases and can't prove absence. `none` means review only, with the wording a reviewer would use. Rule IDs were checked against each tool's own docs on the date above. Where a rule doesn't exist yet, the row says "new rule".

## Random number generation

This is the one topic every source covers, and the only one where several of them reach into code.

### RNG-1. The outcome RNG is cryptographically strong

- GLI-19 v4.0 §5.3.1, p.38: "The RNG used in the exclusive determination of game outcomes in a Gaming Platform shall be cryptographically strong or provide a comparable or greater level of unpredictability".
- GLI-19 v4.0 §5.3.1 note, p.38: this "does not prohibit the use of RNGs that are not cryptographically strong for purposes other than the exclusive determination of game outcomes".
- GLI-11 v3.0 §3.6.1, p.48: cryptographic RNG requirements are "optional requirements" a regulator may elect to require.
- NV TS1 §1.400(2)(b), p.15: for a device approved on or after 2027-01-01, the RNG must "Make use of a CSPRNG".
- 25 CFR 547.14(c)(1): "It must not be feasible to predict future outputs of an RNG, even if the algorithm and the past sequence of outputs are known." That's a cryptographic property without the word.
- UK RTS 7A guidance: "for a software RNG it should be computationally infeasible to predict what the next number will be without complete knowledge of the algorithm and seed value". Guidance, not a requirement.

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | Core `no-restricted-properties` with `{ object: 'Math', property: 'random' }`. Catches dot access and destructuring. Misses third-party PRNGs (`seedrandom` and the like) and can't tell outcome code from UI jitter. Use `crypto.randomInt` or `crypto.getRandomValues`. |
| Go | proxy | gosec `G404` through golangci-lint. Covers `math/rand` and `math/rand/v2`, per gosec's `rules/rand.go`. Misses third-party PRNGs. |
| Python | proxy | Ruff `S311` (`suspicious-non-cryptographic-random-usage`). Misses third-party PRNGs and `numpy.random`. Use `secrets`. |
| Postgres | proxy | No squawk rule. A `sqlc vet` rule on `query.sql.contains("random()")` would catch it in queries sqlc sees. The Postgres 18 docs say `random()` "is fast but not suitable for cryptographic applications". New rule. |

GLI-19 lets non-outcome code use a weak PRNG. 547.14(a) says "All RNGs", with no such carve-out. A repo-wide ban is simpler and costs nothing in a service, so I'd ban it everywhere and allow it by path only if something needs it.

### RNG-2. Scaling is unbiased

- 25 CFR 547.14(f)(4): "A scaling algorithm is considered to be unbiased if the measured bias is no greater than 1 in 50 million."
- 25 CFR 547.14(f)(2): the scaler "may discard numbers that do not map uniformly onto the required range but must use the first number in sequence that does map correctly to the range".
- GLI-19 v4.0 §5.2.3(a), p.37: "All scaling, shuffling, and mapping algorithms used shall be unbiased. The discard, delay, substitution, or modification of intermediate RNG values is permissible where necessary to eliminate bias."
- GLI-11 v3.0 §3.2.3(a), p.44: same, "entirely free of bias, as verified by source code review".
- UK RTS 7A guidance: "any scaling applied to the output of the random number generator maintains the qualities as detailed".
- N.J.A.C. 13:69E-1.28G(b)(6): a smaller range is "rescaled using a method that ensures the occurrences of numbers within the shorter range are equally probable." Unverified against the official text.

None of them names modulo bias. 547.14(f)(2) describes rejection sampling, which is the fix for it, and 547.14(f)(4) gives a number. That number is the only bias threshold with a source in this whole set.

My arithmetic, not any source's: `x % n` over a uniform k-bit `x` has a worst-case bias of about n / 2^k. With a 32-bit input that passes 1 in 50 million only for n ≤ 85, so a 52-card deck passes and a 1-to-100 draw fails. With a 64-bit input it passes for any range a game uses. A rule that flags every `%` on random bits is stricter than 547 and that's fine. Don't cite 547 as the reason it fires on a 64-bit input.

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | New rule: flag `%` and `Math.floor(x * n)` where `x` comes from `crypto.getRandomValues`, `randomBytes` or `readUInt*`. Point at `crypto.randomInt`, which Node documents as "avoids modulo bias" (range must be under 2^48). Misses bias built any other way. |
| Go | proxy | New rule, same shape, on values from `crypto/rand.Read`. Point at `crypto/rand.Int`, documented as "a uniform random value in [0, max)". |
| Python | proxy | New rule, same shape, on `secrets.randbits` and `os.urandom`. Point at `secrets.randbelow`. |
| Postgres | none | Review: "No game outcome is scaled in SQL." |

### RNG-3. Seeding

- GLI-19 v4.0 §5.3.3(a), p.39: initial seeding "shall use an entropy source derived from an uncontrolled and unpredictable event ... (e.g., timestamps shall not be used as the sole entropy source)".
- 25 CFR 547.14(d)(2): seeding may come from "A combination of timestamps, parameters unique to a Class II gaming system, previous RNG outputs, or other, similar method."
- NV TS1 §1.400(2)(a)(1), p.15, for devices approved before 2027: "Not use static seed upon initialization".
- Ontario 4.26: seeding "avoids any correlation of selected game elements with elements selected by any other instances of the mechanism."

| Stack | Check | Mapping |
|---|---|---|
| all | none | If RNG-1 holds and outcomes come from the OS CSPRNG, there's no seed to get wrong. Review, only for a hand-rolled DRBG: "The seed comes from the OS CSPRNG, not a timestamp or a constant, and two instances can't share one." |

### RNG-4. Use the output as drawn

- 25 CFR 547.14(e)(1), (3): software "must immediately use the output returned", and "RNG outputs must not be arbitrarily discarded or selected."
- 25 CFR 547.14(e)(5): the system must not adjust outcomes "based on the history of prizes obtained in previous games nor use any reflexive software or secondary decision".
- NV Reg 14.040(6), p.8: "Gaming devices must not alter any function of the device based on the actual hold percentage."
- GLI-19 v4.0 §5.2.4(a), p.37: the RNG "shall not discard, delay, substitute, or modify selections based on previous selections or internal state history".
- UK RTS 7B guidance: numbers "are not to be discarded, unless they fall outside the expected range ... such an occurrence should result in an error being logged and investigated."
- Ontario 4.26: outcomes "shall not be altered, discarded or otherwise manipulated through a secondary decision by the game program".

| Stack | Check | Mapping |
|---|---|---|
| all | none | Review: "Outside the scaler's rejection loop, nothing re-draws, skips or reorders RNG output, and nothing that picks an outcome reads hold, RTP or past payouts." |

### RNG-5. No undisclosed switches

- GLI-19 v4.0 §5.2.1, p.36: lab review looks for "malicious code, code with the potential to corrupt behavior, or undisclosed switches or parameters having a possible influence on randomness and fair play."
- GLI-11 v3.0 §4.5.1(b), p.57: "Games shall not include any hidden source code that can be leveraged by a player to circumvent the rules of play".

| Stack | Check | Mapping |
|---|---|---|
| all | none | Review: "No env var, flag, header or config key reaches the RNG, the scaler or the paytable unless it's in the submitted documentation." |

## Money, meters and rounding

No source says "store money as integers, not floats". They say what units meters count in and how many digits they hold. That implies fixed point. The step from there to a float ban is mine.

### MONEY-1. Meters count in fixed units

- GLI-11 v3.0 §5.4.1, p.90-91: meters "shall be maintained in credit units equal to the denomination, or in local currency. If the meter is being used in dollars and cents format, eight (8) digits must be used for the dollar amount and two (2) digits used for the cents amount."
- GLI-13 v3.0 §4.6.2, p.22: "Eight digits shall be used for the integer currency (e.g., dollar) amount and two digits used for the sub-currency (e.g., cents) amount."
- NV TS1 §1.800(1)(d), p.17: "The meters must accumulate in units equal to the denomination of the EGD or in dollars and cents".

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | No existing rule. The type-system rung fits better: a branded integer-cents type the compiler refuses to mix with `number`. A new lint rule could flag `parseFloat` and `toFixed` in money modules. |
| Go | proxy | `forbidigo` configured to forbid `float32` and `float64` in money packages. Config, not a new linter. |
| Python | proxy | Ruff `RUF032` (`decimal-from-float-literal`) catches `Decimal(0.1)`. Nothing catches a plain float used for money. |
| Postgres | proxy | No squawk rule bans `real`, `double precision` or `money` columns. I checked the full rule list on squawkhq.com. New rule. |

### MONEY-2. Meter width and rollover

- 25 CFR 547.9(b)(1): "Accounting data must be stored with at least eight decimal digits."
- 25 CFR 547.9(c): "Accounting data that rolls over to zero must not corrupt data."
- GLI-11 v3.0 §5.4.1, p.90-91: meters "shall be at least ten (10) digits in length" and "must automatically roll over to zero once its maximum logical value has been reached."
- GLI-13 v3.0 §4.6.2, p.22 and GLI-16 v3.0: same ten digits and rollover.
- NV TS1 §1.800(1)(a), p.17: "up to at least 10 digits - 9,999,999,999 or $99,999,999.99". Nevada says nothing about rollover.
- N.J.A.C. 13:69E-1.28B(l)(2): "Ensure the meter is reset to zero and restart its cycle once the meter maximum has been reached". Unverified against the official text.

| Stack | Check | Mapping |
|---|---|---|
| Postgres | proxy | squawk `prefer-bigint-over-int` ("Using 32 bit integer fields can result in hitting the max int limit") and `prefer-bigint-over-smallint`. A Postgres `integer` tops out at 2,147,483,647, which can't hold 9,999,999,999. The rule can't tell a meter from any other int column. Both rules are on by default at squawk 2.70.0 and fire on `CREATE TABLE` and `ALTER TABLE ... ADD COLUMN`, so baseline already has them. |
| Go | proxy | gosec `G115` flags integer conversions that can overflow. |
| TypeScript | none | 10^10 is far below 2^53, so `number` holds a ten-digit meter exactly. The existing 2^53 baseline row covers the rest. |
| Python | none | `int` doesn't overflow. |
| all | none | Review: "Each meter wraps at its published modulus in one function, and every consumer computes deltas modulo the same value." |

### MONEY-3. Accounting updates are immediate and recorded

- 25 CFR 547.9(b)(3)-(4): "the internal storage of this data must be immediately updated in full" and "Accounting data must be updated upon the occurrence of the relevant accounting event."
- 25 CFR 547.9(b)(5): "Modifications to accounting data must be recorded, including the identity of the person(s) making the modifications".
- GLI-19 v4.0 §6.16.2, p.83: wagers in an interrupted game "shall remain pending and any associated funds shall be held by the Gaming Platform until the game is completed."
- 25 CFR 547.11(b)(6): "Transfers from an account may not exceed the balance of that account."

| Stack | Check | Mapping |
|---|---|---|
| Postgres | none | Review: "The wager debit, the outcome and the credit commit in one transaction, or the round is stored as pending and resolved later. Nothing updates a balance without a ledger row." |
| Postgres | none | 547.11(b)(6) is a `CHECK (balance >= 0)` constraint, or the same check in the transfer function. Review: "Every balance column has a non-negative constraint in the schema, not only in application code." No squawk rule looks for missing constraints. |

### MONEY-4. Rounding is stated

- GLI-19 v4.0 §6.3.5(f), p.46: fractional payments may use "conventional rounding or maintain more fractional decimal places beyond a whole cent".
- GLI-19 v4.0 §6.7.1(f), p.61: where fractional credits are rounded "either up or down, this rounding function shall be clearly disclosed to the player."
- GLI-33 v2.0 Appendix A.4, item (u), p.61: disclose "The method of rounding (e.g., rounding up, rounding down or truncation, or conventional rounding)" and "The increment to which amounts are rounded".

| Stack | Check | Mapping |
|---|---|---|
| all | none | Review: "Rounding mode and increment are named constants used by one function, and they match the player-facing rules." |

## Program verification and what ships

### VERIFY-1. Self-verification by hash

- GLI-19 v4.0 §2.3.1(a)-(b), p.10: verify critical control programs "at least once every twenty-four hours ... and on demand" with "a cryptographic secure hash algorithm or equivalent that produces a message digest of at least 128 bits."
- GLI-19 v4.0 §2.3.1(c), p.10: the scope includes "database elements that directly affect system operations".
- NV TS1 §1.080(1)(a)(1), p.7: "a hashing algorithm which produces a message digest output of at least 160 bits."
- NV TS1 §1.080(1)(b)(1) and (3), p.8: on-demand validation must "Employ SHA-1 and HMAC SHA-1 hashing algorithms" and "Support GAT 3.5 of higher". GAT is an IGSA protocol.
- NV TS6 §6.140(3)-(4), p.6: at least 128 bits, results kept 90 days, a two-stage on-demand check that accepts "a user selected authentication key or seed (e.g. HMAC SHA-1)".
- 25 CFR 547.8(f): "signature algorithms and hashing formulas such as SHA-1".

| Stack | Check | Mapping |
|---|---|---|
| all | none | This is a deployed verification tool, not a property of each source file. Review: "Every component in scope has a published digest and the verifier runs daily and on demand." |

This row collides with existing security rules. gosec `G401`, `G505` and Ruff `S324` flag SHA-1, and Nevada requires HMAC-SHA-1 for GAT. If a repo implements GAT, the SHA-1 use goes in one module with an inline suppression citing NV TS1 §1.080(1)(b)(1). The rules stay on everywhere else.

### VERIFY-2. The build is reproducible from the reviewed source

- GLI-19 v4.0 §1.5.1(a), p.8: the lab gets "sufficient documentation or evidence to verify that the submitted component was compiled from that source code and is identical to the resulting compiled output."
- NV Reg 14.400(7), p.28: the lab attests the reviewed source "successfully produced materially identical software to the production software tested".

| Stack | Check | Mapping |
|---|---|---|
| all | none | A CI check (pinned toolchain, lockfile, digest of the build output), not lint. Out of scope for this repo. |

### SHIP-1. No test or development code in production

- Ontario 5.61: "Development code shall not be present in the production environment."
- GLI-GSF-1 v1.1 GIS-9.4.6(a), p.33: the test methodology must "Verify that test software is not deployed to the GPE".
- GLI-CMP v1.0 §3.1(d)(ii), p.4: document methods to "Verify that test software is not deployed to the production environment".
- 25 CFR 547.8(g)(2), (5): test, diagnostic and demo modes must "Not alter financial data on that component other than temporary data" and "Terminate all mode-specific functions upon exiting a mode."
- NV TS1 §1.080(4), p.8 disagrees in kind: a device with "diagnostic, debugging, or show mode" must detect it and "continuously and prominently display a notification". Nevada allows debug modes on the device as long as they announce themselves.

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | `no-debugger` (in `@eslint/js` recommended). A dependency-cruiser rule that stops production paths importing test files or `devDependencies`. The rule shape is in dependency-cruiser's docs; it's not a built-in. |
| Python | proxy | Ruff `T100` (`debugger`). |
| Go | none | Review: "No `_test` helpers, debug endpoints or build-tag-gated test paths in the production build." |
| Postgres | none | Review: "No seed or fixture migrations run in production." |

### SHIP-2. Outcome logic runs on the server

- NV TS6 §6.140(1), p.6: software "used in the determination of win or loss ... must reside within the server portion of the interactive gaming system and not within any authorized player software".
- Ontario 4.31: "All critical functions, including the generation of the outcome of any game, shall be generated by the gaming system, independent of the end player device."

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | A dependency-cruiser rule: nothing under the client bundle imports the outcome or RNG modules. Catches imports, misses copy-pasted logic. |
| others | none | Server-only by construction. |

## Critical data and recovery

### DATA-1. Detect corruption and stop

- GLI-11 v3.0 §2.11.1-2.11.3, p.24: critical memory is kept "by a methodology that enables errors to be identified", checked "following game initiation, but prior to display of game outcome", and an unrecoverable corruption means the device "shall immediately cease play" and "The memory error shall not be cleared automatically."
- GLI-13 v3.0 §5.4.4-5.4.6, p.27-28: same, with "database error checks" named as a method.
- NV TS1 §1.080(2)(c), p.8: "Automatically tilt upon detection of any corruption that cannot be automatically corrected."
- 25 CFR 547.8(k)(2): "Critical memory must be maintained using a methodology that enables errors to be identified and acted upon."
- GLI-11 v3.0 §2.11.3 note, p.25: the section applies to other media, such as disks, "in a manner consistent with the requirements in this section".

The server-side version is fail closed. A failed integrity check stops play and nothing catches it and carries on.

| Stack | Check | Mapping |
|---|---|---|
| TypeScript | proxy | Core `no-empty` flags empty `catch` blocks. The plugin's `must-use-result` covers dropped results. Neither proves an integrity failure halts. |
| Go | proxy | `errcheck`. |
| Python | proxy | Ruff `S110` (`try-except-pass`). |
| Postgres | none | Ops: data checksums. `initdb` enables them by default as of Postgres 18. Not a lint concern. |

### DATA-2. Recover to the pre-failure state

- GLI-11 v3.0 §4.15.1, p.72: "After a program interruption, the game software shall recover to the state it was in immediately prior to the interruption occurring."
- NV TS6 §6.160(7), p.7: "a failure of any single part or piece of equipment will not result in the loss of any required logged information including game history, account information, or any financial transactions."
- UK RTS 10B: systems take "all reasonable steps to retain sufficient information to be able to restore events to their pre-failure state."
- Ontario 4.14: "Selected electronic game elements and game outcomes shall be logged before they are displayed to the player."

| Stack | Check | Mapping |
|---|---|---|
| all | none | Review: "Game state is persisted before the outcome is shown, and a restart resumes or resolves every open round." |

## Logs and audit trails

### LOG-1. Every change to money or config records who, why, before and after

- GLI-19 v4.0 §2.6.6, p.20: for each significant event or alteration, record the date and time, "Identification of each individual who performed and/or authorized", the reason, "Data or parameter value before alteration", and "Data or parameter value after alteration."
- GLI-19 v4.0 §2.5.8(g)-(h), p.17: significant events include "Changes to live data files occurring outside of normal program and operating system execution" and "manual updates to databases".
- NV TS6 §6.170(1)(f) and (2)(f), p.7: log "Manual changes made to any database or live data file including voided transactions", including "Initial and ending values of any data altered".
- NV TS3 §3.140(12), p.4: an exception report with the value "prior to alteration", "after alteration", and the user.
- NV MICS IT v9 #8(b) note, p.5: "Databases and operating systems are to be configured to monitor for and record manual edits".
- 25 CFR 547.9(b)(5), quoted under MONEY-3.
- N.J.A.C. 13:69O-1.8(i) and 1.4(q): stored-procedure adjustments go in an Adjustments Log with "The initial and ending values of any data altered", and manual adjustments "shall only be made by a software application approved by the Division." See the New Jersey section.

Six sources agree on the shape. This row is worth building.

| Stack | Check | Mapping |
|---|---|---|
| Postgres | proxy | New `sqlc vet` rule: flag `UPDATE` or `DELETE` on ledger and config tables outside an allowed list of queries. `query.sql` is a raw string, so it's a substring match that misses aliases and odd whitespace. |
| Postgres | none | Review: "Each table holding money or game config has a trigger writing old row, new row, actor and reason to an audit table the application role can't update or delete." |
| others | none | Same review wording on the service that writes the change. |

### LOG-2. Logs and money records can't be altered

- NV TS6 §6.170(3), p.7: a separate logging device is required unless "any logged data is rendered unalterable by a method approved by the chairman".
- NV TS3 §3.040(2), p.1: cashless systems must render "all critical cashless wagering system stored data non-alterable", including "account balances".

| Stack | Check | Mapping |
|---|---|---|
| Postgres | none | Review: "Audit and ledger tables are append-only: `REVOKE UPDATE, DELETE` from the application role." |

25 CFR 543.20(a)(4)(ii) also keeps IT agents away from "Accounting, audit, and ledger entries". In Postgres that's the same grant: the roles operators and developers log in with can't write ledger tables.

Note for whoever wires squawk: its opt-in `ban-revoke` rule would fire on that exact migration. Its reason is breaking existing clients, which doesn't apply here, so suppress it on that statement with a comment citing NV TS3 §3.040(2).

### LOG-3. One clock, stored with its offset

- GLI-19 v4.0 §2.2.1-2.2.2, p.10: time-stamp "all transactions, games, and configuration changes", and keep all components "synchronized daily or operate on a common date and time reference".
- NV TS3 §3.050, p.1-2 and NV TS6 §6.160(3), p.7: same, with a 24-hour update in TS3.

| Stack | Check | Mapping |
|---|---|---|
| Postgres | proxy | squawk `prefer-timestamp-tz` (its docs page is `prefer-timestamptz`). On by default. Stored instants keep their offset. Says nothing about clock sync, which is ops. |
| others | none | Review: "Timestamps come from the database or one server clock, never the client." |

### LOG-4. Retention

- GLI-19 v4.0 §2.3.1(d), p.11: verification results kept "at least ninety days".
- NV TS6 §6.170(1), p.7: retain and display logged events "for a period of at least 90 days".

Ops. No row.

## Change control and review

### CHANGE-1. Have a written coding standard

- GLI-CMP v1.0 §3.1(c), p.4: change-control documentation covers "Coding standards and practices followed by the organization".
- GLI-GSF-1 v1.1 GIS-9.4.4, p.33: "The Gaming Enterprise must establish and document a method for developing software securely, which includes following industry standards and best practices for coding."
- GLI-GSF-1 v1.1 Appendix A, p.13-15: adopts CIS Critical Security Controls v8.1 by reference, including safeguard 16.12, "Implement Code-Level Security Checks".
- UK testing strategy §6: "source code should be sufficiently legible and structured to permit static code analysis and for the review of its functionality to be conducted with confidence". §6 is titled good practice, and footnote 8 lets a licensee take another approach if it can show that approach is reasonable.

This is where the repo fits. GLI asks you to have a coding standard and doesn't supply one. A copied-in config with cited rules is a reasonable answer to GIS-9.4.4. That makes these citations for the config as a whole, not for any single rule.

The same UK paragraph also says "all source files should contain sufficient commenting to explain file/class/function purpose". That fights the comment rule I write by, where a comment says why or it goes. Since §6 allows an alternative, it stays out, and a repo that submits to the Commission can say so in its change-control documentation.

### CHANGE-2. Independent review of critical changes

- UK testing strategy §6: "changes to critical modules need to be peer reviewed by appropriately skilled but independent developers".
- Ontario 5.53: "An appropriate audit trail of authority and management review of code for software shall be established."
- UK testing strategy Annex A: "Fairness elements would include any change to the RNG, scaling and mapping, or game rules ... (including how the rules are processed by the software)." A major update "will require external retesting by an approved test house".

| Stack | Check | Mapping |
|---|---|---|
| all | none | Review: "A change touching the RNG, scaler, paytable or ledger has a reviewer who didn't write it, and the PR says whether it needs lab retesting." |

### CHANGE-3. Segregated environments and duties

- NV MICS IT v9 #63(e)-(g), p.17: "Physical and logical segregation of the development and testing from the production environments", "those who develop/test code do not have access to introduce new or modified code into the production environment", and "Secured repositories for maintaining code history".
- GLI-GSF-1 v1.1 GIS-9.3.3, GIS-9.3.9, GIS-9.4.2, p.32-33; GLI-CMP v1.0 §3.1(b), (e), (f), p.4.
- 25 CFR 543.20(g)(1)-(2): "Only TGRA authorized or approved systems and modifications may be installed", with records of date, nature, approval evidence and who did it.
- 25 CFR 543.20(a)(3): "duties are adequately segregated and monitored to detect procedural errors and to prevent the concealment of fraud."

Branch protection, deploy permissions and a release log. Not mechanical in a source tree, so out of scope here per ADR 0003.

### CHANGE-4. Secure code review topics

- GLI-GSF-2 v1.0 Appendix E.5, p.23 lists what a source code security assessment covers: automated scanning, manual review of "transaction handling, game logic, and authentication systems", input validation against "SQL Injection and Cross-Site Scripting", error messages that don't leak system information, logs that "avoid logging sensitive data such as authentication credentials", RNG implementation, and dependencies "free from known vulnerabilities".
- GLI-19 v4.0 §B.2.3 note, p.110: GSF-2 "is not intended to be used in a prescriptive manner, but as a guide".
- Ontario 5.30: "All gaming systems and devices shall validate inputs before inputs are processed."

| Stack | Check | Mapping |
|---|---|---|
| Go | proxy | gosec `G201`, `G202` (SQL built with format strings or concatenation). |
| Python | proxy | Ruff `S608` (`hardcoded-sql-expression`). |
| TypeScript | none | No core or typescript-eslint rule. Parameterized queries through the driver; review. |
| all | none | Dependency audit (`pnpm audit`, `govulncheck`, `pip-audit`) is the static-analysis rung, not lint. |

GSF-2 calls itself a guide. It lists topics, not requirements, so it can back a review checklist but not a rule message.

## Nevada

Nevada publishes its own device and system standards and doesn't adopt GLI wholesale. The code-relevant text is in Technical Standards 1, 3 and 6 and the IT and Interactive Gaming MICS. Regulation 14.040 sets payout and display rules and defers the technical detail to the standards under 14.050. Regulation 5A and Regulation 6 say nothing at the code level. I read both. TS6 is from 2012 and has no RNG section, since Nevada interactive gaming is poker only.

Rows from Nevada, all covered above:

| ID | Nevada source | Row |
|---|---|---|
| NV-RNG | TS1 §1.400(1), (2), (4), p.15 | RNG-1, RNG-3 |
| NV-ADAPT | Reg 14.040(6), p.8 | RNG-4 |
| NV-VERIFY | TS1 §1.080(1), p.7-8; TS6 §6.140(2)-(4), p.6 | VERIFY-1 |
| NV-REPRO | Reg 14.400(7), p.28 | VERIFY-2 |
| NV-DEBUG | TS1 §1.080(4), p.8 | SHIP-1 |
| NV-SERVER | TS6 §6.140(1), p.6 | SHIP-2 |
| NV-NVRAM | TS1 §1.080(2), p.8 | DATA-1 |
| NV-METER | TS1 §1.800(1)(a), (d), (g), p.17 | MONEY-1, MONEY-2 |
| NV-LOG | TS6 §6.170, p.7; TS3 §3.140(12), p.4; MICS IT v9 #8(b), p.5 | LOG-1 |
| NV-IMMUTABLE | TS6 §6.170(3), p.7; TS3 §3.040(2), p.1 | LOG-2 |
| NV-CLOCK | TS3 §3.050, p.1-2; TS6 §6.160(3), p.7 | LOG-3 |
| NV-CHANGE | MICS IT v9 #63, p.17 | CHANGE-3 |

Where Nevada and 25 CFR 547 differ:

| Topic | Nevada | 25 CFR 547 |
|---|---|---|
| Statistical bar | Chi-squared at 95 percent confidence, TS1 §1.400(1) | 99 percent confidence, 547.14(b)(2). GLI-11 §3.2.2 and GLI-19 §5.2.2 also say 99. |
| CSPRNG | Required for devices approved from 2027-01-01, TS1 §1.400(2)(b) | Not named. Unpredictability "even if the algorithm and the past sequence of outputs are known", 547.14(c)(1) |
| Seeding | No static seed, TS1 §1.400(2)(a)(1). Notice 2012-51 asks for a time seed in milliseconds or finer. Both are for pre-2027 devices. | Timestamps combined with other inputs are allowed, 547.14(d)(2) |
| Scaling bias | No number. Notice 2012-51 puts scaling and mapping in scope. | No worse than 1 in 50 million, 547.14(f)(4) |
| Hash size | At least 160 bits on the device, TS1 §1.080(1)(a)(1). At least 128 for interactive systems, TS6 §6.140(3). SHA-1 and HMAC-SHA-1 required on demand. | "industry-standard methodology", SHA-1 given as an example, 547.8(f) |
| Meter width | At least 10 digits, TS1 §1.800(1)(a) | At least 8 decimal digits, 547.9(b)(1) |
| Rollover | Not addressed | Must not corrupt data, 547.9(c). GLI-11 requires rolling to zero. |
| Meter retention after power loss | 72 hours, TS1 §1.800(1)(g) | Not addressed. GLI-11 §2.10.5(a) says 30 days. |
| Debug modes | Allowed if announced on screen, TS1 §1.080(4) | Credit display may be hidden "In audit, configuration, recall and test modes", 547.9(d)(1)(i). Neither bans them. |

For lint purposes the only Nevada-specific consequences are the SHA-1 exception under VERIFY-1 and the 2027 CSPRNG date, which lines Nevada up with GLI-19 v4.0 on RNG-1.

## New Jersey

New Jersey writes its technical rules into the administrative code: 13:69O for internet and mobile gaming, 13:69N for sports wagering, 13:69E for gaming equipment. The official text sits on LexisNexis behind terms of use. I read the Cornell LII mirror instead, so every quote here is unverified against the official source.

| Citation | Quote | Row |
|---|---|---|
| [13:69O-1.8(i)](https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-13-69O-1-8) | "All adjustments to gaming system data made using stored procedures shall be recorded in an electronic log (Adjustments Log)", including "The initial and ending values of any data altered" | LOG-1 |
| 13:69O-1.8(h) | "Results of all authentication attempts shall be retained in an electronic log (Authentication Log) and accessible for a period of 90 days." | LOG-4 |
| [13:69O-1.4(q)](https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-13-69O-1-4) | "Manual adjustments by a casino licensee to Internet or mobile gaming data shall only be made by a software application approved by the Division." | LOG-1 |
| 13:69O-1.5(c) | "A server-based gaming system shall perform an authentication process on all control programs on demand and at least once every 24 hours." | VERIFY-1 |
| 13:69N-1.9(w) | A sports pool system must be able to prevent redemption "when the data related to the vouchers or tickets has been manually altered outside of the approved system procedures." | LOG-2 |
| [13:69E-1.28G(b)(5)-(6)](https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-13-69E-1-28G) | The RNG uses "a random seed that is determined by an uncontrolled event", and a smaller range is "rescaled using a method that ensures the occurrences of numbers within the shorter range are equally probable." | RNG-2, RNG-3 |
| [13:69E-1.28B(l)(2)-(3)](https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-13-69E-1-28B) | Control programs "Ensure the meter is reset to zero and restart its cycle once the meter maximum has been reached" and "Increment all meters in units equal to the denomination of the device or in" dollars and cents | MONEY-1, MONEY-2 |

13:69O-1.4(q) is the sharpest Postgres requirement in any source here. It means no ad hoc SQL against gaming data. Every manual change goes through an approved application, and 1.8(i) says that application logs before and after values. That's a review row and a database grant: the human roles get no `UPDATE` on gaming tables, only `EXECUTE` on the approved functions.

New Jersey agrees with GLI on rollover, which must happen, and goes further than 547.9(c), which only says it mustn't corrupt data. Its RNG text is older than GLI-19 v4.0 and never mentions cryptographic strength.

These bind New Jersey licensees only. Cite them as a second source for an idea that already has one, not as the reason a rule exists.

## Other sources checked

- BMM Testlabs publishes no coding or software standard. The nearest thing is a 2015 blog post, "What makes a good Random Number Generator?", which recommends rejecting out-of-range values when scaling. It's vendor advice, not citable as a standard.
- IGSA (the Gaming Standards Association's current name) publishes protocol and interface specs: G2S, S2S, GAT and others. They're members-only, regulator copies are confidential, and they're about wire formats, not code. gamingstandards.com now serves a certificate for another domain and a blank page.
- GLI-27 is network security best practice from 2013 and calls itself "not ... a direct regulatory standard". Nothing on code. The GLI-GSF series has taken its place on the standards page.
- GLI-11 is dated 2016. GLI-19 and GLI-33 were revised to v4.0 and v2.0 six days before I checked. Expect GLI-11 to follow.

## What I couldn't access or verify

- IGSA standards. Login required. I couldn't read GAT 3.5, which Nevada requires.
- ISO/IEC 27001:2022 Annex A text, which the UK RTS cites by control number only. Paid. The RTS list includes 8.25 (secure development life cycle) and leaves out 8.28 (secure coding). RTS §1.5 still says ISO 27001:2013, which contradicts §4.1-4.2 of the same document.
- The text of CIS Controls v8.1 safeguard 16.12. CIS gates the download behind a form. I'm citing the title as GLI-GSF-1 prints it.
- The official New Jersey text on LexisNexis. Every NJ quote is from the Cornell LII mirror.
- Malta MGA, Victoria and the Australia/New Zealand gaming machine standard, eCOGRA and ITF. Not checked.
- NV Technical Standard 5 (kiosks). Not read. TS2 and TS4 are no longer listed.
- Every GLI and UK quote here is a sentence or two. GLI states no reuse terms, and the UK site says copying needs prior approval. Ontario allows "unsubstantial excerpts" with credit. Short quotes with a link are the most I'd put in a rule message.

## Answer

Partly. No gaming regulator or lab publishes a coding standard. GLI, the NIGC, Nevada, New Jersey, the UK and Ontario publish product and operations requirements, and GLI explicitly asks the operator to bring its own coding standard (GLI-CMP §3.1(c), GLI-GSF-1 GIS-9.4.4). Of the 23 rows above, 10 map to something a tool can catch in at least one stack, and every one of those is a proxy. Nothing is exact. The rest is review wording or process.

Worth adding to `applicability.json` `sources`, because they're free, public, stable and quotable by section:

- 25 CFR Part 547, via eCFR. Public domain, and it has the only numeric bias threshold (547.14(f)(4)).
- GLI-19 v4.0. Free, current, the most detailed RNG and audit-log text, and widely adopted.
- NV Technical Standard 1. Free, and has the 2027 CSPRNG date and the SHA-1 requirement.

GLI-11 is worth citing alongside GLI-19 for meters and rollover until it's revised. Ontario's standards are the only source that says "Development code shall not be present in the production environment", and its Crown copyright terms are the friendliest after eCFR. The UK RTS is useful but its terms say copying needs approval. 543.20 and the MICS are process controls, not code.

Nevada has its own standards, not GLI's, and they're free. TS1 is worth a source entry for RNG-1, and the rest of Nevada mostly agrees with GLI and 547 at a looser bar (95 percent confidence, no rollover rule). Its one sharp edge is the SHA-1 and HMAC-SHA-1 requirement for GAT, which needs a cited exception in any repo that implements it. New Jersey is the strongest source for the no-ad-hoc-SQL audit row (13:69O-1.4(q) and 1.8(i)), but I could only read it through a mirror, so it shouldn't go in `sources` until it's checked against the official text.

All of these bind only their own licensees: Class II tribal operations for 547, Nevada or New Jersey licensees for theirs. A rule built from them is a gaming rule, not a general safety rule. It cites the source for the idea, ships off by default, and is turned on by the repos that need it.

Build first:

1. RNG-1, ban the weak PRNG: a plugin rule, `no-weak-random`, rather than core `no-restricted-properties` on `Math.random`, since a repo's own setting for a shared core rule key replaces ours. Then gosec `G404` and Ruff `S311`. All proxies, cites GLI-19 §5.3.1, NV TS1 §1.400(2)(b) and 547.14(c)(1).
2. RNG-2, modulo bias: a new rule per language pointing at `crypto.randomInt`, `crypto/rand.Int` and `secrets.randbelow`. Cites 547.14(f)(2) and (f)(4), and GLI-19 §5.2.3(a).
3. MONEY-2, meter width: squawk `prefer-bigint-over-int`. Existing rule, proxy, cites 547.9(b)(1) and GLI-11 §5.4.1. Already on in squawk's defaults, so the gaming layer adds nothing for Postgres here.
4. LOG-1, before/after audit trail: a review row now, and a `sqlc vet` rule against direct `UPDATE` or `DELETE` on ledger tables later. Six sources agree on it, and New Jersey adds that manual changes go only through an approved application.
5. MONEY-1, no float money: new rules in every stack. The citation is a proxy too, since no source says "integer". Label the rule mine, with the meter-unit text as where the idea comes from.

Where the sources disagree or leave it open:

- Discarding RNG values. 547.14(f)(2) and GLI-19 §5.2.3(a) allow discarding to remove bias. UK RTS 7B guidance says out-of-range values may be discarded but "should result in an error being logged". Ontario 4.26 says outcomes shall not be "discarded ... through a secondary decision". Rejection sampling inside the scaler fits the first two. Whether it needs a log line under the UK text is open.
- Statistical confidence: 95 percent in Nevada, 99 percent in 547 and GLI.
- Hash strength: 128 bits in GLI-19 and NV TS6, 160 bits in NV TS1, SHA-1 as an acceptable example in 547 and required for GAT in Nevada. Modern linters flag SHA-1, so any repo implementing GAT needs a cited exception.
- Rollover: GLI and New Jersey require it, 547 tolerates it, Nevada is silent.
- Debug code: Ontario bans it from production, Nevada allows it on the device if announced.
- Integer money: nobody says it. Every source implies fixed units, and the float ban is my inference.
