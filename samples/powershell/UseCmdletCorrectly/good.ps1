function Get-ReportPath {
    Join-Path -Path 'logs' -ChildPath 'today'
}
