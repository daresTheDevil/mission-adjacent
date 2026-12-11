function Get-Report {
    [CmdletBinding()]
    param()
    Write-Output -InputObject 'today'
}
Export-ModuleMember -Function 'Get-Report'
