function Get-Report {
    param(
        [Parameter(Mandatory, HelpMessage = 'The report to read')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
