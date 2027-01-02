#!/usr/bin/env bash
# Builds the web app into dist-pages for the folder it is served from: bash scripts/web.sh [/quran-ultra]
set -e
BASE=${1:-/quran-ultra}
# The listener runs on threads of its own, with only the small engine it needs.
npx esbuild web/recite.worker.ts --bundle --format=esm --minify --target=es2022 --resolve-extensions=.worker.ts,.ts,.tsx,.js,.json --outfile=public/recite-worker.js --log-level=warning
cp node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm public/ort.wasm; export EXPO_PUBLIC_ORT=$(md5sum public/ort.wasm | cut -c1-8)
export EXPO_PUBLIC_BUILD=${EXPO_PUBLIC_BUILD:-$(date -u +%Y%m%d%H%M)}
WEB_BASE=$BASE npx expo export -c -p web --output-dir dist-pages
cp assets/icon.png dist-pages/icon.png; touch dist-pages/.nojekyll
rm -f dist-pages/canvaskit.wasm # browsers show finished pictures, so the drawing engine stays home
mkdir -p dist-pages/listen; cp -r web/models/. dist-pages/listen/ # our own copy of the listening models
bash scripts/mushaf.sh dist-pages/mushaf # the King Fahd page fonts
mkdir -p dist-pages/data; cp assets/data/*.json dist-pages/data/
sed "s/@BUILD@/$(date +%s)/" web/sw.js > dist-pages/sw.js
python3 - "$BASE" <<'P'
import json, sys
from pathlib import Path
b, d = sys.argv[1], Path("dist-pages"); p = d / "index.html"
head = f'''<link rel="apple-touch-icon" href="{b}/icon.png"><link rel="manifest" href="{b}/manifest.json"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="theme-color" content="#050506"><meta name="description" content="Read the Madinah mushaf, listen with word-by-word highlighting, study tafsir and word roots, memorise, and see prayer times."><style>body{{background:#050506}}</style></head>'''
p.write_text(p.read_text().replace("</head>", head, 1))
t = p.read_text().replace('width=device-width, initial-scale=1, shrink-to-fit=no', 'width=device-width, initial-scale=1, viewport-fit=cover').replace('<meta name="theme-color"', '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Suhuf"><meta name="theme-color"')
pre = ''.join(f'<link rel="preload" as="fetch" crossorigin href="{b}/data/{n}.json">' for n in ('quran', 'layout', 'tr-hilali'))
p.write_text(t.replace('</head>', pre + '</head>', 1))
(d / "manifest.json").write_text(json.dumps({"name": "Suhuf صُحُف", "short_name": "Suhuf", "start_url": f"{b}/index.html", "scope": f"{b}/", "display": "standalone", "background_color": "#050506", "theme_color": "#050506", "icons": [{"src": f"{b}/icon.png", "sizes": "1024x1024", "type": "image/png", "purpose": "any"}]}))
P
python3 scripts/opening.py dist-pages/index.html
# Just after an update a phone can still hold the page before it, which asks for a file that is gone. Then the page fetches itself afresh, and says so if it cannot.
python3 - <<'P'
from pathlib import Path
p = Path("dist-pages/index.html"); t = p.read_text()
heal = '''<script>self.__heal=function(){var k='healed',n=0;try{n=+sessionStorage[k]||0;sessionStorage[k]=n+1}catch(e){n=9}if(n<2){var go=function(){var u=new URL(location.href);u.searchParams.set('fresh',Date.now());location.replace(u)};(self.caches?caches.keys().then(function(l){return Promise.all(l.map(function(x){return x.indexOf('app-')===0&&caches.delete(x)}))}):Promise.resolve()).then(go,go)}else{try{delete sessionStorage[k]}catch(e){}var o=document.getElementById('opening');o&&o.remove();document.body.insertAdjacentHTML('beforeend','<div style="position:fixed;inset:0;display:grid;place-content:center;gap:16px;text-align:center;background:#07110e;color:#F0EADC;font:17px system-ui"><div>Suhuf could not load.<br>Check your connection.</div><button onclick="location.reload()" style="font:inherit;padding:12px 20px;border-radius:14px;border:0;background:#C8AA70">Try again</button></div>')}};addEventListener('load',function(){setTimeout(function(){try{delete sessionStorage.healed}catch(e){}},8000)})</script>'''
assert '.js" defer' in t; t = t.replace('.js" defer', '.js" onerror="__heal()" defer', 1).replace('</head>', heal + '</head>', 1); p.write_text(t)
P
cp dist-pages/index.html dist-pages/404.html # deep links and refreshes land in the app
# Off until the app has its final name and address: SITE_PAGES=1 turns them on.
# Pages for search engines belong to one address only. Second copies ask not to be listed, so the two never compete.
if [[ "$BASE" == */mirror ]]; then sed -i 's#</head>#<meta name="robots" content="noindex"></head>#' dist-pages/index.html dist-pages/404.html; elif [ "${SITE_PAGES:-0}" = 1 ]; then node scripts/pages.mjs dist-pages "$BASE" "${SITE_HOST:-https://yahyashahrukh188-byte.github.io}"; fi
# A phone may still hold an older copy of the app that asks for this file when it opens.
cp tests/tajweed-corpus.json dist-pages/data/tajweed.json
