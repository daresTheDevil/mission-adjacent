function Get-Report {
    [CmdletBinding(DefaultParameterSetName = 'ByName')]
    param(
        [Parameter(ParameterSetName = 'byname')]
        [string] $Name
    )
    Write-Output -InputObject $Name
}
