function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path) -and $PSCmdlet.ShouldContinue('Really?', $Path)) {
        Remove-Item -LiteralPath $Path
    }
}
