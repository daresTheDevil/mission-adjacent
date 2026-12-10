function Test-Missing {
    param([object[]] $Items)
    $null -eq $Items
}
