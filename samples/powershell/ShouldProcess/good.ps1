function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Remove-Item -LiteralPath $Path
    }
}
