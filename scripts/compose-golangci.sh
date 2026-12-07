#!/usr/bin/env bash
# Adds opt-in layers to a golangci-lint config and prints the result.
#
#   compose-golangci.sh <config> [<layer>]...
#
# golangci-lint reads one file and has no include, so a layer edits lines the
# base config has exactly once. A base config without them fails here instead
# of shipping without the layer. install.sh runs this, and so does the harness.
set -euo pipefail

die() {
  echo "compose-golangci: $*" >&2
  exit 1
}

# gosec G404 and the gaming ruleguard rules, at either rigor.
gaming() {
  # shellcheck disable=SC2016 # ${config-path} is golangci-lint's, not the shell's.
  awk -v rules=',${config-path}/mission-adjacent/rules-gaming.go' '
    # Which linter settings block this is, so G404 lands only under gosec.
    /^    [a-z-]+:$/ { section = $1 }
    section == "gosec:" && /^      includes:$/ {
      print
      print "        # Gaming layer, RNG-1: math/rand anywhere."
      print "        - G404"
      includes++
      next
    }
    # The only rules: key ten spaces deep is the ruleguard one.
    /^          rules: / { print $0 rules; ruleguard++; next }
    { print }
    END { exit (includes == 1 && ruleguard == 1) ? 0 : 1 }
  '
}

[ $# -ge 1 ] || die "usage: compose-golangci.sh <config> [<layer>]..."
config=$1
shift
[ -f "$config" ] || die "no config at $config"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp "$config" "$work/config.yml"
for layer in "$@"; do
  case $layer in
    gaming) gaming <"$work/config.yml" >"$work/next.yml" ||
      die "$config doesn't have gosec includes and one ruleguard rules line, so the gaming layer can't go in" ;;
    *) die "no Go layer named $layer" ;;
  esac
  mv "$work/next.yml" "$work/config.yml"
done
cat "$work/config.yml"
