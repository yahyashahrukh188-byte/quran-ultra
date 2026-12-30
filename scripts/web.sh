#!/usr/bin/env bash
# Builds the web app for GitHub Pages into dist-pages.
set -e
WEB_BASE=/quran-ultra npx expo export -c -p web --output-dir dist-pages
cp assets/icon.png dist-pages/icon.png; touch dist-pages/.nojekyll
sed -i 's#</head>#<link rel="apple-touch-icon" href="/quran-ultra/icon.png"><link rel="manifest" href="/quran-ultra/manifest.json"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="\#050506"><meta name="description" content="Read the Madinah mushaf, listen with word-by-word highlighting, study tafsir and word roots, memorise, and see prayer times."><style>body{background:\#050506}</style></head>#' dist-pages/index.html
echo '{"name":"Quran Ultra","short_name":"Quran Ultra","start_url":"/quran-ultra/","scope":"/quran-ultra/","display":"standalone","background_color":"#050506","theme_color":"#050506","icons":[{"src":"/quran-ultra/icon.png","sizes":"1024x1024","type":"image/png"}]}' > dist-pages/manifest.json
cp dist-pages/index.html dist-pages/404.html # deep links and refreshes land in the app
