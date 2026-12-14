function Get-Report {
    param(
        [Parameter(Mandatory, HelpMessage = '')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
