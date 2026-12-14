# Contributing

One person maintains this. Issues and pull requests are welcome. Replies may be slow.

The [code of conduct](CODE_OF_CONDUCT.md) applies here.

## Setup

Node 22 or later and pnpm 11. The Go checks and the installer tests also need Go 1.26 or later and shellcheck. The PowerShell checks and the installer tests need pwsh 7.4.6 or later. CI uses Go 1.27.4 and the runner's pwsh. squawk comes from npm with the rest.

```sh
pnpm install
pnpm build
```

## Before a pull request

CI runs these, in this order. Run them first:

```sh
pnpm build
pnpm typecheck
pnpm test
pnpm boundaries
pnpm --filter harness verify:exhibits
pnpm --filter harness verify:postgres
pnpm --filter harness verify:go
pnpm --filter harness verify:powershell
pnpm type-coverage
pnpm --filter harness check:applicability
pnpm --filter harness check:examples
pnpm --filter harness check:rule-docs
shellcheck scripts/install.sh scripts/build-release.sh scripts/check-go-freeze.sh scripts/compose-golangci.sh
pnpm --filter harness test:install
pnpm docs:build
```

The first `verify:go` builds golangci-lint, about a minute. The first `verify:powershell` downloads PSScriptAnalyzer, 14.6 MB. `test:install` takes another minute or two and needs the network for pnpm install.

`docs/` is also the site at https://daresthedevil.github.io/mission-adjacent/. `pnpm docs:dev` serves it locally. `docs:build` fails on a dead link, and a separate workflow runs it on every pull request and deploys from main.

## A new rule

- Put it through [ADR 0003](docs/adr/0003-sort-rules-on-two-axes.md) first. If a tool can't decide it the same way every time, it doesn't belong in the plugin.
- Say where the idea comes from. A standard, with section and page, or say it's yours. If it's yours, add it to `notFromAStandard` in `docs/applicability.json` and say so in the rule's doc ([ADR 0008](docs/adr/0008-rules-that-cite-a-standard-and-rules-that-dont.md)).
- If it can't prove what it checks, call it a proxy in the header and the doc.
- Tests cover what it flags, what it lets through, and what it misses on purpose.
- If it's in `spine`, add `samples/typescript/<rule>/bad.ts`, and a `good.ts` if there's a near miss worth keeping. `verify:exhibits` picks them up.
- A layer rule's samples go in `samples/typescript-<layer>/<rule>/` instead. Its row in `docs/applicability.json` needs `"layer"` and names the layer's export in `in`.
- A squawk rule goes in `samples/postgres/<rule>/bad.sql`, named the way squawk names it. `verify:postgres` checks it against both configs. It also needs a row in `docs/applicability.json` citing the PostgreSQL manual, or a `squawk/<rule>` entry in `notFromAStandard` saying why it's there. [docs/research/postgres.md](docs/research/postgres.md) has the sources.
- A Go linter goes in both `configs/go/*.golangci.yml` or only strict, with `samples/go/<linter>/bad.go` and a `good.go`. gosec and revive rules get `samples/go/gosec-<ID>/` and `samples/go/revive-<rule>/`, and govet analyzers get `samples/go/govet-<analyzer>/`. A strict-only one goes in `STRICT_ONLY` in `packages/harness/src/verify-go.ts`. `verify:go` fails until all of that matches.
- A Go rule golangci-lint has no linter for goes in `configs/go/rules.go` as a ruleguard rule, or `rules-gaming.go` for the gaming layer. Its message starts with `<funcName>: `, and its samples go in `samples/go/ruleguard-<funcName>/`, or `samples/go-gaming/` for the layer. A gaming sample has to fire with the layer and stay quiet without it.
- A PSScriptAnalyzer rule goes in `IncludeRules` in both `configs/powershell/*.psd1`, or only strict, by its full name. Its samples go in `samples/powershell/<rule without PS>/`, a `bad` and a `good`, `.ps1` or `.psm1`. A strict-only one goes in `STRICT_ONLY` in `packages/harness/src/verify-powershell.ts`. If PSScriptAnalyzer ships it switched off, it also needs `Enable = $true` under `Rules`. `verify:powershell` fails until all of that matches.
- A doc in `packages/eslint-plugin-mission-adjacent/docs/rules/`. The idea first, then any code examples under `## TypeScript`.
- After changing `docs/applicability.json`, run `pnpm --filter harness applicability` and commit the regenerated `docs/applicability.md`. After changing Go, Postgres or PowerShell samples, run `pnpm --filter harness examples` and commit `docs/examples/`.

## A change to a released package

Add a changeset: `pnpm changeset`.

## Not wanted

- Anything that claims conformance to a standard, or that this is fit for safety-critical use ([ADR 0005](docs/adr/0005-no-conformance-claim.md)).
- Text copied from a paid standard. Rule numbers are fine. Wording isn't.
