function Get-Report {
    param([pscredential] $Credential)
    Invoke-WebRequest -Uri 'http://reports.internal/today' -Credential $Credential -AllowUnencryptedAuthentication
}
