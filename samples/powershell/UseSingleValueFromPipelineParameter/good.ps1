function Get-Size {
    param(
        [Parameter(ValueFromPipeline)] [object] $Item,
        [object] $Other
    )
    process {
        Write-Output -InputObject $Item, $Other
    }
}
