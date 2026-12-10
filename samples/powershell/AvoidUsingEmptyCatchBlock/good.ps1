function Get-Scratch {
    param([string] $Path)
    try {
        Get-Item -LiteralPath $Path
    } catch {
        throw "couldn't read $Path. $_"
    }
}
