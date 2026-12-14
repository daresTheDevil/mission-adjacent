function Set-Report {
    param([string] $Path)
    Set-Content -LiteralPath $Path -Value 'today' -WhatIf
}
