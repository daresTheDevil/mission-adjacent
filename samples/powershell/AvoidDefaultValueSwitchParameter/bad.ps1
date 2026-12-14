function Get-Report {
    param([switch] $Detailed = $true)
    Write-Output -InputObject $Detailed
}
