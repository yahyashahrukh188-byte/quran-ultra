#!/usr/bin/env bash
# Installs the release build on an emulator, opens each screen and photographs it.
set -x
mkdir -p screens; PKG=app.suhuf
adb install -r out/*.apk || exit 1
adb logcat -c
shot() { adb exec-out screencap -p > "screens/$1.png"; }
go() { adb shell am start -W -a android.intent.action.VIEW -d "suhuf://$2" $PKG >/dev/null; sleep "${3:-4}"; shot "$1"; }
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1; sleep 3; for i in 1 2 3 4; do shot "00-opening-$i"; done; sleep 6; shot 01-today
go 02-mushaf-page "read?ayah=2700"; go 03-fatihah "read?ayah=0"; go 04-quran "quran"; go 05-listen "listen"; go 06-memorise "hifz"; go 07-study "study"; go 08-worship "worship"; go 09-settings "settings"
go 10-tafsir "ayah?i=261" 8; go 11-words "ayah?i=0&tab=words" 8; go 12-tajweed "ayah?i=9&tab=tajweed"; go 13-search "search?q=straight%20path"; go 14-root "root/%D8%B1%D8%AD%D9%85"; go 15-recite "recite?from=6221&to=6224"
# Real recitation from the network: start it from the mushaf, then open the player.
go 16-mushaf-again "read?ayah=6221" 5; adb shell input tap 110 2235; sleep 9; shot 17-playing; go 18-player "player" 3; sleep 4; shot 19-player-later
# The next surah begins by itself. This is where the phone app once crashed.
sleep 40; shot 20-next-surah
adb logcat -d > screens/logcat.txt; grep -E "FATAL|ReactNativeJS|AndroidRuntime" screens/logcat.txt | tail -60 > screens/errors.txt; cat screens/errors.txt
adb shell pidof $PKG || { echo "The app is no longer running"; exit 1; }
if grep -q "FATAL EXCEPTION" screens/logcat.txt; then exit 1; fi
