function Invoke-Report {
    param([string] $Name)
    Invoke-Expression -Command "Get-Item -Path $Name"
}
