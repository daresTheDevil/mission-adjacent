function Get-Checksum {
    param([string] $Path)
    Get-FileHash -Path $Path -Algorithm SHA256
}
