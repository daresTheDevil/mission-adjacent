#!/usr/bin/env bash
# Copies one tagged mission-adjacent release into the repo you run it from.
#
#   install.sh <tag> [--rigor baseline|strict] [--from <dir>]
#
# --rigor is required the first time. After that vendor/mission-adjacent/STAMP
# is the record, and a rerun keeps whatever it says. --from installs from a
# folder build-release.sh made instead of downloading the release with gh.
#
# It never edits your ESLint config. docs/adopting.md says how to wire it in.
set -euo pipefail

REPO=daresTheDevil/mission-adjacent
VENDOR=vendor/mission-adjacent
STAMP_FILE=$VENDOR/STAMP
ESLINT_FILE=mission-adjacent.eslint.mjs

die() {
  echo "install.sh: $*" >&2
  exit 1
}

usage() {
  echo "usage: install.sh <tag> [--rigor baseline|strict] [--from <dir>]"
}

tag=''
rigor=''
from=''
while [ $# -gt 0 ]; do
  case $1 in
    --rigor)
      [ $# -ge 2 ] || die "--rigor needs baseline or strict"
      rigor=$2
      shift 2
      ;;
    --rigor=*)
      rigor=${1#--rigor=}
      shift
      ;;
    --from)
      [ $# -ge 2 ] || die "--from needs a folder"
      from=$2
      shift 2
      ;;
    --from=*)
      from=${1#--from=}
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    -*) die "unknown option $1" ;;
    *)
      [ -z "$tag" ] || die "one tag only, got $tag and $1"
      tag=$1
      shift
      ;;
  esac
done
[ -n "$tag" ] || die "$(usage)"
case $rigor in
  '' | baseline | strict) ;;
  *) die "--rigor is baseline or strict, not $rigor" ;;
esac

# Everything up to the first write only checks. A failure here changes nothing.

top=$(git rev-parse --show-toplevel 2>/dev/null) || die "run this from the root of a git repo"
[ "$top" = "$(pwd -P)" ] || die "run this from the repo root, $top"
[ -z "$(git status --porcelain)" ] ||
  die "the working tree has changes. Commit or stash them first, so the install is its own diff"

if [ -z "$rigor" ]; then
  [ -f "$STAMP_FILE" ] || die "the first install needs --rigor baseline or --rigor strict"
  read -r stamped_name _stamped_tag rigor _rest <"$STAMP_FILE" || true
  [ "${stamped_name:-}" = mission-adjacent ] || die "$STAMP_FILE isn't a mission-adjacent stamp"
  case $rigor in
    baseline | strict) ;;
    *) die "$STAMP_FILE names rigor '$rigor'. Use baseline or strict, or pass --rigor" ;;
  esac
fi

typescript=false
if [ -f package.json ]; then
  typescript=true
  for lock in package-lock.json yarn.lock bun.lock bun.lockb; do
    [ ! -e "$lock" ] || die "found $lock. Only pnpm is supported"
  done
  command -v pnpm >/dev/null || die "found package.json but no pnpm on PATH"
  command -v node >/dev/null || die "found package.json but no node on PATH"
  pnpm_version=$(pnpm --version)
  # pnpm 9 can't read overrides from pnpm-workspace.yaml, and 11 reads them nowhere else.
  [ "${pnpm_version%%.*}" -ge 10 ] || die "pnpm $pnpm_version is too old. It needs 10 or later"
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

if [ -n "$from" ]; then
  [ -f "$from/release.txt" ] || die "$from has no release.txt. Make it with scripts/build-release.sh"
  release=$(cd "$from" && pwd -P)
else
  command -v gh >/dev/null || die "needs the GitHub CLI, gh, to download the release"
  gh auth status >/dev/null 2>&1 || die "gh isn't logged in. Run gh auth login first"
  gh_error=$(gh release download "$tag" --repo "$REPO" --dir "$work" 2>&1) ||
    die "couldn't download release $tag from $REPO: $gh_error"
  release=$work
fi

manifest() {
  sed -n "s/^$1=//p" "$release/release.txt"
}
[ "$(manifest tag)" = "$tag" ] || die "$release holds release $(manifest tag), not $tag"
plugin=$(manifest plugin)
config=$(manifest config)
for file in "$plugin" "$config" install-edit.mjs "$rigor.squawk.toml"; do
  [ -f "$release/$file" ] || die "release $tag has no $file"
done

# From here on it writes. The tree was clean, so on failure a hard reset and a
# clean of untracked files put back exactly what was there. node_modules isn't
# tracked, so pnpm's changes there stay.
rollback() {
  echo "install.sh: failed, putting the repo back the way it was" >&2
  git reset -q --hard HEAD
  git clean -q -fd
}
trap 'status=$?; if [ $status -ne 0 ]; then rollback; fi; rm -rf "$work"; exit $status' EXIT

stamp="mission-adjacent $tag $rigor"
mkdir -p "$VENDOR"
printf '%s\n' "$stamp" >"$STAMP_FILE"
{
  printf '# %s\n' "$stamp"
  cat "$release/$rigor.squawk.toml"
} >.squawk.toml

write_eslint_file() {
  local import=missionAdjacent spread=''
  if [ "$rigor" = strict ]; then
    import='missionAdjacent, { loud }'
    spread=$'\n  ...loud,'
  fi
  cat >"$ESLINT_FILE" <<EOF
// $stamp
// Written by install.sh. Rerun it to change the version or rigor, don't edit this.
// Spread it into your eslint.config before your own overrides.
import $import from 'eslint-config-mission-adjacent';

export default [
  ...missionAdjacent,$spread
  { languageOptions: { parserOptions: { projectService: true } } },
];
EOF
}

# pnpm 10 ignores pnpm-workspace.yaml's overrides when package.json has any,
# so ours go next to them. pnpm 11 reads only the YAML.
overrides_in_package_json() {
  [ "${pnpm_version%%.*}" -eq 10 ] || return 1
  node -e 'process.exit(require("./package.json").pnpm?.overrides === undefined ? 1 : 0)'
}

eslint_wired() {
  local file
  for file in eslint.config.js eslint.config.mjs eslint.config.cjs eslint.config.ts eslint.config.mts eslint.config.cts; do
    if [ -f "$file" ] && grep -q "$ESLINT_FILE" "$file"; then
      return 0
    fi
  done
  return 1
}

# ESLint exits 1 for problems and 2 when it breaks. Only 1 is expected here.
eslint_problems_ok() {
  local status=0
  pnpm exec eslint "$@" || status=$?
  [ $status -le 1 ] || die "eslint $* crashed with exit $status"
}

freeze() {
  echo "Fixing what fixes itself, then freezing the rest in eslint-suppressions.json."
  eslint_problems_ok --fix .
  pnpm exec eslint --suppress-all . || die "eslint --suppress-all failed. It needs ESLint 9.24 or later"
  pnpm exec eslint . || die "eslint . still fails after freezing"
}

if $typescript; then
  rm -f "$VENDOR"/eslint-plugin-mission-adjacent-*.tgz "$VENDOR"/eslint-config-mission-adjacent-*.tgz
  cp "$release/$plugin" "$release/$config" "$VENDOR/"
  write_eslint_file

  node "$release/install-edit.mjs" dev-dependencies package.json \
    "eslint-config-mission-adjacent=file:$VENDOR/$config" \
    "eslint-plugin-mission-adjacent=file:$VENDOR/$plugin" \
    "squawk-cli=$(manifest squawk-cli)"

  # The config's packed package.json asks npm for the plugin, which isn't there.
  # The override points it at the copy here. typescript-eslint is pinned so a
  # framework's own copy doesn't load as a second instance of the plugin.
  ts_eslint=$(manifest typescript-eslint)
  overrides=("eslint-plugin-mission-adjacent=file:$VENDOR/$plugin" "typescript-eslint=$ts_eslint")
  for package in $(manifest typescript-eslint-packages); do
    overrides+=("$package=$ts_eslint")
  done
  if overrides_in_package_json; then
    node "$release/install-edit.mjs" package-overrides package.json "${overrides[@]}"
  else
    node "$release/install-edit.mjs" overrides pnpm-workspace.yaml "${overrides[@]}"
  fi

  # pnpm freezes the lockfile by itself under CI=true. This run changes
  # dependencies on purpose.
  pnpm install --no-frozen-lockfile

  if eslint_wired; then
    freeze
  fi
fi

echo
echo "Installed $stamp."
if ! $typescript; then
  echo "No package.json, so only .squawk.toml was copied. Install squawk $(manifest squawk-cli) yourself."
elif ! eslint_wired; then
  echo "Next: import $ESLINT_FILE into your eslint.config and spread it before your own"
  echo "overrides. docs/adopting.md in mission-adjacent shows how. Commit, then rerun"
  echo "this to freeze what's already there."
fi
echo "Review the diff and commit it."
