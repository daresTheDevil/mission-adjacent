function Set-Report {
    [CmdletBinding(SupportsShouldProcess)]
    param([string] $Path)
    if ($PSCmdlet.ShouldProcess($Path)) {
        Set-Content -LiteralPath $Path -Value 'today'
    }
}
