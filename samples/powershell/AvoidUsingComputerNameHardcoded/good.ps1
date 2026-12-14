function Get-StoreService {
    param([string] $ComputerName)
    Get-Service -ComputerName $ComputerName -Name 'spooler'
}
