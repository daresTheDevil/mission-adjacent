function Get-Report {
    [CmdletBinding()]
    param([string] $Name)
    Write-Output -InputObject $Name
}
