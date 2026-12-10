# 0010. Every stack I ship, copied into each repo with a rigor

Date: 2026-11-09
Updated: 2026-12-07. `sqlc vet` and Python aren't built yet.
Updated: 2026-12-10. PowerShell added, see [0014](0014-powershell-delivery-and-freezing.md).
Status: accepted
Enforceability: review (the scope), static-lint (the configs, once each exists)

## Context

Until now this was ESLint for TypeScript. What I write isn't only TypeScript. Services come in Go, schemas and migrations in Postgres, data work in Python. The ladder in [0001](0001-push-checks-up-the-ladder.md) and the `exact`, `proxy` and `none` labels don't depend on the language.

Not every repo needs all of it. Code other people depend on should get everything. A weekend project should get what stays quiet on new code, or it gets turned off.

The gate has to run with nobody in the loop. A target's CI can't be assumed to reach this repo. It's private, and not every CI can pull from GitHub.

## Decision

- Scope. TypeScript, Postgres, Go and Python. Each ships a baseline and a strict config. TypeScript: baseline is `default`, strict is `default` plus `loud` ([0004](0004-config-layers-strict-type-checked.md)). Postgres: squawk, plus `sqlc vet` in strict. Go: golangci-lint. Python: Ruff and pyright. The exact rule lists go through issues, and every rule still cites a source or says it's mine ([0008](0008-rules-that-cite-a-standard-and-rules-that-dont.md)).
- Rigor. Each repo is strict or baseline. The first install has to say which, with `--rigor`. After that, the stamp in the copied files is the record, so the choice travels with the repo.
- Delivery. A plain script in this repo copies one tagged version's configs and built plugin into the target repo and stamps each file with the version and the rigor. On existing code, either rigor runs [adopting.md](../adopting.md): fix what fixes itself, freeze the rest behind bulk suppressions. Baseline is quiet on new code, not old. On an existing Nuxt 4 app with 458 files it reported 4,521 problems. The target's CI reads only committed files. Running the script again is the update, and it shows up as a normal diff.
- Review rules. A rule no tool can check becomes an applicability row with check `none`, its review wording and a level. Rules that catch wrong results are baseline: silent data bugs, NULL in a predicate, integers past 2^53. The rest are strict. Review reads them from the copy in the repo, per [0007](0007-whats-left-is-review.md).
- Nobody judges in the gate. Pass or fail comes from committed configs and pinned tools. The install script runs by hand. Review stays a second opinion that never blocks a build.

## Alternatives

- Keep this TypeScript only and keep the other stacks' configs as templates somewhere else. Rejected. "How strict" would live in two places and drift.
- Make it public and publish to npm. Rejected for now. Copying needs neither, and the target's CI never fetches anything.
- Mirror it to each target's git host. Rejected. One more copy per host to keep in sync.
- Copy from a local checkout instead of a tag. Rejected. It copies uncommitted edits, and two machines produce different files.
- Guess the rigor from the remote's host. Rejected. It puts a hostname in the code to save one flag, once per repo.
- One rigor for everything. Rejected. Strict on a weekend project is a chore, and a chore gets switched off.

## Consequences

- The README's first line, the package names and the applicability page stop meaning TypeScript only. They need rewording.
- golangci-lint, squawk, Ruff and pyright become mine to track. Their rule IDs and defaults get checked again on every bump, same as typescript-eslint in 0004.
- The npm publishing in [0005](0005-no-conformance-claim.md) waits. Nothing depends on it now.
- Every repo carries a copy, and an old one shows its age in the stamp. Nothing updates behind anyone's back.
- Nothing can install until there's a first tag.
- Postgres comes first. Go and Python follow.
