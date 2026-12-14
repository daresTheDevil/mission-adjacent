function Test-Ready {
    param([int] $Count)
    if ($Count = 3) {
        Write-Output -InputObject 'ready'
    }
}
