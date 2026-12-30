#!/usr/bin/env bash
set -x
mkdir -p screens; ID=app.quranultra; APP=$(find build/Build/Products -name '*.app' -maxdepth 2 | head -1)
DEV=$(xcrun simctl list devices available | grep -E "iPhone 1[5-9]|iPhone Air" | head -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b; xcrun simctl install "$DEV" "$APP" || exit 1
shot() { xcrun simctl io "$DEV" screenshot "screens/$1.png"; }
xcrun simctl launch "$DEV" $ID; sleep 3; shot 00-opening-1; sleep 1; shot 00-opening-2; sleep 9; shot 01-today
go() { xcrun simctl openurl "$DEV" "quranultra://$2"; sleep "${3:-4}"; shot "$1"; }
go 02-mushaf-page "read?ayah=2700" 7; go 03-quran "quran"; go 04-listen "listen"; go 05-study "study"; go 06-worship "worship"; go 07-tafsir "ayah?i=261" 8
xcrun simctl spawn "$DEV" launchctl list | grep $ID || { echo "The app is not running"; exit 1; }
