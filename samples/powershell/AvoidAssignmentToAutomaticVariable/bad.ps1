function Get-Latest {
    param([object[]] $Items)
    foreach ($item in $Items) {
        $input = $item
        Write-Output -InputObject $input
    }
}
