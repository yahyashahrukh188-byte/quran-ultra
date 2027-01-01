#!/usr/bin/env bash
# Puts the previous release back: bash scripts/undo.sh gh-pages (or mirror). Running it twice returns to the newer one.
set -e
O=https://github.com/yahyashahrukh188-byte/quran-ultra; B=${1:-gh-pages}; D=$(mktemp -d); cd "$D"; git init -q
git fetch -q --depth=1 $O "$B" && git tag now FETCH_HEAD; git fetch -q --depth=1 $O "$B-last" && git tag old FETCH_HEAD
git push -qf $O "old^{commit}:refs/heads/$B" "now^{commit}:refs/heads/$B-last"; echo "$B is back to $(git rev-parse --short old)"; rm -rf "$D"
