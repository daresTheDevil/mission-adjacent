# 0014. PowerShell: PSScriptAnalyzer fetched by hash, frozen by counts

Date: 2026-12-10
Status: accepted
Enforceability: static-lint (the settings, the pin and `verify:powershell`), review (the choices)

## Context

[0010](0010-every-stack-copied-in-with-a-rigor.md) covers TypeScript, Postgres, Go and Python. PowerShell isn't in it, so a repo's PowerShell gets no lint here. PSScriptAnalyzer is the linter for it. The reading behind this is in [research/powershell.md](../research/powershell.md), checked on 2026-12-10 with PSScriptAnalyzer 1.25.0 and pwsh 7.6.11.

- There's no install command that pins bytes. `Install-PSResource -Version 1.25.0` pins a version and trusts whatever the Gallery serves. Its `-AuthenticodeCheck` is Windows only.
- The Gallery nupkg is a zip that runs straight from the unzipped folder. It's 14.6 MB, and about 300 MB unpacked. Almost all of that is `compatibility_profiles/`, which only the four `UseCompatible*` rules read.
- PSScriptAnalyzer has no suppressions file, no baseline and no "new problems only" mode. The nearest thing, `SuppressMessageAttribute`, goes in the code and works per function or per script, not per line.
- 1.25.0's manifest refuses pwsh below 7.4.6, though its docs say 7.2.11.
- Some rules don't run from `IncludeRules` alone. UseConsistentParameterSetName and UseSingleValueFromPipelineParameter also need `Enable = $true`.
- PSScriptAnalyzer has no rule for function length, complexity, parameter count or recursion. TypeScript and Go baselines have all four.

## Decision

- Scope. PowerShell is the fifth stack, linted with PSScriptAnalyzer 1.25.0 at baseline and strict. It lints `.ps1`, `.psm1` and `.psd1`. The lint runs on pwsh 7.4.6 or later. The code it lints can target Windows PowerShell 5.1. DSC rules and formatting rules are out.
- Delivery. The installer copies a wrapper, `mission-adjacent/psscriptanalyzer.ps1`, and writes `PSScriptAnalyzerSettings.psd1` at the root, where PSScriptAnalyzer looks for it, and the name the VS Code extension defaults to. The wrapper downloads the 1.25.0 nupkg from the Gallery and refuses it unless its sha256 matches the one in the script. It unzips it into a cache outside the repo, minus `compatibility_profiles/`, about 7.5 MB. The bytes are checked at download, then trusted, the way Go trusts its module cache. `PSSCRIPTANALYZER_URL` points it at a mirror. The hash still has to match.
- Freezing. Counts per file and rule, in `powershell-suppressions.json`, the same shape as `eslint-suppressions.json`. The check fails when a count grows, and lists every problem of that rule in that file, since there's no telling which is new. It also fails when a count drops, until `-Prune` writes the lower number, like ESLint's unused suppressions.
- `-Base <ref>` fails CI when the suppressions file grew since the base branch. It follows renamed files. Rules the settings run now and the base's didn't are let through, since an update freezes those.
- Updates. A rerun runs `-Prune -Previous <old settings>`. It lowers counts, and freezes what rules the new settings add find. Growth in a rule the old settings ran is refused, since CI should have caught it.
- Parse errors. PSScriptAnalyzer reports them under the parser's ID, like `MissingEndCurlyBrace`, which no settings file lists. The first install freezes them with everything else. After that they're never let in: `-Prune` and `-Base` treat them as old rules. A file that doesn't parse gets no other lint, so it shouldn't slip in quietly.
- Rigor. Baseline is 33 rules: credentials and secrets, `Invoke-Expression`, unencrypted auth, broken hashes, empty catch blocks, the three globals rules, and 22 rules that catch code that runs and does the wrong thing. Strict adds 10: aliases, positional parameters, `Write-Host`, WMI cmdlets, unapproved verbs, parameter kinds, the two ShouldProcess rules, and the two dead code rules.
- The dead code rules are strict. UseDeclaredVarsMoreThanAssignments and ReviewUnusedParameter can't see a read through PowerShell's dynamic scope or across Pester blocks (issues 946 and 1472, both open). On the noise run below they were 86% of dbatools' baseline findings and 75% of winutil's. A Pester 5 test file trips them by design, and baseline is meant to stay quiet on new code. They're proxies.
- Settings list every rule by name in `IncludeRules`, so a PSScriptAnalyzer bump can't turn new ones on. The off-by-default ones get `Enable = $true` under `Rules`. Strict sets `ParametersKind = 'ParamBlock'`. It's the one style rule in strict, and it's there for a reason past style: inline parameters, `function f($a)`, can't carry `[CmdletBinding()]`, so a function declared that way can't get `-WhatIf` or common parameters later without a rewrite.
- The wrapper runs under its own strict settings, since every target repo lints it. `verify:powershell` checks that, plus a bad and a good sample per rule.
- Applicability. A core row with a TypeScript verdict needs a PowerShell one. Layer rows are exempt, since PowerShell has no layers. 22 rules map to P10-10 as a proxy, 20 of the wrong-result ones and the two dead code rules, the way Go maps govet and staticcheck there. ASVS 1.3.2, 11.4.1 and 12.3.1 are new rows with PowerShell verdicts only. 12 rules sit in `notFromAStandard`.

Left off, and why:

- Formatting: PlaceOpenBrace, PlaceCloseBrace, UseConsistentWhitespace, UseConsistentIndentation, AlignAssignmentStatement, UseCorrectCasing. PSScriptAnalyzer groups them in its own `CodeFormatting.psd1`. A formatter's job.
- Style: AvoidTrailingWhitespace, AvoidLongLines, AvoidSemicolonsAsLineTerminators, AvoidUsingDoubleQuotesForConstantString, AvoidExclaimOperator.
- DSC, all 7 rules. Out of scope.
- UseCompatibleCmdlets, UseCompatibleCommands, UseCompatibleSyntax, UseCompatibleTypes. They need target platform profiles, the 300 MB the wrapper skips.
- UseConstrainedLanguageMode. Whether it applies depends on where the script runs.
- Manifest rules: MissingModuleManifestField, UseToExportFieldsInManifest, AvoidUsingDeprecatedManifestFields. They're about publishing to the Gallery.
- Help and naming: UseUTF8EncodingForHelpFile, ProvideCommentHelp, UseOutputTypeCorrectly, UseSingularNouns.
- UseBOMForUnicodeEncodedFile. Only Windows PowerShell 5.1 misreads UTF-8 without a BOM.
- UsePSCredentialType. Only matters to PowerShell 4.0 and earlier.

## Noise

Strict over three public repos, with the wrapper's `-All -Json`, on 2026-12-10. Baseline counts are the strict findings filtered to baseline's rules. Rules don't depend on each other, so that's the same as a baseline run.

| Repo | Commit | Files | Lines | Baseline | per 1,000 lines | Strict | per 1,000 lines | Time |
|---|---|---|---|---|---|---|---|---|
| [dataplat/dbatools](https://github.com/dataplat/dbatools) | `0e345b1` | 1,794 | 340,174 | 735 | 2.2 | 5,713 | 16.8 | 51 s |
| [ChrisTitusTech/winutil](https://github.com/ChrisTitusTech/winutil) | `763bf3a` | 199 | 30,650 | 141 | 4.6 | 754 | 24.6 | 14 s |
| [lazywinadmin/PowerShell](https://github.com/lazywinadmin/PowerShell) | `521a4e9` | 142 | 13,559 | 36 | 2.7 | 138 | 10.2 | 6 s |

- Before the dead code rules moved, baseline was 5,272 for dbatools and 575 for winutil.
- The biggest baseline rules left: ConvertToSecureStringWithPlainText, 229 in dbatools, 208 of them in tests. AvoidGlobalVars, 120 in winutil, a WPF app that shares state through one global. Both stay. Existing ones get frozen.
- lazywinadmin has 2 files that don't parse. They'd be frozen at install.
- The time is a warm cache on a laptop. The first run adds the 14.6 MB download.

The per-rule table is in [research/powershell.md](../research/powershell.md).

## Alternatives

- `Install-PSResource -Version 1.25.0` in CI. Rejected. Nothing checks the bytes, and a replaced package installs fine.
- The PSScriptAnalyzer on GitHub's runner images. Rejected. The image installs whatever the Gallery has on build day, unpinned, and other CI has none.
- Commit the module into the target repo. Rejected. Binaries in someone else's repo, 300 MB whole, or 7.5 MB without the profiles.
- Freeze by commit and changed lines, like Go in [0012](0012-go-lint-delivery-and-freezing.md). Rejected. PSScriptAnalyzer has no diff filter, so the wrapper would parse git diffs itself, and CI would need full history.
- `SuppressMessageAttribute` on every existing problem. Rejected. It edits other people's code, works per function at best, and can't suppress a parse error.
- Keep the dead code rules at baseline, as Go does with `unused`. Rejected on the numbers above. Go's `unused` can't be wrong about scope. These can.
- Write the missing length, complexity and parameter count rules now. Not in this decision. PSScriptAnalyzer takes custom rules as PowerShell modules, and each would need its own samples and noise run.

## Consequences

- PowerShell baseline is weaker than TypeScript and Go baseline. Nothing limits function length, complexity, parameter count or recursion until someone writes those rules.
- CI fetches from powershellgallery.com on a cold cache, or from a mirror. 0010 says a target's CI fetches nothing from this repo, and it still doesn't. Go already fetches golangci-lint through the module proxy.
- A PowerShell target needs pwsh 7.4.6 or later, locally and in CI. The installer refuses older.
- The cache is trusted after the first download. On a runner that keeps it between jobs, a job that can write to it decides what the next job runs. Don't share it between jobs that trust each other differently, like fork PRs and release builds.
- What the freeze misses, in adopting.md: counts are per file and rule, so fixing one problem and adding another of the same rule in the same file passes. A renamed file's counts don't follow it, and `-Prune` won't move them, so the key gets renamed by hand. `-Base` follows the rename. Code moved to another file brings its problems with it, and fails.
- The installer doesn't remove its PowerShell files when a repo no longer has any PowerShell. Delete them by hand.
- Every PSScriptAnalyzer bump changes the version and hash in the wrapper, rechecks the rule list against `IncludeRules`, reruns the samples and gets a noise run. A rerun of the installer prunes with the old settings as `-Previous`.
- The three new ASVS rows have no TypeScript or Go verdicts yet.
