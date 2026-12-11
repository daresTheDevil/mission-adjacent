function Set-Report {
    [CmdletBinding()]
    param([string] $Path, [switch] $WhatIf, [switch] $Confirm)
    if (-not $WhatIf -and -not $Confirm) {
        Set-Content -LiteralPath $Path -Value 'today'
    }
}
