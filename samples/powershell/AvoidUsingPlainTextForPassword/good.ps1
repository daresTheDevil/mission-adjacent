function Connect-Store {
    param([securestring] $Password)
    Write-Output -InputObject $Password.Length
}
