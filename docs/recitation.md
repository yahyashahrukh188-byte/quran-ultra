# How well the recitation checker catches mistakes

Measured on 1 January 2027 by planting known mistakes in real recordings and running the app's own code over them.

**Recordings.** 104 ordinary people reciting 83:1-3 on their phones (faraj-elahjal/quran-recitation-dataset), and five reciters across 108 passages from many surahs, made to sound like a phone in a room (hiss, echo, narrow band). Five mistakes were planted in each: one word left out, two left out, a word replaced by another in the same voice, a word replaced by its nearest twin, two words swapped. Half of the people and surahs were used for setting the rules. The figures below are from the other half only (106 clean takes, 530 mistakes).

| | Before | After |
|---|---|---|
| Passage chosen, mistakes marked | 78% | 90% |
| Start anywhere, mistakes marked | 66% | 87% |
| of those, marked red rather than amber: passage chosen | 67% | 81% |
| of those, marked red rather than amber: start anywhere | 58% | 78% |
| Clean takes with any mark: passage chosen / start anywhere | 2 / 3 of 106 | 0 / 1 of 106 |
| False marks in 87 minutes of flawless recitation with poor sound, start anywhere | 24 (5 red) | 26 (13 red) |

The red rows are a share of all planted mistakes. The ten long recitations were also used to set the rules, so their last figure is not independent.

**What this does not show.** Planted mistakes are cleaner than real ones: nobody hesitates, mumbles or half-corrects himself. The makers of Tilawa report 42 of 70 mistakes caught for real learners with the passage known and 20 of 70 without, and those recordings are not public to us, so that figure has not been measured again. It was made for Hafs, and slips in tajweed are judged far less surely than words.

**What changed.**
1. Start anywhere finds the place, then goes over the same recording again as a known passage (`src/recite/follow.ts`).
2. A word swapped for a near twin is reported by the engine as a letter. It now counts as the wrong word, whether or not pronunciation is being checked (`sense` in `src/recite/judge.ts`).
3. Words swapped in order, and doubtful reports that come late, are kept (`src/recite/track.ts`).
4. Half-heard words, neighbours run together and a quiet hamza no longer raise a mark.

Tilawa stays at 3.1.0. In 3.2.0 the place waits at a skipped ayah and does not go on with the reciter.

## Soft voices, mumbling and busy places

Measured with the passage known, on 80 takes from the tuning half (60 with a planted mistake, 20 clean), each made harder by computer. These are imitations, not recordings made in such places.

| | Mistakes caught | Clean takes with a mark |
|---|---|---|
| Normal | 88% | 0 of 20 |
| Soft (-50 dB) | 90% | 2 of 20 |
| Barely audible (-63 dB) | 90% | 2 of 20 |
| Mumbled | 85% | 1 of 20 |
| Crowd, 10 dB below the voice | 88% | 3 of 20 |
| Crowd, 5 dB below the voice | 70% | 6 of 20 |
| Soft and mumbled in a crowd | 72% | 5 of 20 |
| Crowd as loud as the voice | 32% | 7 of 20 |
| Whispered without voice | 37% | 2 of 20 |

Starting anywhere found the right place in all 80 takes for normal, soft, and both quieter crowds.

Tried and left out because they did not help: removing noise first (DeepFilterNet3: 40% instead of 70%), hearing each moment twice with the background turned down (58 to 62%), making it louder or quieter (62 to 70%), the older 68 MB model (65%), and judging more cautiously in noise (63%).

What was wrong was not the hearing but the check for whether someone is still reciting, which took a soft voice for silence (`Pulse` in `src/recite/track.ts`).

## Speed

Measured on 1 January 2027 in Chrome with the model made to run four times slower, about the pace of an ordinary phone. The same recordings, played in real time.

| | Before | After |
|---|---|---|
| A word appears after it is said, start anywhere (middle / slowest tenth) | 7.1 s / 8.8 s | 0.5 s / 0.6 s |
| A word appears after it is said, passage chosen | 0.6 s / 1.1 s | 0.5 s / 0.6 s |
| Longest time the screen stood still | 9.1 s | 0.03 s |

Before, one thread drew the page, listened and judged, and when the place was found it heard the whole recording a second time while everything waited. Now (`web/recite.worker.ts`):
1. `ears` runs the large model and follows the voice. Its words are shown at once (`Track.hear`).
2. `judge` is handed the sounds `ears` worked out, so they are never worked out twice. It finds the mistakes and may fall behind without holding the words back (`Finder.weigh`).
3. Both use the small WASM build of the runtime, served with the app, and are made ready when the page opens for anyone who already has the model.

On six recordings (a skipped ayah, a wrong word, a near twin, a crowd, a jump to another surah) the mistakes of memory were the same before and after. One recording gained a note on pronunciation. "Before" was slowed by the browser and "after" by stretching each run of the model, so the two are close but not identical tests. Neither was a real phone.

## At a mistake

`src/ui/buzz.ts` has one feeling for each thing: two strong pulses for a wrong word, three for words passed over, one light touch when a word is shown, two light ones when a mistake is put right. Browsers on iPhone cannot vibrate (a trick worked up to iOS 26.4 and is tried quietly), so a knock and `Flash` stand in. The iPhone and Android apps use the phone's own haptics. Lessons use `Track.strict` from memory only, never while reading from the page. They let go after seven more words, or nine seconds with no progress, because the listener can be wrong.
