function Get-Report {
    [CmdletBinding()]
    param([string] $ErrorVariable)
    Write-Output -InputObject $ErrorVariable
}
