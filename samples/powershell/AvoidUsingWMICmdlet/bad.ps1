function Get-DiskSpace {
    Get-WmiObject -Class Win32_LogicalDisk
}
