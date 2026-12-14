# PowerShell examples

<!-- Generated from samples/powershell/. Edit a sample, then run `pnpm --filter harness examples`. -->

What each PSScriptAnalyzer rule in the PowerShell settings flags. A folder is the rule's name without PSScriptAnalyzer's `PS` prefix. Two rules only look at modules, so their samples are `.psm1`. CI runs the pinned PSScriptAnalyzer on every sample here through the same wrapper a repo gets: each bad one has to fire under the rigor it says, and each good one has to stay quiet under both. The message is PSScriptAnalyzer's own.

- [AvoidAssignmentToAutomaticVariable](#avoidassignmenttoautomaticvariable)
- [AvoidDefaultValueForMandatoryParameter](#avoiddefaultvalueformandatoryparameter)
- [AvoidDefaultValueSwitchParameter](#avoiddefaultvalueswitchparameter)
- [AvoidGlobalAliases](#avoidglobalaliases)
- [AvoidGlobalFunctions](#avoidglobalfunctions)
- [AvoidGlobalVars](#avoidglobalvars)
- [AvoidInvokingEmptyMembers](#avoidinvokingemptymembers)
- [AvoidMultipleTypeAttributes](#avoidmultipletypeattributes)
- [AvoidNullOrEmptyHelpMessageAttribute](#avoidnulloremptyhelpmessageattribute)
- [AvoidOverwritingBuiltInCmdlets](#avoidoverwritingbuiltincmdlets)
- [AvoidReservedWordsAsFunctionNames](#avoidreservedwordsasfunctionnames)
- [AvoidShouldContinueWithoutForce](#avoidshouldcontinuewithoutforce)
- [AvoidUsingAllowUnencryptedAuthentication](#avoidusingallowunencryptedauthentication)
- [AvoidUsingBrokenHashAlgorithms](#avoidusingbrokenhashalgorithms)
- [AvoidUsingCmdletAliases](#avoidusingcmdletaliases)
- [AvoidUsingComputerNameHardcoded](#avoidusingcomputernamehardcoded)
- [AvoidUsingConvertToSecureStringWithPlainText](#avoidusingconverttosecurestringwithplaintext)
- [AvoidUsingEmptyCatchBlock](#avoidusingemptycatchblock)
- [AvoidUsingInvokeExpression](#avoidusinginvokeexpression)
- [AvoidUsingPlainTextForPassword](#avoidusingplaintextforpassword)
- [AvoidUsingPositionalParameters](#avoidusingpositionalparameters)
- [AvoidUsingUsernameAndPasswordParams](#avoidusingusernameandpasswordparams)
- [AvoidUsingWMICmdlet](#avoidusingwmicmdlet)
- [AvoidUsingWriteHost](#avoidusingwritehost)
- [MisleadingBacktick](#misleadingbacktick)
- [PossibleIncorrectComparisonWithNull](#possibleincorrectcomparisonwithnull)
- [PossibleIncorrectUsageOfAssignmentOperator](#possibleincorrectusageofassignmentoperator)
- [PossibleIncorrectUsageOfRedirectionOperator](#possibleincorrectusageofredirectionoperator)
- [ReservedCmdletChar](#reservedcmdletchar)
- [ReservedParams](#reservedparams)
- [ReviewUnusedParameter](#reviewunusedparameter)
- [ShouldProcess](#shouldprocess)
- [UseApprovedVerbs](#useapprovedverbs)
- [UseCmdletCorrectly](#usecmdletcorrectly)
- [UseConsistentParameterSetName](#useconsistentparametersetname)
- [UseConsistentParametersKind](#useconsistentparameterskind)
- [UseDeclaredVarsMoreThanAssignments](#usedeclaredvarsmorethanassignments)
- [UseLiteralInitializerForHashtable](#useliteralinitializerforhashtable)
- [UseProcessBlockForPipelineCommand](#useprocessblockforpipelinecommand)
- [UseShouldProcessForStateChangingFunctions](#useshouldprocessforstatechangingfunctions)
- [UseSingleValueFromPipelineParameter](#usesinglevaluefrompipelineparameter)
- [UseSupportsShouldProcess](#usesupportsshouldprocess)
- [UseUsingScopeModifierInNewRunspaces](#useusingscopemodifierinnewrunspaces)

## AvoidAssignmentToAutomaticVariable

Baseline. Cited by NUREG/CR-6463 2.4.3.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Latest {
    param([object[]] $Items)
    foreach ($item in $Items) {
        $input = $item
        Write-Output -InputObject $input
    }
}
```

</td>
<td>

```powershell
function Get-Latest {
    param([object[]] $Items)
    foreach ($item in $Items) {
        $current = $item
        Write-Output -InputObject $current
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:4: The Variable 'input' is an automatic variable that is built into
  PowerShell, assigning to it might have undesired side effects. If assignment
  is not by design, please use a different name.
```

## AvoidDefaultValueForMandatoryParameter

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    param(
        [Parameter(Mandatory)]
        [string] $Name = 'today'
    )
    Write-Output -InputObject $Name
}
```

</td>
<td>

```powershell
function Get-Report {
    param(
        [Parameter(Mandatory)]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:4: Mandatory Parameter 'Name' is initialized in the Param block. To fix
  a violation of this rule, please leave it uninitialized.
```

## AvoidDefaultValueSwitchParameter

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    param([switch] $Detailed = $true)
    Write-Output -InputObject $Detailed
}
```

</td>
<td>

```powershell
function Get-Report {
    param([switch] $Brief)
    Write-Output -InputObject $Brief
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: File 'bad.ps1' has a switch parameter default to true.
```

## AvoidGlobalAliases

Baseline. Cited by P10-6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Total {
    Write-Output -InputObject 1
}
New-Alias -Name 'total' -Value 'Get-Total' -Scope Global
```

</td>
<td>

```powershell
function Get-Total {
    Write-Output -InputObject 1
}
New-Alias -Name 'total' -Value 'Get-Total' -Scope Script
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.psm1:4: Avoid creating aliases with a Global scope.
```

## AvoidGlobalFunctions

Baseline. Cited by P10-6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function global:Get-Total {
    Write-Output -InputObject 1
}
```

</td>
<td>

```powershell
function Get-Total {
    Write-Output -InputObject 1
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.psm1:1: Avoid creating functions with a Global scope.
```

## AvoidGlobalVars

Baseline. Cited by P10-6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Total {
    $global:total = 1
    Write-Output -InputObject $global:total
}
```

</td>
<td>

```powershell
function Get-Total {
    $total = 1
    Write-Output -InputObject $total
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Found global variable 'global:total'.
bad.ps1:3: Found global variable 'global:total'.
```

## AvoidInvokingEmptyMembers

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Size {
    param([object] $Item)
    $Item.('Len' + 'gth')
}
```

</td>
<td>

```powershell
function Get-Size {
    param([object] $Item)
    $Item.Length
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: '('Len' + 'gth')' has non-constant members. Invoking non-constant
  members may cause bugs in the script.
```

## AvoidMultipleTypeAttributes

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    param([string][int] $Id)
    Write-Output -InputObject $Id
}
```

</td>
<td>

```powershell
function Get-Report {
    param([int] $Id)
    Write-Output -InputObject $Id
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Parameter '$Id' has more than one type specifier.
```

## AvoidNullOrEmptyHelpMessageAttribute

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    param(
        [Parameter(Mandatory, HelpMessage = '')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
```

</td>
<td>

```powershell
function Get-Report {
    param(
        [Parameter(Mandatory, HelpMessage = 'The report to read')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: HelpMessage parameter attribute should not be null or empty. To fix a
  violation of this rule, please set its value to a non-empty string.
```

## AvoidOverwritingBuiltInCmdlets

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-ChildItem {
    Write-Output -InputObject 'mine'
}
```

</td>
<td>

```powershell
function Get-StoreChildItem {
    Write-Output -InputObject 'mine'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: 'Get-ChildItem' is a cmdlet that is included with PowerShell (version
  core-6.1.0-windows) whose definition should not be overridden
```

## AvoidReservedWordsAsFunctionNames

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function break {
    Write-Output -InputObject 'stop'
}
```

</td>
<td>

```powershell
function Get-Break {
    Write-Output -InputObject 'stop'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: The reserved word 'break' was used as a function name. This should be
  avoided.
```

## AvoidShouldContinueWithoutForce

Baseline. Not from a standard. PSScriptAnalyzer's call. A ShouldContinue prompt with no -Force can't run unattended, so a scheduled job hangs on it.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path) -and $PSCmdlet.ShouldContinue('Really?', $Path)) {
        Remove-Item -LiteralPath $Path
    }
}
```

</td>
<td>

```powershell
function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path, [switch] $Force)
    if ($PSCmdlet.ShouldProcess($Path) -and ($Force -or $PSCmdlet.ShouldContinue('Really?', $Path))) {
        Remove-Item -LiteralPath $Path
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:4: Function 'Remove-Report' in file 'bad.ps1' uses ShouldContinue but
  does not have a boolean force parameter. The force parameter will allow users
  of the script to bypass ShouldContinue prompt
```

## AvoidUsingAllowUnencryptedAuthentication

Baseline. Cited by ASVS 12.3.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    param([pscredential] $Credential)
    Invoke-WebRequest -Uri 'http://reports.internal/today' -Credential $Credential -AllowUnencryptedAuthentication
}
```

</td>
<td>

```powershell
function Get-Report {
    param([pscredential] $Credential)
    Invoke-WebRequest -Uri 'https://reports.internal/today' -Credential $Credential
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: The insecure AllowUnencryptedAuthentication switch was used. This
  should be avoided except for compatibility with legacy systems.
```

## AvoidUsingBrokenHashAlgorithms

Baseline. Cited by ASVS 11.4.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Checksum {
    param([string] $Path)
    Get-FileHash -Path $Path -Algorithm MD5
}
```

</td>
<td>

```powershell
function Get-Checksum {
    param([string] $Path)
    Get-FileHash -Path $Path -Algorithm SHA256
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: The Algorithm parameter of cmdlet 'Get-FileHash' was used with the
  broken algorithm 'MD5'.
```

## AvoidUsingCmdletAliases

Strict only. Not from a standard. Strict, for readability. `gci` and `%` mean nothing to whoever reads it next, and an alias can mean something else on another machine. Microsoft's guidance, not a standard.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    gci -Path '.'
}
```

</td>
<td>

```powershell
function Get-Report {
    Get-ChildItem -Path '.'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: 'gci' is an alias of 'Get-ChildItem'. Alias can introduce possible
  problems and make scripts hard to maintain. Please consider changing alias to
  its full content.
```

## AvoidUsingComputerNameHardcoded

Baseline. Not from a standard. PSScriptAnalyzer's call. A host name in `-ComputerName` pins the script to one machine and names it to anyone who reads the repo.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-StoreService {
    Get-Service -ComputerName 'store-01' -Name 'spooler'
}
```

</td>
<td>

```powershell
function Get-StoreService {
    param([string] $ComputerName)
    Get-Service -ComputerName $ComputerName -Name 'spooler'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: The ComputerName parameter of cmdlet 'Get-Service' is hardcoded. This
  will expose sensitive information about the system if the script is shared.
```

## AvoidUsingConvertToSecureStringWithPlainText

Baseline. Cited by ASVS 13.3.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-StoreSecret {
    ConvertTo-SecureString -String 'hunter2' -AsPlainText -Force
}
```

</td>
<td>

```powershell
function Get-StoreSecret {
    param([string] $Encrypted)
    ConvertTo-SecureString -String $Encrypted
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: File 'bad.ps1' uses ConvertTo-SecureString with plaintext. This will
  expose secure information. Encrypted standard strings should be used instead.
```

## AvoidUsingEmptyCatchBlock

Baseline. Cited by P10-7, JSF AV 115 and NUREG/CR-6463 4.2.2.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Scratch {
    param([string] $Path)
    try {
        Get-Item -LiteralPath $Path
    } catch {
    }
}
```

</td>
<td>

```powershell
function Get-Scratch {
    param([string] $Path)
    try {
        Get-Item -LiteralPath $Path
    } catch {
        throw "couldn't read $Path. $_"
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:5: Empty catch block is used. Please use Write-Error or throw statements
  in catch blocks.
```

## AvoidUsingInvokeExpression

Baseline. Cited by ASVS 1.2.5 and ASVS 1.3.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Invoke-Report {
    param([string] $Name)
    Invoke-Expression -Command "Get-Item -Path $Name"
}
```

</td>
<td>

```powershell
function Invoke-Report {
    param([string] $Name)
    Get-Item -Path $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: Invoke-Expression is used. Please remove Invoke-Expression from
  script and find other options instead.
```

## AvoidUsingPlainTextForPassword

Baseline. Not from a standard. PowerShell's own convention: a password parameter is a SecureString or PSCredential, so it doesn't sit in a plain string in history and logs. No standard I cite says it about parameters. It fires on any untyped or string parameter whose name contains Password, Passphrase or Cred.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Connect-Store {
    param([string] $Password)
    Write-Output -InputObject $Password.Length
}
```

</td>
<td>

```powershell
function Connect-Store {
    param([securestring] $Password)
    Write-Output -InputObject $Password.Length
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Parameter '$Password' should not use String type but either
  SecureString or PSCredential, otherwise it increases the chance to expose this
  sensitive information.
```

## AvoidUsingPositionalParameters

Strict only. Not from a standard. Strict, for readability: named parameters say what each argument is. It fires on calls with three or more positional arguments.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    Join-Path 'logs' 'today' 'report.txt'
}
```

</td>
<td>

```powershell
function Get-Report {
    Join-Path -Path 'logs' -ChildPath 'today' -AdditionalChildPath 'report.txt'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Cmdlet 'Join-Path' has positional parameter. Please use named
  parameters instead of positional parameters when calling a command.
```

## AvoidUsingUsernameAndPasswordParams

Baseline. Not from a standard. Same convention: a username and password arrive together as one PSCredential.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Connect-Store {
    param([string] $Username, [string] $Password)
    Write-Output -InputObject $Username, $Password
}
```

</td>
<td>

```powershell
function Connect-Store {
    param([pscredential] $Credential)
    Write-Output -InputObject $Credential.UserName
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Function 'Connect-Store' has both Username and Password parameters.
  Either set the type of the Password parameter to SecureString or replace the
  Username and Password parameters with a Credential parameter of type
  PSCredential. If using a Credential parameter in PowerShell 4.0 or earlier,
  please define a credential transformation attribute after the PSCredential
  type attribute.
```

## AvoidUsingWMICmdlet

Strict only. Not from a standard. Strict. The WMI cmdlets are deprecated and gone from PowerShell 7. Get-CimInstance replaces them.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-DiskSpace {
    Get-WmiObject -Class Win32_LogicalDisk
}
```

</td>
<td>

```powershell
function Get-DiskSpace {
    Get-CimInstance -ClassName Win32_LogicalDisk
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: File 'bad.ps1' uses WMI cmdlet. For PowerShell 3.0 and above, use CIM
  cmdlet which perform the same tasks as the WMI cmdlets. The CIM cmdlets comply
  with WS-Management (WSMan) standards and with the Common Information Model
  (CIM) standard, which enables the cmdlets to use the same techniques to manage
  Windows computers and those running other operating systems.
```

## AvoidUsingWriteHost

Strict only. Not from a standard. Strict. Write-Host goes to the console, not the pipeline, so callers and logs can't capture it. Write-Output, Write-Verbose or Write-Information instead.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    Write-Host -Object 'today'
}
```

</td>
<td>

```powershell
function Get-Report {
    Write-Output -InputObject 'today'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: File 'bad.ps1' uses Write-Host. Avoid using Write-Host because it
  might not work in all hosts, does not work when there is no host, and (prior
  to PS 5.0) cannot be suppressed, captured, or redirected. Instead, use
  Write-Output, Write-Verbose, or Write-Information.
```

## MisleadingBacktick

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    Get-ChildItem -Path '.' ` 
        -File
}
```

</td>
<td>

```powershell
function Get-Report {
    Get-ChildItem -Path '.' `
        -File
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: This line has a backtick at the end trailed by a whitespace
  character. Did you mean for this to be a line continuation?
```

## PossibleIncorrectComparisonWithNull

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Test-Missing {
    param([object[]] $Items)
    $Items -eq $null
}
```

</td>
<td>

```powershell
function Test-Missing {
    param([object[]] $Items)
    $null -eq $Items
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: $null should be on the left side of equality comparisons.
```

## PossibleIncorrectUsageOfAssignmentOperator

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Test-Ready {
    param([int] $Count)
    if ($Count = 3) {
        Write-Output -InputObject 'ready'
    }
}
```

</td>
<td>

```powershell
function Test-Ready {
    param([int] $Count)
    if ($Count -eq 3) {
        Write-Output -InputObject 'ready'
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: Did you mean to use the assignment operator '='? The equality
  operator in PowerShell is 'eq'.
```

## PossibleIncorrectUsageOfRedirectionOperator

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Test-Big {
    param([int] $Count)
    if ($Count > 3) {
        Write-Output -InputObject 'big'
    }
}
```

</td>
<td>

```powershell
function Test-Big {
    param([int] $Count)
    if ($Count -gt 3) {
        Write-Output -InputObject 'big'
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: Did you mean to use the redirection operator '>'? The comparison
  operators in PowerShell are '-gt' (greater than) or '-ge' (greater or equal).
```

## ReservedCmdletChar

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report[1] {
    [CmdletBinding()]
    param()
    Write-Output -InputObject 'today'
}
Export-ModuleMember -Function 'Get-Report[1]'
```

</td>
<td>

```powershell
function Get-Report {
    [CmdletBinding()]
    param()
    Write-Output -InputObject 'today'
}
Export-ModuleMember -Function 'Get-Report'
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: The cmdlet 'Get-Report[1]' uses a reserved char in its name.
```

## ReservedParams

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    [CmdletBinding()]
    param([string] $ErrorVariable)
    Write-Output -InputObject $ErrorVariable
}
```

</td>
<td>

```powershell
function Get-Report {
    [CmdletBinding()]
    param([string] $Name)
    Write-Output -InputObject $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: 'Get-Report' defines the reserved common parameter 'ErrorVariable'.
```

## ReviewUnusedParameter

Strict only. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Total {
    param([int] $Count)
    Write-Output -InputObject 2
}
```

</td>
<td>

```powershell
function Get-Total {
    param([int] $Count)
    Write-Output -InputObject $Count
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: The parameter 'Count' has been declared but not used.
```

## ShouldProcess

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Remove-Report {
    [CmdletBinding()]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Remove-Item -LiteralPath $Path
    }
}
```

</td>
<td>

```powershell
function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Remove-Item -LiteralPath $Path
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:4: 'Remove-Report' calls ShouldProcess/ShouldContinue but does not have
  the ShouldProcess attribute.
```

## UseApprovedVerbs

Strict only. Not from a standard. Strict. Import-Module warns on unapproved verbs, and people find commands by verb. Code other people call should use the approved list.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Grab-Report {
    Write-Output -InputObject 'today'
}
```

</td>
<td>

```powershell
function Get-Report {
    Write-Output -InputObject 'today'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: The cmdlet 'Grab-Report' uses an unapproved verb.
```

## UseCmdletCorrectly

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-ReportPath {
    Join-Path
}
```

</td>
<td>

```powershell
function Get-ReportPath {
    Join-Path -Path 'logs' -ChildPath 'today'
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Cmdlet 'Join-Path' may be used incorrectly. Please check that all
  mandatory parameters are supplied.
```

## UseConsistentParameterSetName

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report {
    [CmdletBinding(DefaultParameterSetName = 'ByName')]
    param(
        [Parameter(ParameterSetName = 'byname')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
```

</td>
<td>

```powershell
function Get-Report {
    [CmdletBinding(DefaultParameterSetName = 'ByName')]
    param(
        [Parameter(ParameterSetName = 'ByName')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: DefaultParameterSetName 'ByName' does not match the case of
  ParameterSetName 'byname'. Parameter set names are case-sensitive.
```

## UseConsistentParametersKind

Strict only. Not from a standard. Strict, my call: parameters go in a param() block, never inline, so every function reads the same way.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Report([string] $Name) {
    Write-Output -InputObject $Name
}
```

</td>
<td>

```powershell
function Get-Report {
    param([string] $Name)
    Write-Output -InputObject $Name
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: Use param() block in function body instead of inline parameters.
```

## UseDeclaredVarsMoreThanAssignments

Strict only. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Total {
    $unused = 1
    Write-Output -InputObject 2
}
```

</td>
<td>

```powershell
function Get-Total {
    $used = 1
    Write-Output -InputObject $used
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: The variable 'unused' is assigned but never used.
```

## UseLiteralInitializerForHashtable

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Lookup {
    $lookup = New-Object -TypeName hashtable
    Write-Output -InputObject $lookup
}
```

</td>
<td>

```powershell
function Get-Lookup {
    $lookup = @{}
    Write-Output -InputObject $lookup
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Use literal initializer, @{{}}, for creating a hashtable as they are
  case-insensitive by default
```

## UseProcessBlockForPipelineCommand

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Size {
    param([Parameter(ValueFromPipeline)] [object] $Item)
    Write-Output -InputObject $Item.Length
}
```

</td>
<td>

```powershell
function Get-Size {
    param([Parameter(ValueFromPipeline)] [object] $Item)
    process {
        Write-Output -InputObject $Item.Length
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:2: Command accepts pipeline input but has not defined a process block.
```

## UseShouldProcessForStateChangingFunctions

Strict only. Not from a standard. Strict. A function named Set-, New-, Remove- and the like should support -WhatIf, so someone can see what it would change before it does.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Set-Report {
    param([string] $Path)
    Set-Content -LiteralPath $Path -Value 'today' -WhatIf
}
```

</td>
<td>

```powershell
function Set-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Set-Content -LiteralPath $Path -Value 'today'
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:1: Function 'Set-Report' has verb that could change system state.
  Therefore, the function has to support 'ShouldProcess'.
```

## UseSingleValueFromPipelineParameter

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Size {
    param(
        [Parameter(ValueFromPipeline)] [object] $Item,
        [Parameter(ValueFromPipeline)] [object] $Other
    )
    process {
        Write-Output -InputObject $Item, $Other
    }
}
```

</td>
<td>

```powershell
function Get-Size {
    param(
        [Parameter(ValueFromPipeline)] [object] $Item,
        [object] $Other
    )
    process {
        Write-Output -InputObject $Item, $Other
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: Multiple parameters (Item, Other) in parameter set 'default' are
  marked as ValueFromPipeline. Only one parameter per parameter set should
  accept pipeline input.
bad.ps1:4: Multiple parameters (Item, Other) in parameter set 'default' are
  marked as ValueFromPipeline. Only one parameter per parameter set should
  accept pipeline input.
```

## UseSupportsShouldProcess

Strict only. Not from a standard. Strict. Hand-rolled -WhatIf and -Confirm parameters instead of SupportsShouldProcess, which don't pass down to the cmdlets the function calls.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Set-Report {
    [CmdletBinding()]
    param([string] $Path, [switch] $WhatIf, [switch] $Confirm)
    if (-not $WhatIf -and -not $Confirm) {
        Set-Content -LiteralPath $Path -Value 'today'
    }
}
```

</td>
<td>

```powershell
function Set-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Set-Content -LiteralPath $Path -Value 'today'
    }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: WhatIf and/or Confirm manually defined in function Set-Report.
  Instead, please use SupportsShouldProcess attribute.
```

## UseUsingScopeModifierInNewRunspaces

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```powershell
function Get-Remote {
    param([string] $Name)
    Invoke-Command -ComputerName $Name -ScriptBlock { Get-Item -Path $Name }
}
```

</td>
<td>

```powershell
function Get-Remote {
    param([string] $Name)
    Invoke-Command -ComputerName $Name -ScriptBlock { Get-Item -Path $using:Name }
}
```

</td>
</tr>
</table>

psscriptanalyzer says:

```text
bad.ps1:3: The variable '$Name' is not declared within this ScriptBlock, and is
  missing the 'Using:' scope modifier.
```
