function Test-Big {
    param([int] $Count)
    if ($Count > 3) {
        Write-Output -InputObject 'big'
    }
}
