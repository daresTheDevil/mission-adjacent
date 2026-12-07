# 0011. Industry rules go in opt-in layers, separate from rigor

Date: 2026-11-09
Updated: 2026-12-07. Rows also cite GLI-11 v3.0, Nevada Technical Standard 6 and Ontario's Registrar's Standards.
Status: accepted
Enforceability: static-lint (`check:applicability` checks where a layer's rules are on), review (what earns a layer)

## Context

Some industries publish requirements that reach into code. Gaming is the first I've checked, in [gaming-standards.md](../research/gaming-standards.md). 25 CFR 547 wants an RNG whose next output can't be predicted, and scaling with a bias no greater than 1 in 50 million (547.14(c)(1), (f)(4)). GLI-19 and Nevada's Technical Standard 1 say much the same.

None of it is a coding standard. GLI tells the operator to bring its own (GLI-CMP §3.1(c)). And it only binds the regulator's licensees. Banning `Math.random` is right where it picks a game outcome and noise where it shuffles a UI.

Rigor from [0010](0010-every-stack-copied-in-with-a-rigor.md) says how strict a repo is. It doesn't say what the repo does.

## Decision

- A layer is an opt-in set of rules taken from one industry's published requirements. Gaming is the first.
- Layers sit beside rigor, not inside it. A repo picks baseline or strict, then zero or more layers. Inside a layer the 0010 split still holds: rules that catch wrong results are on at baseline, the rest only at strict.
- The installer takes `--layer <name>`, as many as needed. The stamp records the layers next to the rigor, so a rerun keeps them.
- Each stack ships a layer's config where the layer has rules for it. A layer can be empty for a stack.
- A row in `applicability.json` names the layer it belongs to. Review reads the rows for the layers the repo installed, and no others.
- Every layer rule cites its source by section, per [0008](0008-rules-that-cite-a-standard-and-rules-that-dont.md). The citation says where the idea comes from. Turning on the gaming layer doesn't make anything conform to 25 CFR 547 or GLI-19, per [0005](0005-no-conformance-claim.md).
- An industry gets a layer when it has a public source that can be cited by section, and at least one rule a tool can check. Anything less stays a research note.
- The gaming layer cites 25 CFR 547, GLI-19 v4.0 and Nevada Technical Standard 1. New Jersey waits until its text is checked against the official version.

## Alternatives

- Put the gaming rules in the core configs. Rejected. They'd fire in repos no regulation covers, and a rule that's wrong for most repos gets switched off in all of them.
- Make gaming a third rigor. Rejected. A gaming repo can be baseline or strict. Mixing what a repo does with how strict it is multiplies the combinations every time an industry is added.
- A separate package or repo per industry. Rejected for the same reason as 0010. The layer and the core it sits on would drift.
- Leave industry rules to each repo's own config. Rejected. The citations and the sample tests would live nowhere.

## Consequences

- `applicability.json` rows gain an optional layer. `check:applicability` checks that a layer's rule is on in that layer's config and not in the core ones.
- The installer and its stamp carry a list of layers.
- GLI's documents grant no reuse rights and the UK's need permission to copy. Rule docs quote one sentence and link.
- The sources disagree in places: discarding RNG values to fix bias, SHA-1 for Nevada's GAT protocol, meter rollover. A layer rule picks one and says which source it follows.
- A no-float-money rule, when there is one, is mine. Every source implies fixed units and none says integer.
- The layer is still public and mechanical under [0003](0003-sort-rules-on-two-axes.md). It's narrower, not private.
