function Connect-Store {
    param([pscredential] $Credential)
    Write-Output -InputObject $Credential.UserName
}
