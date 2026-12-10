#Requires -Version 7.4
<#
.SYNOPSIS
Runs the pinned PSScriptAnalyzer on the repo's PowerShell, with existing problems frozen.

.DESCRIPTION
Run it from the repo root:

  pwsh -NoProfile -File mission-adjacent/psscriptanalyzer.ps1

It lints every .ps1, .psm1 and .psd1 file git tracks or would track, with
PSScriptAnalyzerSettings.psd1, and fails on any problem that
powershell-suppressions.json doesn't count. That file maps a path to a rule to
a count, the same shape as eslint-suppressions.json.

PSScriptAnalyzer comes from the PowerShell Gallery the first time, and only
runs if its sha256 matches the one below. It's kept in a cache outside the repo:
MISSION_ADJACENT_CACHE if set, otherwise the user's cache folder. Set
PSSCRIPTANALYZER_URL to fetch the same .nupkg from a mirror. The sha256 still
has to match.

Exit codes: 0 clean, 1 problems, 2 it broke.

.PARAMETER Path
Git pathspecs to lint. Defaults to the whole repo.

.PARAMETER All
Report every problem, frozen or not, and ignore the suppressions file.

.PARAMETER Json
Print the problems as JSON instead of one per line.

.PARAMETER Freeze
Write the suppressions file with everything found. Refuses if it's already there.

.PARAMETER Prune
Lower the counts to what's found. Rules the settings no longer run drop out.
Refuses if any count went up.

.PARAMETER Previous
With -Prune: the settings file the counts were made with. Rules the settings
run now and it didn't are new, and what they find gets frozen instead of refused.

.PARAMETER Base
Fail if any count in the suppressions file is higher than on this git ref.
Rules the settings run now and the ref's settings didn't are let through, since
an update freezes those.
#>
# -All, -Freeze and -Prune only pick the parameter set, which names the mode.
[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSReviewUnusedParameter', 'All', Justification = 'Picks the parameter set')]
[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSReviewUnusedParameter', 'Freeze', Justification = 'Picks the parameter set')]
[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSReviewUnusedParameter', 'Prune', Justification = 'Picks the parameter set')]
[CmdletBinding(DefaultParameterSetName = 'Check')]
param(
    [string[]] $Path = @('.'),
    [string] $Settings = 'PSScriptAnalyzerSettings.psd1',
    [string] $Suppressions = 'powershell-suppressions.json',
    [Parameter(ParameterSetName = 'All', Mandatory)]
    [switch] $All,
    [Parameter(ParameterSetName = 'All')]
    [Parameter(ParameterSetName = 'Check')]
    [switch] $Json,
    [Parameter(ParameterSetName = 'Freeze', Mandatory)]
    [switch] $Freeze,
    [Parameter(ParameterSetName = 'Prune', Mandatory)]
    [switch] $Prune,
    [Parameter(ParameterSetName = 'Prune')]
    [string] $Previous = '',
    [Parameter(ParameterSetName = 'Base', Mandatory)]
    [string] $Base
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$AnalyzerVersion = '1.25.0'
$AnalyzerSha256 = '14e634c828eb98efb9f40b2918ba90f139ed5eccdf663a2a747736d996995d60'
$AnalyzerUrl = $env:PSSCRIPTANALYZER_URL
if (-not $AnalyzerUrl) {
    $AnalyzerUrl = "https://www.powershellgallery.com/api/v2/package/PSScriptAnalyzer/$AnalyzerVersion"
}
# PSScriptAnalyzer 1.25.0's manifest refuses anything older.
$MinimumPowerShell = [version] '7.4.6'
$Extensions = @('.ps1', '.psm1', '.psd1')

# Straight to stdout, since the functions below return their exit code down
# the pipeline and anything else there would be mixed into it.
function Write-Line {
    param([string] $Text)
    [Console]::Out.WriteLine($Text)
}

function Write-Problem {
    param([string] $Text)
    [Console]::Error.WriteLine("psscriptanalyzer: $Text")
}

function Get-CacheRoot {
    if ($env:MISSION_ADJACENT_CACHE) {
        return $env:MISSION_ADJACENT_CACHE
    }
    if ($IsWindows) {
        return Join-Path -Path $env:LOCALAPPDATA -ChildPath 'mission-adjacent'
    }
    $xdg = $env:XDG_CACHE_HOME
    if (-not $xdg) {
        $xdg = Join-Path -Path $HOME -ChildPath '.cache'
    }
    return Join-Path -Path $xdg -ChildPath 'mission-adjacent'
}

function Get-VerifiedPackage {
    param([string] $Folder)
    $package = Join-Path -Path $Folder -ChildPath "psscriptanalyzer.$AnalyzerVersion.nupkg"
    $download = "$package.$PID.download"
    try {
        Invoke-WebRequest -Uri $AnalyzerUrl -OutFile $download -TimeoutSec 300
    } catch {
        if (Test-Path -LiteralPath $download) {
            Remove-Item -LiteralPath $download
        }
        throw "couldn't download PSScriptAnalyzer $AnalyzerVersion from $AnalyzerUrl. $($_.Exception.Message)"
    }
    $actual = (Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $AnalyzerSha256) {
        Remove-Item -LiteralPath $download
        throw "$AnalyzerUrl has sha256 $actual, not $AnalyzerSha256. Refusing to run it"
    }
    Move-Item -LiteralPath $download -Destination $package -Force
    return $package
}

# The compatibility profiles are 280 MB of JSON that only the UseCompatible*
# rules read, and no shipped config runs those.
function Expand-Analyzer {
    param([string] $Package, [string] $Destination)
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $root = [IO.Path]::GetFullPath($Destination) + [IO.Path]::DirectorySeparatorChar
    $zip = [IO.Compression.ZipFile]::OpenRead($Package)
    try {
        foreach ($entry in $zip.Entries) {
            if ($entry.FullName.StartsWith('compatibility_profiles/') -or $entry.FullName.EndsWith('/')) {
                continue
            }
            $target = [IO.Path]::GetFullPath((Join-Path -Path $Destination -ChildPath $entry.FullName))
            if (-not $target.StartsWith($root)) {
                throw "$Package has an entry outside its folder: $($entry.FullName)"
            }
            New-Item -ItemType Directory -Path (Split-Path -Path $target -Parent) -Force | Out-Null
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)
        }
    } finally {
        $zip.Dispose()
    }
}

# Checked once, when it's downloaded, then trusted from the cache, the same way
# the go command trusts its module cache.
function Import-Analyzer {
    if ($PSVersionTable.PSVersion -lt $MinimumPowerShell) {
        throw "PowerShell $($PSVersionTable.PSVersion) is too old. PSScriptAnalyzer $AnalyzerVersion needs $MinimumPowerShell or later"
    }
    $cache = Join-Path -Path (Get-CacheRoot) -ChildPath 'psscriptanalyzer'
    $module = Join-Path -Path $cache -ChildPath "$AnalyzerVersion-$($AnalyzerSha256.Substring(0, 16))"
    $manifest = Join-Path -Path $module -ChildPath 'PSScriptAnalyzer.psd1'
    if (-not (Test-Path -LiteralPath $manifest)) {
        New-Item -ItemType Directory -Path $cache -Force | Out-Null
        $package = Get-VerifiedPackage -Folder $cache
        $staging = "$module.$PID.staging"
        Expand-Analyzer -Package $package -Destination $staging
        Remove-Item -LiteralPath $package
        # Another run may have got there first. Its copy is as good as this one.
        if (Test-Path -LiteralPath $module) {
            Remove-Item -LiteralPath $staging -Recurse -Force
        } else {
            Move-Item -LiteralPath $staging -Destination $module
        }
    }
    Import-Module -Name $manifest -RequiredVersion $AnalyzerVersion -Force
}

function Assert-RepoRoot {
    $top = git rev-parse --show-toplevel
    if ($LASTEXITCODE -ne 0) {
        throw 'run this from the root of a git repo'
    }
    $here = (Get-Location).ProviderPath
    if ([IO.Path]::GetFullPath($top) -ne [IO.Path]::GetFullPath($here)) {
        throw "run this from the repo root, $top"
    }
}

# What git tracks or would track, so ignored and vendored folders stay out.
function Get-LintedFile {
    param([string[]] $Pathspec)
    $listed = git -c core.quotepath=off ls-files --cached --others --exclude-standard -- @Pathspec
    if ($LASTEXITCODE -ne 0) {
        throw "git ls-files failed on $($Pathspec -join ' ')"
    }
    return @($listed | Where-Object {
            $Extensions -contains [IO.Path]::GetExtension($_).ToLowerInvariant() -and
            (Test-Path -LiteralPath $_ -PathType Leaf)
        } | Sort-Object -Unique)
}

function Invoke-Lint {
    param([string[]] $File, [string] $SettingsPath)
    if (-not (Test-Path -LiteralPath $SettingsPath -PathType Leaf)) {
        throw "no $SettingsPath here. Run it from the repo root"
    }
    $resolved = (Resolve-Path -LiteralPath $SettingsPath).ProviderPath
    $found = foreach ($name in $File) {
        # -Path takes wildcards, so deploy[1].ps1 would match nothing and pass.
        $literal = [WildcardPattern]::Escape($name)
        foreach ($record in (Invoke-ScriptAnalyzer -Path $literal -Settings $resolved)) {
            [pscustomobject]@{
                file     = $name
                line     = $record.Line
                column   = $record.Column
                rule     = $record.RuleName
                severity = $record.Severity.ToString()
                message  = $record.Message
            }
        }
    }
    return @($found | Sort-Object -Property file, line, column, rule)
}

function Write-ProblemList {
    param([object[]] $Problem, [bool] $AsJson)
    if ($AsJson) {
        Write-Line -Text (ConvertTo-Json -InputObject @($Problem) -Depth 3)
        return
    }
    foreach ($item in $Problem) {
        Write-Line -Text ('{0}:{1}:{2}: {3}: {4}' -f $item.file, $item.line, $item.column, $item.rule, $item.message)
    }
}

function Get-Count {
    param([hashtable] $Counts, [string] $File, [string] $Rule)
    if (-not $Counts.ContainsKey($File) -or -not $Counts[$File].ContainsKey($Rule)) {
        return 0
    }
    return $Counts[$File][$Rule]
}

# file -> rule -> count, from the problems found.
function Measure-Problem {
    param([object[]] $Problem)
    $counts = @{}
    foreach ($item in $Problem) {
        if (-not $counts.ContainsKey($item.file)) {
            $counts[$item.file] = @{}
        }
        $counts[$item.file][$item.rule] = 1 + (Get-Count -Counts $counts -File $item.file -Rule $item.rule)
    }
    return $counts
}

function ConvertFrom-SuppressionText {
    param([string] $Text, [string] $Source)
    $data = ConvertFrom-Json -InputObject $Text -AsHashtable
    if ($data -isnot [hashtable]) {
        throw "$Source should be an object of files"
    }
    $counts = @{}
    foreach ($file in $data.Keys) {
        $rules = $data[$file]
        if ($rules -isnot [hashtable]) {
            throw "$Source`: $file should map rules to counts"
        }
        $counts[$file] = @{}
        foreach ($rule in $rules.Keys) {
            $entry = $rules[$rule]
            $count = $null
            if ($entry -is [hashtable]) {
                $count = $entry['count']
            }
            if ($count -isnot [long] -and $count -isnot [int]) {
                throw "$Source`: $file $rule has no usable count"
            }
            if ($count -lt 1) {
                throw "$Source`: $file $rule has count $count. Drop the entry instead"
            }
            $counts[$file][$rule] = [int] $count
        }
    }
    return $counts
}

function Read-Suppression {
    param([string] $SuppressionsPath)
    if (-not (Test-Path -LiteralPath $SuppressionsPath -PathType Leaf)) {
        throw "no $SuppressionsPath here. The installer writes it, or run with -Freeze"
    }
    $text = Get-Content -LiteralPath $SuppressionsPath -Raw
    return ConvertFrom-SuppressionText -Text $text -Source $SuppressionsPath
}

# Sorted, so a rerun that changes nothing writes the same bytes.
function Write-Suppression {
    param([hashtable] $Counts, [string] $SuppressionsPath)
    $ordered = [ordered]@{}
    foreach ($file in ($Counts.Keys | Sort-Object -Culture '')) {
        $rules = [ordered]@{}
        foreach ($rule in ($Counts[$file].Keys | Sort-Object -Culture '')) {
            $rules[$rule] = [ordered]@{ count = $Counts[$file][$rule] }
        }
        if ($rules.Count -gt 0) {
            $ordered[$file] = $rules
        }
    }
    $text = ConvertTo-Json -InputObject $ordered -Depth 4
    $target = Join-Path -Path (Get-Location).ProviderPath -ChildPath $SuppressionsPath
    [IO.File]::WriteAllText($target, "$text`n")
}

# Read as data, so a settings file can't run code here.
function Get-SettingsRule {
    param([string] $Text, [string] $Source)
    $scratch = New-TemporaryFile
    try {
        Set-Content -LiteralPath $scratch -Value $Text -NoNewline
        $parsed = Import-PowerShellDataFile -LiteralPath $scratch
    } finally {
        Remove-Item -LiteralPath $scratch
    }
    if (-not $parsed.ContainsKey('IncludeRules')) {
        throw "$Source has no IncludeRules, so there's no telling which rules it runs"
    }
    return @($parsed['IncludeRules'])
}

# Rules the settings run now that they didn't before. Only these may freeze more.
# A parse error is reported under the parser's ID, which no settings file lists,
# so it never counts as added.
function Get-AddedRule {
    param([string] $SettingsPath, [string[]] $Was)
    $now = Get-SettingsRule -Text (Get-Content -LiteralPath $SettingsPath -Raw) -Source $SettingsPath
    return @($now | Where-Object { $Was -notcontains $_ })
}

function Invoke-Check {
    param([object[]] $Problem, [hashtable] $Frozen, [bool] $AsJson)
    $found = Measure-Problem -Problem $Problem
    $notes = [Collections.Generic.List[string]]::new()
    $reported = [Collections.Generic.List[object]]::new()
    foreach ($item in $Problem) {
        if ($found[$item.file][$item.rule] -gt (Get-Count -Counts $Frozen -File $item.file -Rule $item.rule)) {
            $reported.Add($item)
        }
    }
    foreach ($file in $found.Keys) {
        foreach ($rule in $found[$file].Keys) {
            $limit = Get-Count -Counts $Frozen -File $file -Rule $rule
            if ($found[$file][$rule] -gt $limit -and $limit -gt 0) {
                $notes.Add("$file has $($found[$file][$rule]) $rule, frozen at $limit. All of them are listed, since there's no telling which is new.")
            }
        }
    }
    $stale = 0
    foreach ($file in $Frozen.Keys) {
        foreach ($rule in $Frozen[$file].Keys) {
            $count = Get-Count -Counts $found -File $file -Rule $rule
            if ($count -lt $Frozen[$file][$rule]) {
                $stale += 1
                $notes.Add("$file has $count $rule, frozen at $($Frozen[$file][$rule]). Run with -Prune and commit the lower count.")
            }
        }
    }
    Write-ProblemList -Problem ($reported | Sort-Object -Property file, line, column, rule) -AsJson $AsJson
    foreach ($line in $notes) {
        Write-Problem -Text $line
    }
    if ($reported.Count -gt 0 -or $stale -gt 0) {
        return 1
    }
    return 0
}

function Invoke-Prune {
    param([object[]] $Problem, [hashtable] $Frozen, [string[]] $Added, [string] $SuppressionsPath)
    $found = Measure-Problem -Problem $Problem
    $grown = [Collections.Generic.List[string]]::new()
    $next = @{}
    foreach ($file in $found.Keys) {
        $next[$file] = @{}
        foreach ($rule in $found[$file].Keys) {
            $count = $found[$file][$rule]
            $limit = Get-Count -Counts $Frozen -File $file -Rule $rule
            if ($count -gt $limit -and $Added -notcontains $rule) {
                $grown.Add("$file has $count $rule, frozen at $limit")
                continue
            }
            $next[$file][$rule] = $count
        }
    }
    if ($grown.Count -gt 0) {
        foreach ($line in $grown) {
            Write-Problem -Text $line
        }
        throw 'there are problems the freeze never counted. Fix them first. Prune only lowers counts'
    }
    Write-Suppression -Counts $next -SuppressionsPath $SuppressionsPath
    return 0
}

function Get-BaseRename {
    param([string] $Ref)
    $renames = @{}
    $lines = git -c core.quotepath=off diff --name-status -M $Ref --
    if ($LASTEXITCODE -ne 0) {
        throw "git diff against $Ref failed"
    }
    foreach ($line in $lines) {
        $parts = $line -split "`t"
        if ($parts.Count -eq 3 -and $parts[0].StartsWith('R')) {
            $renames[$parts[2]] = $parts[1]
        }
    }
    return $renames
}

# Null when the file isn't there at that ref.
function Get-FileAtRef {
    param([string] $Ref, [string] $File)
    git cat-file -e "${Ref}:$File" 2>$null
    if ($LASTEXITCODE -ne 0) {
        return $null
    }
    $text = git show "${Ref}:$File"
    if ($LASTEXITCODE -ne 0) {
        throw "git show ${Ref}:$File failed"
    }
    return ($text -join "`n")
}

function Invoke-BaseCheck {
    param([string] $Ref, [string] $SettingsPath, [string] $SuppressionsPath)
    git rev-parse --verify --quiet "$Ref^{commit}" | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "$Ref isn't a commit here. Fetch the base branch first"
    }
    $current = Read-Suppression -SuppressionsPath $SuppressionsPath
    $baseText = Get-FileAtRef -Ref $Ref -File $SuppressionsPath
    if ($null -eq $baseText) {
        Write-Line -Text "$SuppressionsPath is new on this branch. Review it by hand."
        return 0
    }
    $before = ConvertFrom-SuppressionText -Text $baseText -Source "$Ref`:$SuppressionsPath"
    $baseSettings = Get-FileAtRef -Ref $Ref -File $SettingsPath
    $was = @()
    if ($null -ne $baseSettings) {
        $was = @(Get-SettingsRule -Text $baseSettings -Source "$Ref`:$SettingsPath")
    }
    $added = @(Get-AddedRule -SettingsPath $SettingsPath -Was $was)
    $renames = Get-BaseRename -Ref $Ref
    $growth = [Collections.Generic.List[string]]::new()
    foreach ($file in $current.Keys) {
        $old = $file
        if ($renames.ContainsKey($file)) {
            $old = $renames[$file]
        }
        foreach ($rule in $current[$file].Keys) {
            $count = Get-Count -Counts $before -File $old -Rule $rule
            if ($current[$file][$rule] -gt $count -and $added -notcontains $rule) {
                $growth.Add("$file $rule went from $count to $($current[$file][$rule])")
            }
        }
    }
    if ($growth.Count -eq 0) {
        Write-Line -Text "$SuppressionsPath grew nowhere since $Ref."
        return 0
    }
    foreach ($line in $growth) {
        Write-Problem -Text $line
    }
    Write-Problem -Text "the freeze grew since $Ref. Fix the new problems instead of counting them"
    return 1
}

function Invoke-Main {
    param(
        [ValidateSet('Check', 'All', 'Freeze', 'Prune', 'Base')]
        [string] $Mode,
        [hashtable] $Option
    )
    Assert-RepoRoot
    if ($Mode -eq 'Base') {
        return Invoke-BaseCheck -Ref $Option.Base -SettingsPath $Option.Settings -SuppressionsPath $Option.Suppressions
    }
    Import-Analyzer
    # @() because an empty list comes back from a function as $null.
    $problems = @(Invoke-Lint -File @(Get-LintedFile -Pathspec $Option.Path) -SettingsPath $Option.Settings)
    if ($Mode -eq 'All') {
        Write-ProblemList -Problem $problems -AsJson $Option.Json
        return [int] ($problems.Count -gt 0)
    }
    if ($Mode -eq 'Freeze') {
        if (Test-Path -LiteralPath $Option.Suppressions) {
            throw "$($Option.Suppressions) is already there. Use -Prune to lower its counts"
        }
        Write-Suppression -Counts (Measure-Problem -Problem $problems) -SuppressionsPath $Option.Suppressions
        return 0
    }
    $frozen = Read-Suppression -SuppressionsPath $Option.Suppressions
    if ($Mode -eq 'Prune') {
        $added = @()
        if ($Option.Previous) {
            $was = @(Get-SettingsRule -Text (Get-Content -LiteralPath $Option.Previous -Raw) -Source $Option.Previous)
            $added = @(Get-AddedRule -SettingsPath $Option.Settings -Was $was)
        }
        return Invoke-Prune -Problem $problems -Frozen $frozen -Added $added -SuppressionsPath $Option.Suppressions
    }
    return Invoke-Check -Problem $problems -Frozen $frozen -AsJson $Option.Json
}

# The script's parameters go in by name, so no function reads them from the
# script scope.
$option = @{
    Path         = $Path
    Settings     = $Settings
    Suppressions = $Suppressions
    Json         = $Json.IsPresent
    Previous     = $Previous
    Base         = $Base
}
try {
    exit (Invoke-Main -Mode $PSCmdlet.ParameterSetName -Option $option)
} catch {
    Write-Problem -Text $_.Exception.Message
    exit 2
}
