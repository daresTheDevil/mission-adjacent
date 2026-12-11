function Get-Report {
    param(
        [Parameter(Mandatory)]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
