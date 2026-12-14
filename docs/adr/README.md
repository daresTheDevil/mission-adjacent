# Decisions

Why this repo is the way it is, one decision per file, with what I rejected.
Each has Context, Decision, Alternatives and Consequences.

`Enforceability` says which rung of the ladder in [0001](0001-push-checks-up-the-ladder.md)
holds the decision: `type-system`, `static-lint`, `property-test`,
`static-analysis` or `review`.

| # | Decision | Enforceability |
|---|---|---|
| [0001](0001-push-checks-up-the-ladder.md) | Push every check as high up the ladder as it goes | review (principle) |
| [0002](0002-property-tests-belong-in-ci.md) | Property tests belong in CI | property-test |
| [0003](0003-sort-rules-on-two-axes.md) | Sort rules on two axes: mechanical or judgment, public or private | review (principle) |
| [0004](0004-config-layers-strict-type-checked.md) | The config layers strict-type-checked and adds only what's missing | static-lint |
| [0005](0005-no-conformance-claim.md) | No conformance claim, a plain disclaimer, and nothing named after MISRA | review |
| [0006](0006-single-exit-not-built.md) | Single exit isn't built; opt-in selector documented | static-lint (opt-in) |
| [0007](0007-whats-left-is-review.md) | What's left is review | review |
| [0008](0008-rules-that-cite-a-standard-and-rules-that-dont.md) | Rules that cite a standard and rules that don't, starting with complexity | static-lint, review |
| [0009](0009-core-rules-the-config-turns-on.md) | Which core ESLint rules the config turns on | static-lint |
| [0010](0010-every-stack-copied-in-with-a-rigor.md) | Every stack I ship, copied into each repo with a rigor | review (scope), static-lint |
| [0011](0011-industry-rules-go-in-opt-in-layers.md) | Industry rules go in opt-in layers, separate from rigor | static-lint, review (what earns a layer) |
| [0012](0012-go-lint-delivery-and-freezing.md) | Go: golangci-lint pinned in its own modfile, frozen by commit, no autofix | static-lint, review (the choices) |
| [0013](0013-security-sources-in-the-core-configs.md) | Security sources sit beside the safety ones, in the core configs | static-lint, review (the ASVS mapping) |
| [0014](0014-powershell-delivery-and-freezing.md) | PowerShell: PSScriptAnalyzer fetched by hash, frozen by counts | static-lint, review (the choices) |
