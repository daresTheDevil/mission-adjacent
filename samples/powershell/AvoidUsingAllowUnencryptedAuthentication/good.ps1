function Get-Report {
    param([pscredential] $Credential)
    Invoke-WebRequest -Uri 'https://reports.internal/today' -Credential $Credential
}
