function Get-Total {
    Write-Output -InputObject 1
}
New-Alias -Name 'total' -Value 'Get-Total' -Scope Script
