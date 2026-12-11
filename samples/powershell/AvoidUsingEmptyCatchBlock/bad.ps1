function Get-Scratch {
    param([string] $Path)
    try {
        Get-Item -LiteralPath $Path
    } catch {
    }
}
