function Get-Report[1] {
    [CmdletBinding()]
    param()
    Write-Output -InputObject 'today'
}
Export-ModuleMember -Function 'Get-Report[1]'
