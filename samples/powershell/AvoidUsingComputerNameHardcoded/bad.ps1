function Get-StoreService {
    Get-Service -ComputerName 'store-01' -Name 'spooler'
}
