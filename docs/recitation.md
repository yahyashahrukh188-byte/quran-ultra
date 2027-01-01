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
