# Suhuf

A Quran app for iPhone, iPad and Android: the Madinah mushaf page by page, word-by-word listening, tafsir and word roots, a study companion that shows its sources, and memorisation with on-device recitation checking.

Built with Expo SDK 58, React Native 0.88 and TypeScript. One codebase for phones and tablets.

## Run it

```bash
npm install
npx expo run:android      # or run:ios, on a Mac with Xcode
npm test                  # text integrity, layout, search, timings, prayer times, AI safeguards
```

It contains native code (recitation engine, GPU drawing), so it does not run in Expo Go. Every push to `main` also builds the Android app and the iOS simulator app in GitHub Actions; the Android `.apk` is attached to each run under Artifacts.

## How it is put together

| Folder | What is in it |
|---|---|
| `app/` | Screens, one file per route |
| `src/data/` | Quran text, mushaf layout, translations, roots, tajweed, search, online sources |
| `src/audio/` | Player, queue, reciters, downloads |
| `src/ai/` | The study companion: what it looks up, plain commands, and the check on every answer |
| `src/recite/` | Recitation checking |
| `src/hifz/`, `src/worship/` | Spaced repetition; prayer times, Hijri date, Qibla, reminders |
| `src/design/`, `src/ui/`, `src/reader/` | Themes, gold dust shaders, components, reader |
| `scripts/` | Rebuilds the bundled data and artwork; checks online sources |

### Rules the code keeps

- **Quran text is never generated or edited.** It comes from the King Fahd Complex release and tests confirm that all 6,236 ayahs and every word appear once, in order, on the right page and line.
- **The AI cannot put words in the Quran's mouth.** It refers to ayahs by number and the app fills in the verified text. References that do not exist are dropped, and long Arabic passages that are not in the Quran are withheld.
- **Timings are published ones or none.** A reciter without word timings follows ayah by ayah.
- **No secret ships with the app.** The companion runs on open models behind `supabase/functions/ask`. Provider keys are secrets there: `GROQ_API_KEY`, or `CLOUDFLARE_API_TOKEN` with `CLOUDFLARE_ACCOUNT_ID`, or `OPENROUTER_API_KEY`, or your own server with `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL`.
- **Voice stays on the device.** Recitation models run locally, and Tilawa's usage counts are turned off.

### What needs the internet

Reading, five translations and transliteration, search by word and by meaning, roots, tajweed, bookmarks, notes, memorisation and prayer times work offline. The first play of a recitation, tafsir, word meanings and extra translations need a connection once, and are then kept. Claude always needs one. The recitation models (about 40 MB) download on first use.

## Before a store release

1. **Translation rights.** The Hilali and Khan translation bundled here is Tanzil's copy, offered for non-commercial use. QuranEnc permits republishing its current edition unchanged with credit and version number, and the app can download it. For a paid or ad-supported app, get written permission from the publishers of each translation and the recitations.
2. **Word roots** are derived from GPL data. Confirm that this suits how you plan to license the app, or replace `assets/data/roots.json`.
3. **Signing.** The Android build uses a debug key. Create a release key (`eas credentials`) for Play. iOS needs an Apple Developer account.
4. **Quran.com's older public API** is used without an account. For scale, register with the Quran Foundation.
5. Ask a qualified reader to review the text, tajweed marking and recitation feedback.

## Sources

Quran text, layout and font: King Fahd Glorious Quran Printing Complex, Uthmanic Hafs v3.0, prepared by quran.ws (CC BY 4.0). Translations: Tanzil.net, QuranEnc.com. Tafsir, word meanings, timings: Quran.com. Recitations: Quran.com, EveryAyah.com. Roots: Quranic Arabic Corpus 0.4 by Kais Dukes, corrections by mustafa0x (GPL). Tajweed: quran.ws annotations 0.5 (CC BY 4.0), transferred onto this text. Recitation engine: Tilawa (MIT), with react-native-tilawa. Meaning search: GloVe word vectors via wink (MIT, PDDL). Prayer times: Adhan (MIT). Hijri: @umalqura/core (MIT). Typefaces: Marcellus, Newsreader, Hanken Grotesk (OFL).


## Accounts and groups

Reading and listening never need an account. Accounts exist for memorisation groups and run on Supabase.

1. Create a Supabase project and run `supabase/migrations/0001_groups.sql` in it.
2. Build with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (the public "anon" or "publishable" key, never the service key).
3. Connect an email sender in Supabase, because its built-in one is meant only for testing.

The app falls back to the project set in `src/account/config.ts`. The preview build leaves accounts off. `tests/groups.test.ts` runs the database file and tries to get past its rules.


## The studio

`studio/` is a separate, private web app for changing how Suhuf looks. It writes a design (plain data, checked by `src/design/look.ts`) to Supabase, and every app reads the live one when it opens. No store update is needed. A design cannot reach the Quran text. Build it with `bash scripts/studio.sh <address of the web app>`; the two must share a domain for the preview to work.

How publishing, the calendar, files and safety work is described in [docs/studio.md](docs/studio.md).

## Training

`training/finetune.ipynb` teaches an open model from answers readers marked as right. Recitation checking uses Tilawa, an open model that runs on the device.

## Pictures
The prayer skies and the night and desert backgrounds are rendered by `scripts/sky` (atmospheric scattering, volumetric clouds, ray-marched dunes). The Moon uses NASA's public CGI Moon Kit: NASA's Scientific Visualization Studio, Lunar Reconnaissance Orbiter Camera data.
