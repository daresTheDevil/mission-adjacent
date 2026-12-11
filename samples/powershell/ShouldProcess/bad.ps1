function Remove-Report {
    [CmdletBinding()]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Remove-Item -LiteralPath $Path
    }
}
