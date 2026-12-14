function Get-Report {
    Join-Path -Path 'logs' -ChildPath 'today' -AdditionalChildPath 'report.txt'
}
