# PSScriptAnalyzer 1.25.0, baseline. Everything that catches wrong results or
# a security hole, plus empty catch blocks and globals. Rules are listed one by
# one, so a PSScriptAnalyzer bump can't turn new ones on.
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
    )
    # Off unless switched on here.
    Rules        = @{
        PSUseConsistentParameterSetName       = @{ Enable = $true }
        PSUseSingleValueFromPipelineParameter = @{ Enable = $true }
    }
}
