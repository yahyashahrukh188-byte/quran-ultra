#!/usr/bin/env bash
# Puts the King Fahd Complex page fonts where the web app looks for them: bash scripts/mushaf.sh dist-pages/mushaf
# They live unmodified on the branch `mushaf-fonts` of this repository (145 MB), so the code stays small.
set -e
KEEP=${MUSHAF_FONTS:-$HOME/.cache/mushaf-fonts}
[ -f "$KEEP/v4/p604.woff2" ] || { rm -rf "$KEEP"; git clone -q --depth 1 -b mushaf-fonts https://github.com/yahyashahrukh188-byte/quran-ultra "$KEEP"; }
mkdir -p "$1"; cp -r "$KEEP/v2" "$KEEP/v4" "$1/"
[ "$(ls "$1/v2" | wc -l)" = 604 ] && [ "$(ls "$1/v4" | wc -l)" = 604 ] || { echo 'Mushaf fonts are missing'; exit 1; }
