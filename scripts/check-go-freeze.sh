#!/usr/bin/env bash
# Fails when the commit that freezes existing Go problems moves.
#
#   mission-adjacent/check-go-freeze.sh --base origin/main
#
# install.sh pins it once, as issues.new-from-rev in .golangci.yml, and reruns
# keep it. Moving it freezes whatever changed in between, so it only moves by
# hand, and this makes that a failed check someone has to wave through. It also
# fails when the pinned commit isn't in the clone, since golangci-lint only
# logs a warning then. Run it from the repo root with the base branch fetched.
set -euo pipefail

CONFIG=.golangci.yml

die() {
  echo "check-go-freeze: $*" >&2
  exit 1
}

# Matches the line install.sh writes. A re-indented pin reads as removed.
pin_in() {
  sed -n 's/^  new-from-rev: //p'
}

base=''
while [ $# -gt 0 ]; do
  case $1 in
    --base)
      [ $# -ge 2 ] || die "--base needs a ref"
      base=$2
      shift 2
      ;;
    --base=*)
      base=${1#--base=}
      shift
      ;;
    *) die "usage: check-go-freeze.sh --base <ref>" ;;
  esac
done
[ -n "$base" ] || die "usage: check-go-freeze.sh --base <ref>"
[ -f "$CONFIG" ] || die "no $CONFIG here. Run it from the repo root"
git rev-parse --verify --quiet "$base^{commit}" >/dev/null ||
  die "$base isn't a commit here. Fetch the base branch first"

pin=$(pin_in <"$CONFIG")
if [ -n "$pin" ] && ! git cat-file -e "$pin^{commit}" 2>/dev/null; then
  die "the pinned commit $pin isn't in this clone, so golangci-lint reports every frozen problem. Fetch full history (fetch-depth: 0)"
fi

if ! git cat-file -e "$base:$CONFIG" 2>/dev/null; then
  echo "$CONFIG is new on this branch. Review it by hand."
  exit 0
fi
before=$(git show "$base:$CONFIG" | pin_in)
if [ -z "$before" ]; then
  echo "$CONFIG had no pin on $base. Review the one this adds by hand."
  exit 0
fi
[ -n "$pin" ] || die "the freeze pin $before was removed, so every existing problem is reported again. Put it back"
[ "$pin" = "$before" ] || die "the freeze pin moved, $before -> $pin. That freezes everything changed in between. Put it back, or get this reviewed and merged past the check"
echo "$CONFIG: the freeze pin is still $pin."
