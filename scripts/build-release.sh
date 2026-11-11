#!/usr/bin/env bash
# Builds everything a GitHub release carries, flat in one folder.
#
#   scripts/build-release.sh <tag> <out-dir>
#
# install.sh --from <out-dir> installs from that folder without gh, which is
# how CI tests the installer. The tag has to match the packages' version.
set -euo pipefail

die() {
  echo "build-release: $*" >&2
  exit 1
}

[ $# -eq 2 ] || die "usage: scripts/build-release.sh <tag> <out-dir>"
tag=$1
out=$2

root=$(cd "$(dirname "$0")/.." && pwd -P)
plugin_dir=$root/packages/eslint-plugin-mission-adjacent
config_dir=$root/packages/eslint-config-mission-adjacent

version=$(node -p "require('$plugin_dir/package.json').version")
config_version=$(node -p "require('$config_dir/package.json').version")
[ "$config_version" = "$version" ] || die "plugin is $version but config is $config_version"
[ "$tag" = "v$version" ] || die "tag $tag doesn't match the package version $version"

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
  "$root/scripts/compose-golangci.sh" "$out/"
cp "$root/configs/postgres/baseline.squawk.toml" "$root/configs/postgres/strict.squawk.toml" "$out/"
cp "$root/configs/go/baseline.golangci.yml" "$root/configs/go/strict.golangci.yml" \
  "$root/configs/go/golangci-lint.mod" "$root/configs/go/golangci-lint.sum" "$root/configs/go/rules.go" \
  "$root/configs/go/rules-gaming.go" "$out/"
# golangci-lint's main and the analyzers. Flat here, so lint-main.go becomes
# mission-adjacent/_lint/main.go.
for source in "$root"/configs/go/lint/*.go; do
  cp "$source" "$out/lint-${source##*/}"
done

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
