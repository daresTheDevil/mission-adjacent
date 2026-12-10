function Get-Size {
    param([Parameter(ValueFromPipeline)] [object] $Item)
    Write-Output -InputObject $Item.Length
}
