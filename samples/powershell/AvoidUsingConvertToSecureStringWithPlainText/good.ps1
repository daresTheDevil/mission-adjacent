function Get-StoreSecret {
    param([string] $Encrypted)
    ConvertTo-SecureString -String $Encrypted
}
