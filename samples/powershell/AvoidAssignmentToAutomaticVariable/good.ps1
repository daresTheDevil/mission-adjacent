function Get-Latest {
    param([object[]] $Items)
    foreach ($item in $Items) {
        $current = $item
        Write-Output -InputObject $current
    }
}
