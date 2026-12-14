function Get-Report {
    [CmdletBinding(DefaultParameterSetName = 'ByName')]
    param(
        [Parameter(ParameterSetName = 'ByName')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
