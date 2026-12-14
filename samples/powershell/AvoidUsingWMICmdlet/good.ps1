function Get-DiskSpace {
    Get-CimInstance -ClassName Win32_LogicalDisk
}
