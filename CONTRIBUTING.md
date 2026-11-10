# Contributing

One person maintains this. Issues and pull requests are welcome. Replies may be slow.

## Setup

Node 22 or later and pnpm 11.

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
pnpm type-coverage
pnpm --filter harness check:applicability
```

## A new rule

- Put it through [ADR 0003](docs/adr/0003-sort-rules-on-two-axes.md) first. If a tool can't decide it the same way every time, it doesn't belong in the plugin.
- Say where the idea comes from. A standard, with section and page, or say it's yours. If it's yours, add it to `notFromAStandard` in `docs/applicability.json` and say so in the rule's doc ([ADR 0008](docs/adr/0008-rules-that-cite-a-standard-and-rules-that-dont.md)).
- If it can't prove what it checks, call it a proxy in the header and the doc.
- Tests cover what it flags, what it lets through, and what it misses on purpose.
- If it's in `spine`, add `samples/typescript/<rule>/bad.ts`, and a `good.ts` if there's a near miss worth keeping. `verify:exhibits` picks them up.
- A layer rule's samples go in `samples/typescript-<layer>/<rule>/` instead. Its row in `docs/applicability.json` needs `"layer"` and names the layer's export in `in`.
- A squawk rule goes in `samples/postgres/<rule>/bad.sql`, named the way squawk names it. `verify:postgres` checks it against both configs. It also needs a row in `docs/applicability.json` citing the PostgreSQL manual, or a `squawk/<rule>` entry in `notFromAStandard` saying why it's there. [docs/research/postgres.md](docs/research/postgres.md) has the sources.
- A Go linter goes in both `configs/go/*.golangci.yml` or only strict, with `samples/go/<linter>/bad.go` and a `good.go`. gosec and revive rules get `samples/go/gosec-<ID>/` and `samples/go/revive-<rule>/`. A strict-only one goes in `STRICT_ONLY` in `packages/harness/src/verify-go.ts`. `verify:go` fails until all of that matches.
- A doc in `packages/eslint-plugin-mission-adjacent/docs/rules/`. The idea first, then any code examples under `## TypeScript`.
- After changing `docs/applicability.json`, run `pnpm --filter harness applicability` and commit the regenerated `docs/applicability.md`.

## A change to a released package

Add a changeset: `pnpm changeset`.

## Not wanted

- Anything that claims conformance to a standard, or that this is fit for safety-critical use ([ADR 0005](docs/adr/0005-no-conformance-claim.md)).
- Text copied from a paid standard. Rule numbers are fine. Wording isn't.
