function Test-Ready {
    param([int] $Count)
    if ($Count -eq 3) {
        Write-Output -InputObject 'ready'
    }
}
