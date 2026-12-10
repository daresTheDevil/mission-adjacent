function Get-Size {
    param(
        [Parameter(ValueFromPipeline)] [object] $Item,
        [Parameter(ValueFromPipeline)] [object] $Other
    )
    process {
        Write-Output -InputObject $Item, $Other
    }
}
