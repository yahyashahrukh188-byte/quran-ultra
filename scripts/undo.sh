#!/usr/bin/env bash
# Puts the previous release back: bash scripts/undo.sh gh-pages (or mirror). Running it twice returns to the newer one.
set -e
R=repos/yahyashahrukh188-byte/quran-ultra/git/refs; B=${1:-gh-pages}
NOW=$(gh api "$R/heads/$B" -q .object.sha); OLD=$(gh api "$R/heads/$B-last" -q .object.sha)
gh api -X PATCH "$R/heads/$B" -f sha=$OLD -F force=true >/dev/null; gh api -X PATCH "$R/heads/$B-last" -f sha=$NOW -F force=true >/dev/null; echo "$B is back to $OLD"
