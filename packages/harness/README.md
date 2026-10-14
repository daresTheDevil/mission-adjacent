# harness

Private. Never published. This repo's own checks, kept in the workspace so they
can use the local plugin and config.

## `verify:exhibits`

```sh
pnpm --filter harness verify:exhibits
```

Lints each sample twice: once with `js.configs.recommended`, once with `spine`.
Each sample has to pass the first clean, and the second has to fire the rule it
names, or stay quiet if it names none. Exits 1 if any sample doesn't. The samples
are inline in the script for now.

## `check:applicability` and `applicability`

```sh
pnpm --filter harness applicability        # regenerate docs/applicability.md
pnpm --filter harness check:applicability  # fail if it's out of date or wrong
```

`docs/applicability.json` is the source. The check fails if the markdown doesn't
match it, if a row names a rule that's off in the export it claims, or if a
plugin rule has no row and isn't listed as not from a standard.

## `check:suppressions`

```sh
npx tsx packages/harness/src/check-suppressions.ts --base origin/main
```

Fails if any file's count for any rule in `eslint-suppressions.json` went up
against the base branch. Follows renames git detects. Run it from the directory
ESLint runs in, since the paths in that file are relative to it. This repo has
no suppressions file, so here it's for other repos to copy. See
[`docs/adopting.md`](../../docs/adopting.md).
