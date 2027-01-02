# Releases, backups and what to do when something breaks

**Release:** `bash scripts/release.sh <folder> <app address> <branch>` for `gh-pages` and `mirror`. If the build fails, nothing is published. The release people were using is kept as `<branch>-last`. Add a line below after each one: that also starts the live check.

**Undo:** `bash scripts/undo.sh gh-pages` puts the one before back in about a minute.

**Checks:** `.github/workflows/daily.yml` visits the live app each morning and compares the Quran text and listening models with their fingerprints. `build.yml` builds both phone apps on every change and plays a recitation on an Android phone. GitHub emails the owner when either fails. GitHub stops daily checks after 60 days without a change to the project; open Actions and press Enable to start them again.

| If this stops | What readers see |
|---|---|
| quran.com audio | The same reciter plays from mp3quran.net, then everyayah.com where he has separate ayahs |
| tilawa.dev (listening model) | Our own copy, in `web/models`, served beside the app under `listen/` |
| Supabase | The last design stays. Reading, listening, memorising and reciting work. Signing in, groups and publishing wait |
| No internet | The mushaf, bundled translations, memorisation and saved recitations work after the first visit |
| GitHub Pages | The phone apps keep working. On the web, anyone who has opened the app keeps their saved copy |

**Database:** `safe.take()` copies every table at 01:17 UTC and keeps 14 nights. To undo a deletion: `select safe.bring_back('2027-01-02', 'looks');`. It adds what is missing and changes nothing else. These copies are inside the same project, so they do not help if the project itself is lost. For that, the owner presses **More, Backup, Download my backup** in the studio, which has designs and settings but nothing about readers. Full outside backups need the paid Supabase plan.

**Phone apps:** `patches/expo-audio+58.0.12.patch` fixes a crash on Android when the next surah was added to the queue. Keep it until expo-audio passes every player event on itself.

## Log
- 2027-01-02: nightly copies, two homes for the listening models, timeouts everywhere, Android crash fixed.
- 2027-01-02: two places only, Home and the Quran. Listen, Recite and Memorise are inside the reader; the rest is under Settings, More in the app.
- 2027-01-02: lessons stop at a mistake, with stronger vibration, a sound and a red flash.
- 2027-01-02: the owner's YouTube channel on Home.

## Being found
`scripts/pages.mjs` runs at the end of `scripts/web.sh` and writes about 290 plain pages: every surah in English and Arabic, the 30 juz, topics, well-known passages and guides, with `sitemap.xml`, sharing pictures and language links. It stops the build if one letter of the Quran differs from the checked text. Set `SITE_HOST=https://suhufapp.com` and use an empty folder when the app moves to its own address, **before** giving the address to Google Search Console. The mirror and the studio ask not to be listed.

These pages are off until the name and address are settled. Turn them on with `SITE_PAGES=1`.
- 2027-01-02: The full Home screen is back. Settings has its own button at the bottom and is one list.
- 2027-01-02: The Quran is drawn with the King Fahd Complex page fonts: V2, and its tajweed edition when the colours are on. They live on the branch `mushaf-fonts`.
