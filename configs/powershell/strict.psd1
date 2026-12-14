# PSScriptAnalyzer 1.25.0, strict. Baseline plus what makes a script hard to
# read or unsafe to run by hand: aliases, positional parameters, Write-Host,
# WMI, unapproved verbs, changes with no -WhatIf, and unused variables and
# parameters. Rules are listed one by one, so a PSScriptAnalyzer bump can't
# turn new ones on.
@{
    IncludeRules = @(
        # Credentials and secrets
        'PSAvoidUsingPlainTextForPassword'
        'PSAvoidUsingConvertToSecureStringWithPlainText'
        'PSAvoidUsingUsernameAndPasswordParams'
        'PSAvoidUsingComputerNameHardcoded'
        # Injection, transport and crypto
        'PSAvoidUsingInvokeExpression'
        'PSAvoidUsingAllowUnencryptedAuthentication'
        'PSAvoidUsingBrokenHashAlgorithms'
        # Fail loudly
        'PSAvoidUsingEmptyCatchBlock'
        # Smallest scope
        'PSAvoidGlobalVars'
        'PSAvoidGlobalFunctions'
        'PSAvoidGlobalAliases'
        # Wrong results
        'PSPossibleIncorrectComparisonWithNull'
        'PSPossibleIncorrectUsageOfAssignmentOperator'
        'PSPossibleIncorrectUsageOfRedirectionOperator'
        'PSAvoidAssignmentToAutomaticVariable'
        'PSMisleadingBacktick'
        'PSAvoidDefaultValueForMandatoryParameter'
        'PSAvoidDefaultValueSwitchParameter'
        'PSAvoidInvokingEmptyMembers'
        'PSAvoidMultipleTypeAttributes'
        'PSAvoidNullOrEmptyHelpMessageAttribute'
        'PSAvoidOverwritingBuiltInCmdlets'
        'PSAvoidReservedWordsAsFunctionNames'
        'PSAvoidShouldContinueWithoutForce'
        'PSReservedCmdletChar'
        'PSReservedParams'
        'PSShouldProcess'
        'PSUseCmdletCorrectly'
        'PSUseConsistentParameterSetName'
        'PSUseLiteralInitializerForHashtable'
        'PSUseProcessBlockForPipelineCommand'
        'PSUseSingleValueFromPipelineParameter'
        'PSUseUsingScopeModifierInNewRunspaces'
        # Strict only. The two dead code rules can't see a read through
        # PowerShell's dynamic scope or across Pester blocks, so they're proxies.
        'PSUseDeclaredVarsMoreThanAssignments'
        'PSReviewUnusedParameter'
        'PSAvoidUsingCmdletAliases'
        'PSAvoidUsingPositionalParameters'
        'PSAvoidUsingWriteHost'
        'PSAvoidUsingWMICmdlet'
        'PSUseApprovedVerbs'
        'PSUseConsistentParametersKind'
        'PSUseShouldProcessForStateChangingFunctions'
        'PSUseSupportsShouldProcess'
    )
    # Off unless switched on here.
    Rules        = @{
        PSUseConsistentParameterSetName       = @{ Enable = $true }
        PSUseSingleValueFromPipelineParameter = @{ Enable = $true }
        PSUseConsistentParametersKind         = @{ Enable = $true; ParametersKind = 'ParamBlock' }
    }
}
