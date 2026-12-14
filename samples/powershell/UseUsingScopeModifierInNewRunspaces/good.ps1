function Get-Remote {
    param([string] $Name)
    Invoke-Command -ComputerName $Name -ScriptBlock { Get-Item -Path $using:Name }
}
