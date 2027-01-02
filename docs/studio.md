# The studio and the theme service

**One published design for every copy of the app.** The studio writes one package: the usual design, the designs the calendar brings in, and the times they show. Each copy of the app fetches it from the same database, checks it, loads its pictures, and then puts it in place in one step.

## Parts

| File | What it does |
| --- | --- |
| `src/design/parts.ts` | Describes every part, layer, field and range once. The app checks designs with it and the studio draws its controls from it. |
| `src/design/look.ts` | The design format and `normalise`, which keeps only what is known and in range. |
| `src/design/when.ts` | Hijri, sunset, prayer, date and weekday rules, and the real phase of the Moon. |
| `src/design/live.ts` | Fetching, version check, real-time updates, the offline copy, and the way back to the last good version. |
| `src/design/themes.ts` | The fifteen ready designs. |
| `src/widgets/` | The moon arc, countdowns, trackers, drawings and background layers. |
| `studio/` | The editor. |
| `supabase/migrations/0005_theme_service.sql` | Publishing, versions, restoring, scheduling, files, copies and the record. |

## Safety

- Only an account in the owners' table can read drafts, upload, publish, schedule or restore. The database enforces it, not the page.
- A design is data: numbers in a range, colours, choices and plain words. Addresses, tags and code are refused by the database and dropped by the app.
- SVG uploads become WebP pictures before they leave the owner's browser.
- Ayahs have no field in the format. Words with Quranic marks typed into a design are dropped.
- What readers write or tick (dhikr, charity, reflections, goals) stays on their device.

## Another copy of the app

`bash scripts/web.sh /folder && bash scripts/studio.sh /folder/index.html`, then put `dist-pages` at that folder on any static host. It takes the published design by itself. To see what it is showing, add its address in the studio under More, Copies of the app.

`ENGINE` in `parts.ts` goes up when the format gains something. Older copies leave out what they do not know, and the studio says so.

## My channel

The `channel` function reads the owner's public YouTube pages every two minutes at most: the Live tab for a stream that is on, and the feed for the newest upload. No key is used. `?check=1` reads a channel that is always live, to prove that streams are noticed. The part sits under the moon (or the greeting), hides itself when there is nothing to show, and opens YouTube.
