#!/usr/bin/env bash
# Builds the private studio into dist-studio: bash scripts/studio.sh <address of the web app> 
set -e
APP=${1:-/quran-ultra/index.html}; rm -rf dist-studio; mkdir dist-studio; cp studio/index.html studio/studio.css dist-studio/; cp assets/icon.png dist-studio/icon.png; mkdir dist-studio/scenes; for s in night desert aurora water marble arches; do cp assets/scenes/$s-d.jpg dist-studio/scenes/$s.jpg; done; cp assets/prayer/p-golden.jpg dist-studio/scenes/sky.jpg
npx esbuild studio/main.ts --bundle --format=esm --minify --target=es2022 --outfile=dist-studio/studio.js --define:APP_URL="\"$APP?studio=1\"" --define:API_URL="\"${EXPO_PUBLIC_SUPABASE_URL:-https://jvgpohblrasidymeftkv.supabase.co}\"" --define:API_KEY="\"${EXPO_PUBLIC_SUPABASE_KEY:-sb_publishable_0c9GQEPW7mhSPSlCF7llGA_9BBNIq0o}\"" --log-level=warning
echo '{"name":"Suhuf Studio","short_name":"Studio","start_url":"index.html","display":"standalone","background_color":"#17181A","theme_color":"#17181A","icons":[{"src":"icon.png","sizes":"1024x1024","type":"image/png"}]}' > dist-studio/manifest.json
# A new address for each version, so a browser never keeps an old studio.
V=$(cat dist-studio/studio.js dist-studio/studio.css | sha256sum | cut -c1-8); sed -i "s/studio\.js/studio.js?v=$V/; s/studio\.css/studio.css?v=$V/" dist-studio/index.html
