# PowerShell with PSScriptAnalyzer

Question: what does a PowerShell stack look like here, at baseline and strict, with PSScriptAnalyzer pinned by the installer, old problems frozen and new code held to the bar?

Checked on 2026-12-10.

What shipped: the installer copies a wrapper, `scripts/psscriptanalyzer.ps1`, that fetches the 1.25.0 nupkg from the Gallery and refuses it unless the sha256 matches. Both refuse pwsh older than 7.4.6. Since PSScriptAnalyzer has no baseline of its own, existing problems are frozen as per-file, per-rule counts in `powershell-suppressions.json`, the same shape as `eslint-suppressions.json`. The wrapper sets its own exit code and writes its own JSON instead of using `-EnableExit`. ReviewUnusedParameter and UseDeclaredVarsMoreThanAssignments moved from baseline to strict after the noise run in section 11. [ADR 0014](../adr/0014-powershell-delivery-and-freezing.md) has the reasons.

PSScriptAnalyzer 1.25.0 is current. It's one zip with no dependencies, 75 rules and a settings file that's data only. What it doesn't have matters more: no baseline, no per-rule severity, no line-level suppression, no JSON output, and an exit code that counts every record. All of that has to live in a wrapper. Two of its always-on rules can't follow PowerShell's dynamic scope or Pester's blocks, and on dbatools they were 4,537 of 5,272 findings at the first baseline.

Every claim below links to its source or says "seen", meaning I ran it. Anything I didn't check says "Unverified".

## Sources

| Source | Version, date | URL | Notes |
|---|---|---|---|
| PSScriptAnalyzer | 1.25.0, 2026-03-20, commit `f05704df81b2aca17dc027ee39b3fce106d418fc` | [release](https://github.com/PowerShell/PSScriptAnalyzer/releases/tag/1.25.0), [source at tag](https://github.com/PowerShell/PSScriptAnalyzer/tree/1.25.0) | MIT. Source read from a shallow clone of the tag. |
| PSScriptAnalyzer nupkg | 1.25.0 | [Gallery](https://www.powershellgallery.com/api/v2/package/PSScriptAnalyzer/1.25.0) | 14,658,674 bytes, sha256 `14e634c828eb98efb9f40b2918ba90f139ed5eccdf663a2a747736d996995d60` (seen). |
| Microsoft Learn docs | fetched 2026-12-10 | [overview](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/overview), [Invoke-ScriptAnalyzer](https://learn.microsoft.com/en-us/powershell/module/psscriptanalyzer/invoke-scriptanalyzer), [using](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/using-scriptanalyzer), [rules](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/rules/readme) | Fetched as Markdown (`Accept: text/markdown`). The rules page says `updated_at: 2026-07-23`. |
| PowerShell | 7.6.11 on macOS | | What I ran everything on. |
| GitHub runner images | Ubuntu 24.04 image `20261129.29.1`, 26.04 image `20261129.15.1` | [actions/runner-images](https://github.com/actions/runner-images) | Read only. |
| Noise repos | see section 11 | | Shallow clones. |

How I ran things: pwsh 7.6.11 on macOS. The nupkg unzipped into a scratch folder and imported by path. Rule behavior marked seen came from running `Invoke-ScriptAnalyzer` on test scripts. The noise run used the wrapper's `-All -Json` with the strict settings, on a laptop with a warm cache.

## 1. Latest release and supported PowerShell versions

Latest is 1.25.0, published 2026-03-20.

- The GitHub releases API lists `1.25.0` as newest, `published_at` `2026-03-20T19:39:32Z`, `prerelease: false`. The one before is `1.24.0` from 2025-03-18.
- The Gallery OData feed, `https://www.powershellgallery.com/api/v2/Packages(Id='PSScriptAnalyzer',Version='1.25.0')`, has `IsLatestVersion true` and `IsAbsoluteLatestVersion true`. The second counts prereleases, so there's no newer preview either.
- `main` is 19 commits ahead of the tag, so 1.26 isn't out.

The docs and the code disagree on supported versions. The [overview](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/overview) says "Windows PowerShell 5.1 or greater" and "PowerShell 7.2.11 or greater on Windows/Linux/macOS". The [manifest](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/PSScriptAnalyzer.psd1) has `PowerShellVersion = '5.1'`, and the Gallery page says the same.

The loader, [`PSScriptAnalyzer.psm1`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/PSScriptAnalyzer.psm1) lines 13-21, refuses anything below 7.4.6 on PowerShell 6 and later. The shipped nupkg has the same line.

```powershell
[Version] $minimumPowerShellCoreVersion = '7.4.6'
if ($PSVersionTable.PSVersion.Major -ge 6) {
    ...
    if ($PSVersionTable.PSVersion -lt $minimumPowerShellCoreVersion) {
        throw "Minimum supported version of PSScriptAnalyzer for PowerShell Core is $minimumPowerShellCoreVersion but current version is '$($PSVersionTable.PSVersion)'. Please update PowerShell Core."
```

So it needs Windows PowerShell 5.1, or PowerShell 7.4.6 or later. That's read from source. I didn't run it on an older pwsh. The 1.25.0 release notes include "Update version check in PSScriptAnalyzer.psm1 to align with SMA version for PowerShell 7" (PR 2107). [Issue 2087](https://github.com/PowerShell/PSScriptAnalyzer/issues/2087), closed not planned, shows 1.24.0 broke CI on old pwsh images the same way. One commenter: "I had to pin script analyzer version at 1.23.0 for now."

## 2. Pinning and the package

Gallery URL: `https://www.powershellgallery.com/api/v2/package/PSScriptAnalyzer/1.25.0` redirects (`302`) to `https://devopsgallerystorage.blob.core.windows.net/packages/psscriptanalyzer.1.25.0.nupkg`. Use `curl -L`. 14,658,674 bytes, sha256 `14e634c828eb98efb9f40b2918ba90f139ed5eccdf663a2a747736d996995d60` (seen).

GitHub has the same file as a release asset: `https://github.com/PowerShell/PSScriptAnalyzer/releases/download/1.25.0/PSScriptAnalyzer.1.25.0.nupkg`. Releases 1.20.0 through 1.25.0 each have one `.nupkg`. 1.19.x also had a `.zip`.

Checksums:

- The Gallery web page shows no hash. The OData feed has `PackageHash 5/tXMmLmBLqymRSuYpIdJLl8L4i1GbQSd7QD72zhY/FLfRs23HNEmmjlrlqNlQKJGxDCZBMf0YE63ym/ExwWYw==`, `PackageHashAlgorithm SHA512`, base64.
- The GitHub release notes have no checksum. The releases API returns `"digest": "sha256:14e634c8…5d60"` for the 1.25.0 asset, the same value I saw on the Gallery download. For 1.24.0 and older, `digest` is `null`.
- That the GitHub file is byte-identical to the Gallery one is Unverified. My first pass recorded the same sha256 for both downloads. I didn't repeat the GitHub one.
- For a pin, hard-code the sha256 and check it after download. It's the only check that doesn't trust a server's answer on the day.

The nupkg is a zip (seen). It has 53 entries, with `PSScriptAnalyzer.psd1` and `.psm1` at the root next to `PSv7/` (the PowerShell 7 DLLs), `Settings/`, `compatibility_profiles/` and `en-US/`. It imports and runs from the unzipped folder, 75 rules (seen). Unpacked it's about 300 MB, almost all of it `compatibility_profiles/`, which only the UseCompatible* rules read. The wrapper skips that folder when it extracts.

The NuGet extras are `_rels/`, `package/`, `[Content_Types].xml`, `PSScriptAnalyzer.nuspec` and `.signature.p7s`. The [manual download page](https://learn.microsoft.com/en-us/powershell/gallery/how-to/working-with-packages/manual-download) says to remove them, and warns the result isn't the same as `Install-Module`. The package has no dependencies, per the Gallery page.

Commands that install an exact version (docs quoted, not run):

- [`Save-PSResource`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/save-psresource) and [`Install-PSResource`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/install-psresource): "Using `1.0.0.0` as the version doesn't yield versions 1.0.0.0 and higher ... the value is considered to be the required version." `-TrustRepository` skips the prompt.
- [`Save-Module`](https://learn.microsoft.com/en-us/powershell/module/powershellget/save-module), PowerShellGet 2.x: `-RequiredVersion` "Specifies the exact version number of the module to save."
- `-AuthenticodeCheck` on the PSResourceGet cmdlets is Windows only, per the docs.
- Whether either PSResourceGet cmdlet checks the Gallery's `PackageHash` is Unverified. Treat them as trusting the feed.

Signing, inspected with openssl. Unverified: I didn't validate the chain or the Authenticode hashes.

- The nupkg's `.signature.p7s` has commitment type `id-smime-cti-ets-proofOfOrigin`, a NuGet author signature, signer `CN=Microsoft Corporation`, issued by `DigiCert Trusted G4 Code Signing RSA4096 SHA384 2021 CA1`.
- The PSScriptAnalyzer and CrossCompatibility DLLs carry Authenticode from `CN=Microsoft Corporation`, issuer `Microsoft Code Signing PCA 2011`. `Newtonsoft.Json.dll` is `CN=Json.NET (.NET Foundation)`, `PSv7/Pluralize.NET.dll` is `CN=Microsoft 3rd Party Application Component`.
- The `.psd1`, `.psm1` and `Settings/*.psd1` files each have a `# SIG # Begin signature block`.

## 3. Settings file

Allowed keys, from the [Invoke-ScriptAnalyzer notes](https://learn.microsoft.com/en-us/powershell/module/psscriptanalyzer/invoke-scriptanalyzer): CustomRulePath, ExcludeRules, IncludeDefaultRules, IncludeRules, RecurseCustomRulePath, Rules, Severity.

The source agrees. `parseSettingsHashtable` in [`Settings.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Settings.cs) lines 381-446 throws `WrongKeyHashTable` on any other key, so a typo fails loudly. `IncludeDefaultRules` and `RecurseCustomRulePath` must be real booleans.

- The file goes through `Parser.ParseFile` and `SafeGetValue()`. Data only, no expressions.
- `IncludeRules` and `ExcludeRules` take wildcards. A rule in both is excluded.
- A `PSScriptAnalyzerSettings.psd1` in the project root is found when you pass the root as `-Path` ([using](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/using-scriptanalyzer)). `-Settings` wins.
- The docs say the file takes precedence over the command line. In the source, `IncludeDefaultRules` and `RecurseCustomRulePath` on the command line override the file (`InvokeScriptAnalyzerCommand.cs` lines 323-330), and `CustomRulePath` values are unioned.

`Rules` and `Enable`. Only rules that derive from `ConfigurableRule` read `Rules`, and `Enable` defaults to false ([`ConfigurableRule.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Generic/ConfigurableRule.cs)). AvoidOverwritingBuiltInCmdlets, AvoidUsingPositionalParameters, ProvideCommentHelp and UseSingularNouns set it to true in their constructors. `IsRuleEnabled` in [`ScriptAnalyzer.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/ScriptAnalyzer.cs) lines 1923-1977 checks it after the include and exclude match:

```csharp
private static bool IsRuleEnabled(IRule rule)
{
    var configurableRule = rule as ConfigurableRule;
    return configurableRule == null || configurableRule.Enable;
}
```

So a configurable rule that's off by default doesn't run because it's in `IncludeRules`. It needs `Rules = @{ PSRuleName = @{ Enable = $true } }` too. Seen for UseConsistentParameterSetName and UseSingleValueFromPipelineParameter. UseConsistentParametersKind has `Enable = false` in its source as well. The shipped `Settings/CodeFormatting.psd1` does both, an `IncludeRules` list plus `Enable = $true` per rule.

`ConfigureRule` wraps property setting in a bare `catch { SetDefaultValues(); }`, commented "we do not know how to handle an exception in this case yet!" A bad value for one property quietly resets all of that rule's properties, `Enable` included. Read from source, not run.

No per-rule severity override. There's no key for it, `Rules` only feeds `ConfigurableRuleProperty` properties, and `Severity` is a filter. Open [issue 1515](https://github.com/PowerShell/PSScriptAnalyzer/issues/1515), "Should rule severity be configurable ?", from 2020, and open [issue 1534](https://github.com/PowerShell/PSScriptAnalyzer/issues/1534), "Switch to elevate warning to errors". Unverified beyond the source and those issues. The workaround is a wrapper that filters on `RuleName` and decides pass or fail itself.

`Severity` doesn't do what the docs say. The docs say it "selects rule violations with the specified severity". `IsSeverityAllowed` compares `rule.GetSeverity()`, the rule's declared severity, and decides which rules run. Open [issue 2156](https://github.com/PowerShell/PSScriptAnalyzer/issues/2156): "In reality the parameter filters rules and not diagnostics". A maintainer replied "Good spot" on 2026-03-31. It matters because some rules emit a different severity than they declare: PossibleIncorrectUsageOfAssignmentOperator declares Information and emits Warning (`Rules/PossibleIncorrectUsageOfAssignmentOperator.cs` lines 70, 80, 140). Read from source, not run.

## 4. Built-in rules in 1.25.0

The [learn rules page](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/rules/readme) lists 75, and 75 load from the package (seen). The names match `docs/Rules/README.md` at the tag. Six severities differ between the two: AvoidTrailingWhitespace, AvoidUsingPositionalParameters, DSCUseVerboseMessageInDSCResource, PossibleIncorrectUsageOfAssignmentOperator, ReservedCmdletChar and UseCompatibleSyntax. Against `GetSeverity()` in the source, the learn page is right and the in-repo README is stale.

At run time the rule name gets a `PS` prefix, `PSAvoidUsingWriteHost`. DSC rules use `PSDSC`, so `PSDSCUseIdenticalParametersForDSC`.

Columns: Default is "Always" when the rule has no `Enable` switch and runs unless excluded, otherwise the `Enable` default. Kind: F is in the shipped `Settings/CodeFormatting.psd1`, D is a DSC rule (`Settings/DSC.psd1` is `IncludeRules=@('PSDSC*')`), s is my label for other style rules.

| Rule | Sev | Default | Config | Kind |
|---|---|---|---|---|
| AlignAssignmentStatement | Warning | Off | Yes | F |
| AvoidAssignmentToAutomaticVariable | Warning | Always | | |
| AvoidDefaultValueForMandatoryParameter | Warning | Always | | |
| AvoidDefaultValueSwitchParameter | Warning | Always | | |
| AvoidExclaimOperator | Warning | Off | Yes | s |
| AvoidGlobalAliases | Warning | Always | | |
| AvoidGlobalFunctions | Warning | Always | | |
| AvoidGlobalVars | Warning | Always | | |
| AvoidInvokingEmptyMembers | Warning | Always | | |
| AvoidLongLines | Warning | Off | Yes | s |
| AvoidMultipleTypeAttributes | Warning | Always | | |
| AvoidNullOrEmptyHelpMessageAttribute | Warning | Always | | |
| AvoidOverwritingBuiltInCmdlets | Warning | On | Yes | |
| AvoidReservedWordsAsFunctionNames | Warning | Always | | |
| AvoidSemicolonsAsLineTerminators | Warning | Off | Yes | s |
| AvoidShouldContinueWithoutForce | Warning | Always | | |
| AvoidTrailingWhitespace | Information | Always | | s |
| AvoidUsingAllowUnencryptedAuthentication | Warning | Always | | |
| AvoidUsingBrokenHashAlgorithms | Warning | Always | | |
| AvoidUsingCmdletAliases | Warning | Always | Yes, no Enable | |
| AvoidUsingComputerNameHardcoded | Error | Always | | |
| AvoidUsingConvertToSecureStringWithPlainText | Error | Always | | |
| AvoidUsingDeprecatedManifestFields | Warning | Always | | |
| AvoidUsingDoubleQuotesForConstantString | Information | Off | Yes | s |
| AvoidUsingEmptyCatchBlock | Warning | Always | | |
| AvoidUsingInvokeExpression | Warning | Always | | |
| AvoidUsingPlainTextForPassword | Warning | Always | | |
| AvoidUsingPositionalParameters | Information | On | Yes | |
| AvoidUsingUsernameAndPasswordParams | Error | Always | | |
| AvoidUsingWMICmdlet | Warning | Always | | |
| AvoidUsingWriteHost | Warning | Always | | |
| DSCDscExamplesPresent | Information | Always | | D |
| DSCDscTestsPresent | Information | Always | | D |
| DSCReturnCorrectTypesForDSCFunctions | Information | Always | | D |
| DSCStandardDSCFunctionsInResource | Error | Always | | D |
| DSCUseIdenticalMandatoryParametersForDSC | Error | Always | | D |
| DSCUseIdenticalParametersForDSC | Error | Always | | D |
| DSCUseVerboseMessageInDSCResource | Information | Always | | D |
| MisleadingBacktick | Warning | Always | | |
| MissingModuleManifestField | Warning | Always | | |
| PlaceCloseBrace | Warning | Off | Yes | F |
| PlaceOpenBrace | Warning | Off | Yes | F |
| PossibleIncorrectComparisonWithNull | Warning | Always | | |
| PossibleIncorrectUsageOfAssignmentOperator | Information | Always | | |
| PossibleIncorrectUsageOfRedirectionOperator | Warning | Always | | |
| ProvideCommentHelp | Information | On | Yes | |
| ReservedCmdletChar | Warning | Always | | |
| ReservedParams | Error | Always | | |
| ReviewUnusedParameter | Warning | Always | Yes, no Enable | |
| ShouldProcess | Warning | Always | | |
| UseApprovedVerbs | Warning | Always | | |
| UseBOMForUnicodeEncodedFile | Warning | Always | | |
| UseCmdletCorrectly | Warning | Always | | |
| UseCompatibleCmdlets | Warning | Always | Yes, no Enable | |
| UseCompatibleCommands | Warning | Off | Yes | |
| UseCompatibleSyntax | Error | Off | Yes | |
| UseCompatibleTypes | Warning | Off | Yes | |
| UseConsistentIndentation | Warning | Off | Yes | F |
| UseConsistentParameterSetName | Warning | Off | Yes | |
| UseConsistentParametersKind | Warning | Off | Yes | |
| UseConsistentWhitespace | Warning | Off | Yes | F |
| UseConstrainedLanguageMode | Warning | Off | Yes | |
| UseCorrectCasing | Information | Off | Yes | F |
| UseDeclaredVarsMoreThanAssignments | Warning | Always | | |
| UseLiteralInitializerForHashtable | Warning | Always | | |
| UseOutputTypeCorrectly | Information | Always | | |
| UseProcessBlockForPipelineCommand | Warning | Always | | |
| UsePSCredentialType | Warning | Always | | |
| UseShouldProcessForStateChangingFunctions | Warning | Always | | |
| UseSingleValueFromPipelineParameter | Warning | Off | Yes | |
| UseSingularNouns | Warning | On | Yes | |
| UseSupportsShouldProcess | Warning | Always | | |
| UseToExportFieldsInManifest | Warning | Always | | |
| UseUsingScopeModifierInNewRunspaces | Warning | Always | | |
| UseUTF8EncodingForHelpFile | Warning | Always | | |

"Yes, no Enable" is the repo README's footnote 2: "The rule has a configurable property, but the rule can't be disabled like other configurable rules." In the source, AvoidAlias, ReviewUnusedParameter and UseCompatibleCmdlets are plain `IScriptRule`. Footnote 1 marks AvoidGlobalAliases and AvoidMultipleTypeAttributes as "not available on all PowerShell versions, editions, or OS platforms."

New in 1.25.0, per the release notes: AvoidReservedWordsAsFunctionNames, UseConsistentParametersKind, UseConsistentParameterSetName, UseSingleValueFromPipelineParameter, and UseConstrainedLanguageMode (optional).

What some rules check, from the 1.25.0 source, with a sample built around each (seen):

- AvoidUsingPositionalParameters fires on 3 or more positional arguments (`moreThanTwoPositional`, [`Helper.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Helper.cs) line 631). Native applications are skipped.
- AvoidUsingBrokenHashAlgorithms only checks a constant `-Algorithm MD5` or `SHA1` on a command. .NET hash classes pass.
- AvoidUsingPlainTextForPassword matches parameter names containing Password, Passphrase, Cred or Credential, case-insensitive, typed `[string]`, `[object]`, untyped, or arrays of those (`Rules/AvoidUsingPlainTextForPassword.cs` lines 34-55). `$CredentialPath`, `$PasswordFile` and `$Credits` all match.
- AvoidGlobalAliases and AvoidGlobalFunctions only fire in `.psm1` files (`Helper.IsModuleScript`).
- ReservedCmdletChar needs `[CmdletBinding()]` and an `Export-ModuleMember`.

Two rules only matter to old PowerShell. UsePSCredentialType is for PowerShell 4.0 and earlier. UseBOMForUnicodeEncodedFile is for Windows PowerShell 5.1.

## 5. Invoke-ScriptAnalyzer

Doc: [Invoke-ScriptAnalyzer](https://learn.microsoft.com/en-us/powershell/module/psscriptanalyzer/invoke-scriptanalyzer).

- `-Recurse` walks subdirectories. There's no exclude-path parameter. Open [issue 561](https://github.com/PowerShell/PSScriptAnalyzer/issues/561) asks for one, open issue 1230 for an ignore list in the settings file.
- `-Settings` takes a `.psd1` path, a hashtable, or a preset name: CmdletDesign, CodeFormatting, CodeFormattingAllman, CodeFormattingOTBS, CodeFormattingStroustrup, DSC, PSGallery, ScriptFunctions, ScriptingStyle, ScriptSecurity.
- File types: `BuildScriptPathList` in `ScriptAnalyzer.cs` lines 1753-1790 takes `.ps1`, `.psm1` and `.psd1`, case-insensitive. The `-Path` help mentions only the first two.
- `-ReportSummary` writes to the host, not the output stream.

`-EnableExit`. Unverified, read from source only. The docs say it "returns an exit code equal to the number of error records". [`InvokeScriptAnalyzerCommand.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Commands/InvokeScriptAnalyzerCommand.cs) lines 410-443 calls `SetShouldExit(diagnosticCount)`, where the count is every emitted record, Information, Warning, Error and ParseError, after suppression and `-Severity`.

- One Information record would fail the build.
- The exit code is a count and Unix exit statuses are 8 bits, so 256 findings would exit 0 on Linux. That's my inference.
- A maintainer in issue 1534 called `-EnableExit` "something of an antipattern". Issue 2054, where the code reflected only the last piped file, is fixed in 1.25.0.
- Safer: collect the records and set the exit code yourself.

`-Fix` applies the first `SuggestedCorrections` entry of every diagnostic and loops until nothing changes (`ScriptAnalyzer.cs` lines 1421-1433, 1527-1597). The using page lists four rules with corrections. The source has 22 rule files that build them, all the formatting rules included. The AvoidUsingPlainTextForPassword fix changes a parameter's type to `SecureString`, which changes behavior. Read only, I didn't run `-Fix`.

Output. [`DiagnosticRecord`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Generic/DiagnosticRecord.cs) has `Message`, `Extent`, `RuleName`, `Severity` (`Information=0, Warning=1, Error=2, ParseError=3`), `ScriptName`, `ScriptPath`, `RuleSuppressionID`, `SuggestedCorrections` and `IsSuppressed`. `Line` and `Column` are ETS script properties from `ScriptAnalyzer.types.ps1xml`, so they exist in PowerShell and not through the .NET API.

Parse errors come back as diagnostic records with `RuleName` set to the parser's error ID, like `MissingEndCurlyBrace` or `MissingExpressionAfterToken` (seen). No settings file lists those names, so anything that checks rule names against the settings has to allow for them.

No JSON output is built in. The only logger is `Engine/Loggers/WriteObjectsLogger.cs`. Closed issue 1581 (SARIF) pointed at a community module, and open [issue 1296](https://github.com/PowerShell/PSScriptAnalyzer/issues/1296), "Offer test result output for CI", tracks formats. Select the fields before `ConvertTo-Json`, since `Extent` is a whole object. The wrapper's `-Json` does that, and it's what the noise run used (seen).

## 6. Suppression

No baseline file, no suppressions file, no "new issues only" mode. Unverified beyond what's below.

- The settings keys are fixed (section 3), and none is per file or per finding.
- Closed [issue 124](https://github.com/PowerShell/PSScriptAnalyzer/issues/124), "Add baselining capability", from 2015, is the nearest. It was closed when settings files shipped. The reporter: "Profiles as I understand them are a bit different."
- Closed [issue 219](https://github.com/PowerShell/PSScriptAnalyzer/issues/219) asked for a global suppression file. Issue 672, output as a baseline, was closed as a duplicate of issue 1296.
- Open [issue 1483](https://github.com/PowerShell/PSScriptAnalyzer/issues/1483) proposes comment-based suppression for a future "PSSA2".
- So freezing has to be built outside. Line numbers shift too much to be a key.

`SuppressMessageAttribute`, from the [using page](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/using-scriptanalyzer): decorate a script, function or parameter with the rule name as the category, and every violation of that rule in its scope is suppressed. `Scope` can be Function or Class, with `Target` as a wildcard or regex. "Parser errors can't be suppressed with SuppressMessageAttribute."

The source is narrower than the docs. `Helper.GetRuleSuppression` ([`Helper.cs`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Engine/Helper.cs) lines 1127-1260) reads attributes only from the script's `param()` block (whole file), a function's `param()` block (that function), class and method attributes, and anything inside a `configuration` block. A "parameter" suppression is the function's attribute with CheckId set to the parameter name.

- `Scope` accepts only `function` and `class`. `Target` without `Scope` is an error.
- If CheckId is set, it must equal the diagnostic's `RuleSuppressionID`, which each rule picks. AvoidPositionalParameters uses the command name.
- A CheckId that matches nothing is an error. A misspelled rule name suppresses nothing, with no error (open issue 1666).
- `-SuppressedOnly` and `-IncludeSuppressed` return the suppressed records with their justification.

No line-level suppression. Example 7 on the Invoke-ScriptAnalyzer page says "line", but the 1.25.0 source reads nothing below a function or param block. Open [issue 2040](https://github.com/PowerShell/PSScriptAnalyzer/issues/2040) says attributes on assignments don't work. The closest you get to one finding is a function-level attribute whose CheckId matches that diagnostic's `RuleSuppressionID`.

## 7. Custom rules

Doc: [create a custom rule](https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/create-custom-rule). Read only, I didn't write one.

- A rule is an exported function with a parameter whose name ends in `Ast` or `Token`, returning `DiagnosticRecord[]` with at least `Message`, `Extent`, `RuleName` and `Severity`. `Measure-*` is convention. `GetExternalRule` in `ScriptAnalyzer.cs` lines 1029-1075 treats any exported function with such a parameter as a rule.
- The engine calls it once per AST node of the parameter's type, so `[FunctionDefinitionAst]` gets one call per function. Calls run in parallel on a runspace pool. Open issue 2222 (2026-10-05) reports intermittent exceptions from that. Open issue 2049: a custom rule's Error severity doesn't show under `-Severity Error`.
- `CustomRulePath` alone loads only custom rules. Add `IncludeDefaultRules = $true` for both (`InvokeScriptAnalyzerCommand.cs` line 368). The using page's sentence on this is garbled.

No built-in rule measures function length, cyclomatic complexity, parameter count or recursion. AvoidLongLines is line length. Microsoft's sample, [`CommunityAnalyzerRules.psm1`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/Tests/Engine/CommunityAnalyzerRules/CommunityAnalyzerRules.psm1), has 12 rules and none of those four. They'd be custom rules taking a `FunctionDefinitionAst`.

## 8. GitHub Actions runner images

Unverified, read from the [runner-images README](https://github.com/actions/runner-images/blob/main/README.md) and image readmes, not run on a runner.

- `ubuntu-latest` is documented as Ubuntu 26.04. [Issue 14748](https://github.com/actions/runner-images/issues/14748) planned the move for 2026-10-19 to 2026-11-19. Comments from 2026-12-10 say larger runners are still on 24.04.
- The [Ubuntu 24.04](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md) and [26.04](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md) readmes list PowerShell 7.6.10 and PSScriptAnalyzer 1.25.0.
- The image copy isn't pinned. `toolset-2404.json` has `{"name": "PSScriptAnalyzer"}` with no `versions`, while Pester has `"versions": ["5.9.0"]`. `"pwsh": {"version": "7.6"}` pins only the minor. Whatever is latest on the Gallery at build time ships.

So a reproducible check brings its own pinned copy and imports it by path.

## 9. License

MIT. [`LICENSE`](https://github.com/PowerShell/PSScriptAnalyzer/blob/1.25.0/LICENSE) at the tag starts "MIT License / Copyright (c) Microsoft Corporation." and the GitHub API reports `MIT`. The nupkg has the same file. Newtonsoft.Json and Pluralize.NET are covered in the package's `ThirdPartyNotices.txt`. I didn't read their terms.

## 10. Known false positives

From the issue tracker and source. Section 11 has what they did on real code.

- AvoidUsingPlainTextForPassword: the substring match in section 4. `$CredName` and `$Credits` are flagged.
- AvoidUsingUsernameAndPasswordParams, Error: any function with a user-ish and a password-ish parameter (`Rules/AvoidUserNameAndPasswordParams.cs` lines 37-38).
- UseDeclaredVarsMoreThanAssignments doesn't follow scopes. Pester `BeforeAll` and `It` blocks trip it. Open issues 1641, 946 ("not aware of Pester's scoping") and 711.
- ReviewUnusedParameter misses uses inside script blocks. Open [issue 1472](https://github.com/PowerShell/PSScriptAnalyzer/issues/1472), 41 comments. It also fires on a script-level `param()` whose values are only read inside functions (seen).
- UseShouldProcessForStateChangingFunctions goes by verb only. Open issue 283: "far too simple".
- UseUsingScopeModifierInNewRunspaces fires with `Invoke-Command -ArgumentList` (open issue 1504).
- AvoidUsingConvertToSecureStringWithPlainText is Error, and some Microsoft modules require the pattern. Open issue 2187, "makes unreasonable claims at high severity".

## 11. Noise run on three repos

I ran the wrapper with `-All -Json` and the strict settings on three public repos, then split the findings by tier. Shallow clones.

| Repo | Commit | Date | Files | Lines | Wall time |
|---|---|---|---|---|---|
| dataplat/dbatools | `0e345b11e1aba45cf0e8b4ce90a1bd116926937b` | 2026-12-09 | 1794 | 340,174 | 51 s |
| ChrisTitusTech/winutil | `763bf3ac3984ff73f72dea562544ffd871cbc746` | 2026-12-10 | 199 | 30,650 | 14 s |
| lazywinadmin/PowerShell | `521a4e94bec4f4fd0757f162fde104c25fc45eaf` | 2026-10-13 | 142 | 13,559 | 6 s |

Totals, as shipped (baseline 33 rules, strict 43), with findings per 1,000 lines:

| Repo | Baseline | Files | Strict | Files |
|---|---|---|---|---|
| dbatools | 735 (2.2) | 292 | 5,713 (16.8) | 1,547 |
| winutil | 141 (4.6) | 25 | 754 (24.6) | 100 |
| lazywinadmin | 36 (2.7) | 20 | 138 (10.2) | 75 |

lazywinadmin had 2 parse errors, `MissingExpressionAfterToken` and `MissingEqualsInHashLiteral`, one file each. The baseline total leaves them out. The strict total has them.

Per rule, findings and in brackets the files they're in. B is baseline, S is strict only. Rules that found nothing anywhere are left out.

| Rule | Tier | dbatools | winutil | lazywinadmin |
|---|---|---|---|---|
| ReviewUnusedParameter | S | 2,599 (1,412) | 432 (39) | 6 (3) |
| UseDeclaredVarsMoreThanAssignments | S | 1,938 (501) | 2 (2) | 20 (15) |
| AvoidUsingWriteHost | S | 220 (30) | 99 (29) | 11 (4) |
| AvoidUsingConvertToSecureStringWithPlainText | B | 229 (108) | 0 | 0 |
| AvoidGlobalVars | B | 89 (10) | 120 (16) | 8 (4) |
| UseShouldProcessForStateChangingFunctions | S | 103 (48) | 74 (54) | 21 (21) |
| UseSingleValueFromPipelineParameter | B | 103 (49) | 0 | 0 |
| AvoidUsingPositionalParameters | S | 60 (5) | 0 | 0 |
| UseConsistentParametersKind | S | 50 (35) | 5 (5) | 3 (2) |
| AvoidAssignmentToAutomaticVariable | B | 49 (35) | 5 (2) | 4 (2) |
| AvoidUsingEmptyCatchBlock | B | 46 (29) | 5 (3) | 0 |
| AvoidUsingPlainTextForPassword | B | 45 (24) | 0 | 4 (4) |
| AvoidUsingWMICmdlet | S | 3 (1) | 0 | 33 (17) |
| PossibleIncorrectComparisonWithNull | B | 29 (6) | 0 | 0 |
| UseLiteralInitializerForHashtable | B | 25 (9) | 0 | 0 |
| AvoidOverwritingBuiltInCmdlets | B | 23 (11) | 9 (5) | 2 (2) |
| AvoidUsingComputerNameHardcoded | B | 20 (10) | 0 | 0 |
| UseProcessBlockForPipelineCommand | B | 19 (11) | 0 | 5 (4) |
| UseConsistentParameterSetName | B | 19 (19) | 0 | 4 (4) |
| ShouldProcess | B | 14 (14) | 0 | 0 |
| UseUsingScopeModifierInNewRunspaces | B | 9 (1) | 2 (1) | 0 |
| UseApprovedVerbs | S | 5 (3) | 0 | 6 (6) |
| AvoidDefaultValueForMandatoryParameter | B | 4 (3) | 0 | 2 (2) |
| UseCmdletCorrectly | B | 4 (3) | 0 | 0 |
| PossibleIncorrectUsageOfAssignmentOperator | B | 4 (3) | 0 | 0 |
| AvoidUsingInvokeExpression | B | 2 (2) | 0 | 3 (2) |
| AvoidUsingUsernameAndPasswordParams | B | 0 | 0 | 3 (3) |
| AvoidMultipleTypeAttributes | B | 1 (1) | 0 | 1 (1) |
| AvoidInvokingEmptyMembers | B | 1 (1) | 0 | 0 |
| UseSupportsShouldProcess | S | 0 | 1 (1) | 0 |

The two dead code rules were the noise. At the first baseline, with both in it, ReviewUnusedParameter and UseDeclaredVarsMoreThanAssignments were 4,537 of dbatools' 5,272 findings and 434 of winutil's 575. What I found looking at them (seen):

- Most of dbatools' are under `tests/`: 1,674 ReviewUnusedParameter and 1,866 UseDeclaredVarsMoreThanAssignments.
- `$progressError` is assigned in `tests/Add-DbaAgDatabase.Tests.ps1` line 225 and read in an `It` block at line 238. Pester blocks are separate script blocks, and the rule can't see the read.
- A Pester `Mock Get-DbaDbCertificate { param($SqlInstance, $Database, $Certificate, $EnableException) ... }` at line 69 declares params that mirror the mocked command. They're unused by design.
- `EnableException` is 594 of dbatools' ReviewUnusedParameter findings. Public functions declare it, and `Stop-Function` reads it through its own param default, `$EnableException = $EnableException`, which picks up the caller's variable through PowerShell's dynamic scope.
- winutil's 425 ReviewUnusedParameter findings in its `pester` folder are the same pattern.

So both rules moved to strict, as proxies. Baseline is meant to stay quiet on new code, and a Pester 5 test file trips them by design. Baseline is 33 rules now, strict adds 10.

Two other big ones stay at baseline, and existing findings get frozen. AvoidUsingConvertToSecureStringWithPlainText is 229 in dbatools, 208 of them in tests. AvoidGlobalVars is 120 in winutil, a WPF app with a shared `$sync` global.

## Unverified

- That the GitHub release nupkg is byte-identical to the Gallery one. The API digest matches, I didn't download the GitHub copy this time.
- The Microsoft signatures. Inspected with openssl, chain and Authenticode hashes not validated.
- `-EnableExit` counting every record, and the 8-bit wrap at 256. Read from source.
- `-Severity` filtering rules, not diagnostics. Read from source and issue 2156.
- No per-rule severity override (issue 1515) and no baseline or suppressions feature (issue 124 is the nearest). Read from source and issues.
- The pwsh 7.4.6 minimum. Read from source, not run on an older pwsh.
- Runner images shipping pwsh 7.6.10 and PSScriptAnalyzer 1.25.0. Read from their readmes.
- Whether the PSResourceGet cmdlets check the Gallery's `PackageHash`.
- Everything ran on macOS only. Not tried on Linux or Windows, or on Windows PowerShell 5.1.
