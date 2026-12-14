function Get-Size {
    param([Parameter(ValueFromPipeline)] [object] $Item)
    process {
        Write-Output -InputObject $Item.Length
    }
}
