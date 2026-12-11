function Remove-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path, [switch] $Force)
    if ($PSCmdlet.ShouldProcess($Path) -and ($Force -or $PSCmdlet.ShouldContinue('Really?', $Path))) {
        Remove-Item -LiteralPath $Path
    }
}
