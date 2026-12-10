#!/usr/bin/env bash
# Builds everything a GitHub release carries, flat in one folder.
#
#   scripts/build-release.sh [--unreleased] <tag> <out-dir>
#
# install.sh --from <out-dir> installs from that folder without gh, which is
# how CI tests the installer. The tag has to match the packages' version, and
# HEAD has to be the tag with nothing changed. --unreleased skips that, so the
# installer tests can build whatever is checked out.
set -euo pipefail

die() {
  echo "build-release: $*" >&2
  exit 1
}

usage="usage: scripts/build-release.sh [--unreleased] <tag> <out-dir>"
unreleased=false
if [ "${1:-}" = --unreleased ]; then
  unreleased=true
  shift
fi
[ $# -eq 2 ] || die "$usage"
tag=$1
out=$2

root=$(cd "$(dirname "$0")/.." && pwd -P)
plugin_dir=$root/packages/eslint-plugin-mission-adjacent
config_dir=$root/packages/eslint-config-mission-adjacent

version=$(node -p "require('$plugin_dir/package.json').version")
config_version=$(node -p "require('$config_dir/package.json').version")
[ "$config_version" = "$version" ] || die "plugin is $version but config is $config_version"
[ "$tag" = "v$version" ] || die "tag $tag doesn't match the package version $version"

# A release is the tagged commit as it is. Anything else ships code no tag points at.
if ! $unreleased; then
  [ -z "$(git -C "$root" status --porcelain --untracked-files=all --ignore-submodules=none)" ] ||
    die "the working tree has changes. Build a release from the tagged commit with nothing changed"
  tagged=$(git -C "$root" rev-parse --verify --quiet "$tag^{commit}") || die "there's no tag $tag. Tag HEAD first"
  [ "$tagged" = "$(git -C "$root" rev-parse HEAD)" ] || die "HEAD isn't $tag. Check out the tag and rerun"
fi

mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || die "$out isn't empty"
out=$(cd "$out" && pwd -P)

pnpm -C "$plugin_dir" build >/dev/null
pnpm -C "$plugin_dir" pack --pack-destination "$out" >/dev/null
pnpm -C "$config_dir" pack --pack-destination "$out" >/dev/null
plugin=eslint-plugin-mission-adjacent-$version.tgz
config=eslint-config-mission-adjacent-$version.tgz
if [ ! -f "$out/$plugin" ] || [ ! -f "$out/$config" ]; then
  die "pnpm pack didn't write $plugin and $config"
fi

# The versions the config was tested with, so the target resolves the same ones.
ts_eslint=$(node -p "require('$config_dir/node_modules/typescript-eslint/package.json').version")
squawk=$(node -p "require('$root/packages/harness/package.json').devDependencies['squawk-cli']")
# rule-tester is a test helper. Nothing the config loads depends on it.
ts_eslint_packages=$(grep -o -E "^  '?@typescript-eslint/[a-z-]+@$ts_eslint" "$root/pnpm-lock.yaml" |
  sed -E "s/^ +'?//; s/@$ts_eslint\$//" | grep -v '/rule-tester$' | sort -u | tr '\n' ' ' | sed 's/ $//')
[ -n "$ts_eslint_packages" ] || die "found no @typescript-eslint packages at $ts_eslint in pnpm-lock.yaml"

# The opt-in layers the config exports. install.sh refuses any other.
layers=gaming
for layer in $layers; do
  node --input-type=module -e "import * as c from '$config_dir/index.js'; process.exit(Array.isArray(c['$layer']) ? 0 : 1)" ||
    die "the config doesn't export the $layer layer"
done

cp "$root/scripts/install.sh" "$root/scripts/install-edit.mjs" "$root/scripts/check-go-freeze.sh" \
  "$root/scripts/compose-golangci.sh" "$root/scripts/psscriptanalyzer.ps1" "$out/"
cp "$root/configs/postgres/baseline.squawk.toml" "$root/configs/postgres/strict.squawk.toml" "$out/"
cp "$root/configs/go/baseline.golangci.yml" "$root/configs/go/strict.golangci.yml" \
  "$root/configs/go/golangci-lint.mod" "$root/configs/go/golangci-lint.sum" "$root/configs/go/rules.go" \
  "$root/configs/go/rules-gaming.go" "$out/"
for rigor in baseline strict; do
  cp "$root/configs/powershell/$rigor.psd1" "$out/$rigor.PSScriptAnalyzerSettings.psd1"
done
# golangci-lint's main and the analyzers. Flat here, so lint-main.go becomes
# mission-adjacent/_lint/main.go.
for source in "$root"/configs/go/lint/*.go; do
  cp "$source" "$out/lint-${source##*/}"
done
# The wrapper carries the rules' hash, which is what makes a rules change miss
# golangci-lint's cache. See rulesSum in configs/go/lint/main.go.
rules_sum=$(node -e "
  const hash = require('crypto').createHash('sha256');
  for (const file of process.argv.slice(1)) hash.update(require('fs').readFileSync(file));
  console.log(hash.digest('hex'));
" "$out/rules.go" "$out/rules-gaming.go")
placeholder='const rulesSum = "unreleased"'
[ "$(grep -cxF "$placeholder" "$out/lint-main.go")" = 1 ] ||
  die "lint/main.go doesn't have the line '$placeholder' exactly once"
sed "s/^$placeholder\$/const rulesSum = \"$rules_sum\"/" "$out/lint-main.go" >"$out/lint-main.go.new"
mv "$out/lint-main.go.new" "$out/lint-main.go"

cat >"$out/release.txt" <<EOF
tag=$tag
plugin=$plugin
config=$config
squawk-cli=$squawk
typescript-eslint=$ts_eslint
typescript-eslint-packages=$ts_eslint_packages
layers=$layers
EOF

echo "Built $tag in $out:"
ls -1 "$out"
