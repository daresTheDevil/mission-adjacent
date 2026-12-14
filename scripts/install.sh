#!/usr/bin/env bash
# Copies one tagged mission-adjacent release into the repo you run it from.
#
#   install.sh <tag> [--rigor baseline|strict] [--layer <name>]... [--from <dir>]
#
# --rigor is required the first time. After that mission-adjacent/STAMP is
# the record, and a rerun keeps whatever it says. --layer turns on an opt-in
# layer, like gaming. Give it again on a rerun to change the set, or --layer none
# to drop them all. --from installs from a folder build-release.sh made instead
# of downloading the release with gh.
#
# It never edits your ESLint config. docs/adopting.md says how to wire it in.
# In a Go module it owns .golangci.yml, since golangci-lint has no include. In a
# repo with PowerShell it owns PSScriptAnalyzerSettings.psd1.
set -euo pipefail

REPO=daresTheDevil/mission-adjacent
DIR=mission-adjacent
STAMP_FILE=$DIR/STAMP
# Where v0.2.1 and earlier wrote. Any vendor/ folder turns on Go's vendoring
# and breaks the build, so a rerun moves out of it.
OLD_DIR=vendor/mission-adjacent
ESLINT_FILE=mission-adjacent.eslint.mjs
GOLANGCI_FILE=.golangci.yml
GOLANGCI_MOD=golangci-lint.mod
GOLANGCI_SUM=golangci-lint.sum
GO_FREEZE_CHECK=check-go-freeze.sh
# The ruleguard rules. A plain folder, since go mod tidy skips dot folders and
# would drop the requirement below.
GO_RULES=rules.go
GO_GAMING_RULES=rules-gaming.go
GOLANGCI_COMPOSE=compose-golangci.sh
# The rules import this, so it has to resolve in the repo's own module.
GO_RULES_DSL=github.com/quasilyte/go-ruleguard/dsl
# golangci-lint's main plus mission-adjacent's analyzers. The go command skips
# _ folders in ./..., so the repo never builds it and tidy never reads it.
GO_LINT_DIR=$DIR/_lint
# go run, not go tool: go tool ignores -mod, so it refuses any repo with a
# vendor/ folder. readonly fails on a sum file that doesn't match. A go.work
# here or above turns on workspace mode, which refuses -modfile.
GOLANGCI_RUN="env GOWORK=off go run -mod=readonly -modfile=$GOLANGCI_MOD ./$GO_LINT_DIR"
# At the root, where PSScriptAnalyzer and its editor extension look for it.
PS_SETTINGS=PSScriptAnalyzerSettings.psd1
PS_FROZEN='powershell-suppressions.json'
PS_WRAPPER=$DIR/psscriptanalyzer.ps1
PS_RUN="pwsh -NoProfile -File $PS_WRAPPER"

die() {
  echo "install.sh: $*" >&2
  exit 1
}

usage() {
  echo "usage: install.sh <tag> [--rigor baseline|strict] [--layer <name>]... [--from <dir>]"
}

# Lower case, digits and dashes, so a name never globs or splits.
check_layer_name() {
  case $1 in
    '' | *[!a-z0-9-]*) die "--layer takes a name like gaming, not '$1'" ;;
  esac
}

# go run builds golangci-lint with the repo's own Go, and golangci-lint
# v2.15.0 needs 1.26 to build.
check_go_version() {
  local version=${1#go} major minor
  major=${version%%.*}
  minor=${version#*.}
  minor=${minor%%[!0-9]*}
  case $major$minor in
    '' | *[!0-9]*) die "can't read the Go version from '$1'" ;;
  esac
  if [ "$major" -lt 1 ] || { [ "$major" -eq 1 ] && [ "$minor" -lt 26 ]; }; then
    die "Go ${version} is too old. It needs 1.26 or later"
  fi
}

# golangci-lint reads one config, and .golangci.yml wins over the others. A
# rerun replaces the installer's, so anyone else's would be lost or ignored.
check_golangci_config_is_ours() {
  local file
  for file in .golangci.yaml .golangci.toml .golangci.json; do
    [ ! -e "$file" ] || die "$file is already there, and golangci-lint would read only one config. Move what you need out of it, delete it and rerun"
  done
  if [ -f "$GOLANGCI_FILE" ] && ! head -n 1 "$GOLANGCI_FILE" | grep -q '^# mission-adjacent '; then
    die "$GOLANGCI_FILE is already there and isn't from this installer. Move what you need out of it, delete it and rerun"
  fi
}

# PSScriptAnalyzer 1.25.0 refuses to load on anything older.
check_pwsh_version() {
  local version=$1 major minor patch
  IFS=. read -r major minor patch <<<"$version"
  patch=${patch%%[!0-9]*}
  case $major$minor$patch in
    '' | *[!0-9]*) die "can't read the PowerShell version from '$version'" ;;
  esac
  if [ "$major" -lt 7 ] || { [ "$major" -eq 7 ] && { [ "$minor" -lt 4 ] || { [ "$minor" -eq 4 ] && [ "$patch" -lt 6 ]; }; }; }; then
    die "PowerShell $version is too old. It needs 7.4.6 or later"
  fi
}

# PSScriptAnalyzer reads one settings file. A rerun replaces the installer's.
check_ps_settings_are_ours() {
  if [ -f "$PS_SETTINGS" ] && ! head -n 1 "$PS_SETTINGS" | grep -q '^# mission-adjacent '; then
    die "$PS_SETTINGS is already there and isn't from this installer. Move what you need out of it, delete it and rerun"
  fi
}

# Tracked PowerShell outside what the installer writes. The tree is clean, so
# tracked is all of it.
has_powershell() {
  local found
  found=$(git ls-files -- ':(icase)*.ps1' ':(icase)*.psm1' ':(icase)*.psd1' \
    ":(exclude)$DIR/" ":(exclude)$PS_SETTINGS") || die "git ls-files couldn't list the PowerShell files"
  [ -n "$found" ]
}

requires_rules_dsl() {
  local requires
  # Not piped into grep -q: with pipefail, grep stopping early fails the pipe.
  requires=$(go mod edit -json) || die "go mod edit couldn't read go.mod"
  case $requires in
    *"\"Path\": \"$GO_RULES_DSL\""*) return 0 ;;
  esac
  return 1
}

# A new dsl requirement has to be vendored. go mod vendor refuses workspace
# mode, and with GOWORK=off it would replace the workspace's vendor/ with the module's.
check_not_vendored_workspace() {
  local work_file
  work_file=$(go env GOWORK) || die "go env GOWORK failed"
  case $work_file in
    '' | off) return 0 ;;
  esac
  if [ ! -f vendor/modules.txt ] || requires_rules_dsl; then
    return 0
  fi
  die "this module vendors inside a Go workspace ($work_file), and the installer can't vendor the dependency its rules add inside a Go workspace. Run it from a checkout with no go.work in it or above it, commit, then run go work vendor in the workspace"
}

# The commit golangci-lint diffs against, so only lines changed since then are
# linted. The first Go install pins HEAD. Reruns keep it, since moving it
# freezes whatever changed in between.
go_freeze_commit() {
  local commit=$stamped_go_from
  if [ -z "$commit" ]; then
    git rev-parse --verify --quiet 'HEAD^{commit}' || die "the repo has no commits. Commit something first, the freeze pins HEAD"
    return
  fi
  case $commit in
    *[!0-9a-f]*) die "$stamp_read has go-from=$commit, which isn't a commit hash" ;;
  esac
  [ ${#commit} -eq 40 ] || die "$stamp_read has go-from=$commit, which isn't a full commit hash"
  git cat-file -e "$commit^{commit}" 2>/dev/null ||
    die "$stamp_read pins the Go freeze to $commit, and that commit isn't in this repo. If history was rewritten, delete go-from from $stamp_read and rerun to freeze at HEAD"
  echo "$commit"
}

tag=''
rigor=''
from=''
# Space-separated. Set only when --layer was given.
layers_given=false
cli_layers=''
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
    --layer)
      [ $# -ge 2 ] || die "--layer needs a name"
      check_layer_name "$2"
      layers_given=true
      cli_layers="$cli_layers $2"
      shift 2
      ;;
    --layer=*)
      check_layer_name "${1#--layer=}"
      layers_given=true
      cli_layers="$cli_layers ${1#--layer=}"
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
# Spelled out, since a rollback cleans every untracked file whatever
# status.showUntrackedFiles says.
[ -z "$(git status --porcelain --untracked-files=all --ignore-submodules=none)" ] ||
  die "the working tree has changes. Commit or stash them first, so the install is its own diff"
# git status can't see edits to these, and a rollback's reset would overwrite them.
assumed=$(git ls-files -v | awk '/^[a-z] / { print substr($0, 3) }') || die "git ls-files failed"
if [ -n "$assumed" ]; then
  die "${assumed%%$'\n'*} is marked assume-unchanged, so git status can't see edits to it. Clear it with git update-index --no-assume-unchanged -- <path>, commit or stash what shows up, and rerun. git ls-files -v | grep '^[a-z]' lists them all"
fi

if [ -e "$DIR" ] && [ ! -f "$STAMP_FILE" ]; then
  die "$DIR/ is already there and has no STAMP, so it isn't from this installer. Move it and rerun"
fi
stamp_read=''
if [ -f "$STAMP_FILE" ]; then
  stamp_read=$STAMP_FILE
elif [ -f "$OLD_DIR/STAMP" ]; then
  stamp_read=$OLD_DIR/STAMP
fi

stamped_rigor=''
stamped_layers=''
stamped_go_from=''
if [ -n "$stamp_read" ]; then
  # read fails on a last line with no newline, and a hand-edited stamp can lack one.
  read -r stamped_name _stamped_tag stamped_rigor stamped_rest <"$stamp_read" || true
  [ "${stamped_name:-}" = mission-adjacent ] || die "$stamp_read isn't a mission-adjacent stamp"
  for field in ${stamped_rest:-}; do
    case $field in
      layers=*) stamped_layers=$(echo "${field#layers=}" | tr ',' ' ') ;;
      go-from=*) stamped_go_from=${field#go-from=} ;;
    esac
  done
fi

if [ -z "$rigor" ]; then
  [ -n "$stamp_read" ] || die "the first install needs --rigor baseline or --rigor strict"
  rigor=$stamped_rigor
  case $rigor in
    baseline | strict) ;;
    *) die "$stamp_read names rigor '$rigor'. Use baseline or strict, or pass --rigor" ;;
  esac
fi

if $layers_given; then
  layers=$cli_layers
else
  layers=$stamped_layers
fi
# Sorted and deduplicated, so the stamp and the import list don't depend on flag order.
layers=$(echo "$layers" | tr ' ' '\n' | sed '/^$/d' | sort -u | tr '\n' ' ' | sed 's/ $//')
if [ "$layers" = none ]; then
  layers=''
fi
case " $layers " in
  *' none '*) die "--layer none can't go with other layers" ;;
esac

typescript=false
if [ -f package.json ]; then
  typescript=true
  for lock in package-lock.json yarn.lock bun.lock bun.lockb; do
    [ ! -e "$lock" ] || die "found $lock. Only pnpm is supported"
  done
  command -v pnpm >/dev/null || die "found package.json but no pnpm on PATH"
  command -v node >/dev/null || die "found package.json but no node on PATH"
  pnpm_version=$(pnpm --version)
  # pnpm before 10.5 ignores overrides in pnpm-workspace.yaml, and 11 reads them nowhere else.
  IFS=. read -r pnpm_major pnpm_minor _ <<< "$pnpm_version"
  [ "$pnpm_major" -gt 10 ] || { [ "$pnpm_major" -eq 10 ] && [ "$pnpm_minor" -ge 5 ]; } ||
    die "pnpm $pnpm_version is too old. It needs 10.5 or later"
fi

golang=false
if [ -f go.mod ]; then
  golang=true
  command -v go >/dev/null || die "found go.mod but no go on PATH"
  check_go_version "$(go env GOVERSION)"
  check_golangci_config_is_ours
  check_not_vendored_workspace
  go_from=$(go_freeze_commit)
fi

powershell=false
if has_powershell; then
  powershell=true
  command -v pwsh >/dev/null || die "found PowerShell files but no pwsh on PATH"
  # shellcheck disable=SC2016 # PowerShell expands it, not bash.
  check_pwsh_version "$(pwsh -NoProfile -NonInteractive -Command '$PSVersionTable.PSVersion.ToString()')"
  check_ps_settings_are_ours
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
if $golang; then
  for file in "$rigor.golangci.yml" "$GOLANGCI_MOD" "$GOLANGCI_SUM" "$GO_FREEZE_CHECK" "$GO_RULES" \
    "$GO_GAMING_RULES" "$GOLANGCI_COMPOSE" lint-main.go; do
    [ -f "$release/$file" ] || die "release $tag has no $file"
  done
  [ "$(grep -c '^issues:$' "$release/$rigor.golangci.yml")" -eq 1 ] ||
    die "release $tag's $rigor.golangci.yml has no single issues: block to put the freeze in"
fi
if $powershell; then
  for file in "$rigor.$PS_SETTINGS" psscriptanalyzer.ps1; do
    [ -f "$release/$file" ] || die "release $tag has no $file"
  done
fi
available=$(manifest layers)
for layer in $layers; do
  case " $available " in
    *" $layer "*) ;;
    *)
      known=${available:-none}
      die "release $tag has no layer $layer. It has: ${known// /, }"
      ;;
  esac
done

# A path .gitignore hides would be left out of the commit, and the next clean
# pnpm install would fail on a file: dependency that isn't there. Tracked files
# don't count, so a rerun over an earlier install passes.
check_not_ignored() {
  local path=$1 hit status=0 add
  # -q, not -v: -v also exits 0 when the matching pattern is a ! negation.
  git check-ignore -q -- "$path" || status=$?
  case $status in
    0) ;;
    1) return 0 ;;
    *) die "git check-ignore failed on $path" ;;
  esac
  hit=$(git check-ignore -v -- "$path") || die "git check-ignore failed on $path"
  add=$path
  case $path in
    *.tgz) add="$DIR/*.tgz" ;;
  esac
  die "$path is ignored by ${hit%%$'\t'*}, so a commit would leave it out. Add !$add to .gitignore, commit, and rerun"
}
check_not_ignored "$STAMP_FILE"
check_not_ignored .squawk.toml
if $golang; then
  for path in "$GOLANGCI_FILE" "$GOLANGCI_MOD" "$GOLANGCI_SUM" "$DIR/$GO_FREEZE_CHECK" "$DIR/$GO_RULES" go.sum; do
    check_not_ignored "$path"
  done
  case " $layers " in
    *' gaming '*) check_not_ignored "$DIR/$GO_GAMING_RULES" ;;
  esac
  for source in "$release"/lint-*.go; do
    check_not_ignored "$GO_LINT_DIR/${source##*/lint-}"
  done
fi
if $typescript; then
  for path in "$DIR/$plugin" "$DIR/$config" "$ESLINT_FILE" eslint-suppressions.json; do
    check_not_ignored "$path"
  done
fi
if $powershell; then
  for path in "$PS_SETTINGS" "$PS_FROZEN" "$PS_WRAPPER"; do
    check_not_ignored "$path"
  done
fi

# A write through a symlink lands outside the repo, where a rollback can't
# reach. The files ESLint fixes are handled in skip_files_for_eslint.
check_not_symlink() {
  [ ! -L "$1" ] ||
    die "$1 is a symlink, and the install would write through it to somewhere a failed install can't put back. Replace it with the real file or folder, commit, and rerun"
}
for path in "$DIR" "$STAMP_FILE" .squawk.toml; do
  check_not_symlink "$path"
done
if $golang; then
  for path in "$GOLANGCI_FILE" "$GOLANGCI_MOD" "$GOLANGCI_SUM" "$DIR/$GO_FREEZE_CHECK" "$DIR/$GO_RULES" \
    "$DIR/$GO_GAMING_RULES" go.mod go.sum vendor; do
    check_not_symlink "$path"
  done
fi
if $typescript; then
  for path in "$DIR/$plugin" "$DIR/$config" "$ESLINT_FILE" package.json pnpm-workspace.yaml pnpm-lock.yaml \
    eslint-suppressions.json; do
    check_not_symlink "$path"
  done
fi
if $powershell; then
  for path in "$PS_SETTINGS" "$PS_FROZEN" "$PS_WRAPPER"; do
    check_not_symlink "$path"
  done
fi

# From here on it writes. The tree was clean, so on failure a hard reset and a
# clean of untracked files put back exactly what was there. node_modules isn't
# tracked, so pnpm's changes there stay. Each step runs even if the one before
# failed, say on a held index.lock.
rollback() {
  local left=''
  echo "install.sh: failed, putting the repo back the way it was" >&2
  git reset -q --hard HEAD || left="$left  git reset --hard HEAD"$'\n'
  git clean -q -fd || left="$left  git clean -fd"$'\n'
  if [ -n "$left" ]; then
    printf 'install.sh: git failed above, so the repo is half put back. Finish it by hand:\n%s' "$left" >&2
  fi
}
trap 'status=$?; if [ $status -ne 0 ]; then rollback; fi; rm -rf "$work"; exit $status' EXIT

stamp="mission-adjacent $tag $rigor"
if [ -n "$layers" ]; then
  stamp="$stamp layers=$(echo "$layers" | tr ' ' ',')"
fi
mkdir -p "$DIR"
if $golang; then
  printf '%s go-from=%s\n' "$stamp" "$go_from" >"$STAMP_FILE"
else
  printf '%s\n' "$stamp" >"$STAMP_FILE"
fi
{
  printf '# %s\n' "$stamp"
  cat "$release/$rigor.squawk.toml"
} >.squawk.toml

# Layers spread after loud, so a layer's settings win over the rigor's.
write_eslint_file() {
  local names='' spread='' import=missionAdjacent layer
  if [ "$rigor" = strict ]; then
    names=loud
    spread=$'\n  ...loud,'
  fi
  for layer in $layers; do
    names="$names $layer"
    spread="$spread"$'\n  ...'"$layer,"
  done
  if [ -n "$names" ]; then
    import="missionAdjacent, { $(echo "$names" | tr ' ' '\n' | sed '/^$/d' | sort | tr '\n' ',' | sed 's/,$//; s/,/, /g') }"
  fi
  cat >"$ESLINT_FILE" <<EOF
// $stamp
// Written by install.sh. Rerun it to change the version, rigor or layers, don't edit this.
// Spread it into your eslint.config before your own overrides.
import $import from 'eslint-config-mission-adjacent';

export default [
  ...missionAdjacent,$spread
  { languageOptions: { parserOptions: { projectService: true } } },
];
EOF
}

# pnpm 10 ignores pnpm-workspace.yaml's overrides when package.json has any,
# so the installer's go next to them. pnpm 11 reads only the YAML.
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

# ESLint doesn't read .gitignore, and --fix writes through symlinks. Either way
# it would change files a rollback can't put back. One pattern per path,
# escaped, since ESLint reads them as globs.
skip_files_for_eslint() {
  local path entry
  eslint_skip=()
  git ls-files -z --others --ignored --exclude-standard --directory >"$work/ignored" ||
    die "git ls-files couldn't list the ignored files"
  git ls-files -z --stage >"$work/tracked" || die "git ls-files couldn't list the tracked files"
  while IFS= read -r -d '' entry; do
    case $entry in
      '120000 '*) printf '%s\0' "${entry#*$'\t'}" >>"$work/ignored" ;;
    esac
  done <"$work/tracked"
  while IFS= read -r -d '' path; do
    eslint_skip+=(--ignore-pattern "$(printf '%s' "$path" | sed 's/[][\\*?{}()!+@#]/\\&/g')")
  done <"$work/ignored"
}

# bash 3.2 calls an empty array unbound under set -u, hence the +.
run_eslint() {
  pnpm exec eslint ${eslint_skip[@]+"${eslint_skip[@]}"} "$@"
}

# ESLint exits 1 for problems and 2 when it breaks. Only 1 is expected here.
eslint_problems_ok() {
  local status=0
  run_eslint "$@" || status=$?
  [ $status -le 1 ] || die "eslint $* crashed with exit $status"
}

has_typecheck_script() {
  node -e 'process.exit(require("./package.json").scripts?.typecheck === undefined ? 1 : 0)'
}

# eslint --fix can break types and still pass eslint, so the repo's own
# typecheck runs on both sides of it. Only a pass that turns into a fail stops
# the install. A typecheck that already fails can't tell anyone anything.
freeze() {
  local typecheck=none
  if has_typecheck_script; then
    echo "Running typecheck before the autofix."
    if pnpm run typecheck >"$work/typecheck-before.log" 2>&1; then
      typecheck=passed
    else
      typecheck=failing
      echo "typecheck already fails, so nothing can tell whether eslint --fix breaks it. Run it yourself before committing."
    fi
  else
    echo "No typecheck script in package.json, so nothing checks that eslint --fix kept the types. Run your typecheck before committing."
  fi

  echo "Fixing what fixes itself, then freezing the rest in eslint-suppressions.json."
  skip_files_for_eslint
  # --fix rewrites frozen code too. A suppression whose problem it fixed would
  # make it exit 2, so those get pruned below.
  eslint_problems_ok --fix --pass-on-unpruned-suppressions .
  if [ "$typecheck" = passed ] && ! pnpm run typecheck >"$work/typecheck-after.log" 2>&1; then
    cat "$work/typecheck-after.log" >&2
    die "eslint --fix broke typecheck, which passed before it. The errors are above"
  fi
  # Exits 1 while unfrozen problems remain, which is the point of the next step.
  eslint_problems_ok --prune-suppressions . >/dev/null
  run_eslint --suppress-all . || die "eslint --suppress-all failed. It needs ESLint 9.24 or later"
  run_eslint . || die "eslint . still fails after freezing"
}

# The version golangci-lint itself was built with, and the go.sum lines that
# release shipped for it. A repo that already requires the dsl keeps its own.
require_rules_dsl() {
  local version sums line
  if requires_rules_dsl; then
    return 0
  fi
  version=$(awk -v module="$GO_RULES_DSL" '$1 == module { print $2 }' "$GOLANGCI_MOD")
  [ -n "$version" ] || die "release $tag's $GOLANGCI_MOD doesn't require $GO_RULES_DSL"
  go mod edit -require="$GO_RULES_DSL@$version"
  sums=$(grep -e "^$GO_RULES_DSL $version " -e "^$GO_RULES_DSL $version/go.mod " "$GOLANGCI_SUM") ||
    die "release $tag's $GOLANGCI_SUM has no lines for $GO_RULES_DSL $version"
  touch go.sum
  while IFS= read -r line; do
    grep -qxF -- "$line" go.sum || printf '%s\n' "$line" >>go.sum
  done <<<"$sums"
  # A vendored repo checks every requirement against vendor/modules.txt.
  if [ -f vendor/modules.txt ]; then
    go mod vendor || die "go mod vendor failed after adding $GO_RULES_DSL"
  fi
}

# A line comment above //go:build is allowed, so a rules file gets the stamp
# too.
write_go_rules() {
  local file=$1
  {
    printf '// %s\n' "$stamp"
    cat "$release/$file"
  } >"$DIR/$file"
}

# The lint's own module file keeps golangci-lint's dependencies out of the
# repo's go.mod. Building it once here fails the install, not the repo's CI.
if $golang; then
  # shellcheck disable=SC2086 # layer names are plain words, checked above.
  bash "$release/$GOLANGCI_COMPOSE" "$release/$rigor.golangci.yml" $layers >"$work/golangci.yml" ||
    die "couldn't add layers '$layers' to the Go config"
  {
    printf '# %s\n' "$stamp"
    awk -v pin="$go_from" '
      { print }
      /^issues:$/ {
        print "  # Existing problems are frozen: only lines changed since this commit are"
        print "  # linted. install.sh keeps it, and check-go-freeze.sh fails if it moves."
        print "  new-from-rev: " pin
      }
    ' "$work/golangci.yml"
  } >"$GOLANGCI_FILE"
  cp "$release/$GOLANGCI_MOD" "$release/$GOLANGCI_SUM" .
  cp "$release/$GO_FREEZE_CHECK" "$DIR/"
  # The installer owns the folder, so a file a release dropped goes too.
  rm -rf "$GO_LINT_DIR"
  mkdir -p "$GO_LINT_DIR"
  for source in "$release"/lint-*.go; do
    {
      printf '// %s\n' "$stamp"
      cat "$source"
    } >"$GO_LINT_DIR/${source##*/lint-}"
  done
  write_go_rules "$GO_RULES"
  case " $layers " in
    *' gaming '*) write_go_rules "$GO_GAMING_RULES" ;;
    *) rm -f "$DIR/$GO_GAMING_RULES" ;;
  esac
  require_rules_dsl
  echo "Building golangci-lint."
  # shellcheck disable=SC2086 # GOLANGCI_RUN is a command line, split on purpose.
  $GOLANGCI_RUN version >"$work/golangci-version.log" 2>&1 || {
    cat "$work/golangci-version.log" >&2
    die "go run couldn't build golangci-lint. The output is above"
  }
fi

# The first install freezes everything. A rerun only prunes, except for rules
# the new settings add, which it freezes. It refuses if a rule the old
# settings ran has more problems than its count, which CI should have caught.
if $powershell; then
  previous=''
  if [ -f "$PS_FROZEN" ] && [ -f "$PS_SETTINGS" ]; then
    previous=$work/previous.$PS_SETTINGS
    cp "$PS_SETTINGS" "$previous"
  fi
  {
    printf '# %s\n' "$stamp"
    cat "$release/$rigor.$PS_SETTINGS"
  } >"$PS_SETTINGS"
  cp "$release/psscriptanalyzer.ps1" "$PS_WRAPPER"
  echo "Freezing existing PowerShell problems in $PS_FROZEN."
  if [ ! -f "$PS_FROZEN" ]; then
    $PS_RUN -Freeze || die "the PowerShell freeze failed. The output is above"
  elif [ -n "$previous" ]; then
    $PS_RUN -Prune -Previous "$previous" || die "the PowerShell prune failed. The output is above"
  else
    $PS_RUN -Prune || die "the PowerShell prune failed. The output is above"
  fi
fi

if $typescript; then
  rm -f "$DIR"/eslint-plugin-mission-adjacent-*.tgz "$DIR"/eslint-config-mission-adjacent-*.tgz
  cp "$release/$plugin" "$release/$config" "$DIR/"
  write_eslint_file

  node "$release/install-edit.mjs" dev-dependencies package.json \
    "eslint-config-mission-adjacent=file:$DIR/$config" \
    "eslint-plugin-mission-adjacent=file:$DIR/$plugin" \
    "squawk-cli=$(manifest squawk-cli)"

  # The config's packed package.json asks npm for the plugin, which isn't there.
  # The override points it at the copy here. typescript-eslint is pinned so a
  # framework's own copy doesn't load as a second instance of the plugin.
  ts_eslint=$(manifest typescript-eslint)
  overrides=("eslint-plugin-mission-adjacent=file:$DIR/$plugin" "typescript-eslint=$ts_eslint")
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

# Last, so a failure above never deletes the old copy. An empty vendor/ still
# turns on Go's vendoring.
if [ -d "$OLD_DIR" ]; then
  rm -rf "$OLD_DIR"
  if [ -z "$(ls -A vendor)" ]; then
    rmdir vendor
  fi
  echo "Moved the install from $OLD_DIR/ to $DIR/."
fi

echo
echo "Installed $stamp."
if $golang; then
  echo "Lint Go with: $GOLANGCI_RUN run ./..."
  echo "Existing Go problems are frozen at $go_from. CI needs full history to see that commit."
  echo "Check the pin in CI with: $DIR/$GO_FREEZE_CHECK --base origin/main"
fi
if $powershell; then
  echo "Lint PowerShell with: $PS_RUN"
  echo "Check the PowerShell freeze in CI with: $PS_RUN -Base origin/main"
fi
if ! $typescript; then
  echo "No package.json, so squawk isn't installed. Install squawk $(manifest squawk-cli) yourself."
elif ! eslint_wired; then
  echo "Next: import $ESLINT_FILE into your eslint.config and spread it before your own"
  echo "overrides. docs/adopting.md in mission-adjacent shows how. Commit, then rerun"
  echo "this to freeze what's already there."
fi
echo "Review the diff and commit it."
