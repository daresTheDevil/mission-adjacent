function Test-Big {
    param([int] $Count)
    if ($Count -gt 3) {
        Write-Output -InputObject 'big'
    }
}
