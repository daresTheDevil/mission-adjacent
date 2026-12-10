function Get-Report {
    param(
        [Parameter(Mandatory)]
        [string] $Name = 'today'
    )
    Write-Output -InputObject $Name
}
