# Last Man Standing: coordinates

Phex: "We need (a) coordinates (at postings, when clicking places)", then "Systems need numbers based on sectors /
can be alphanumeric. Long name posts (Name + number) where there is place."

So every place can be said, typed and tapped: `Solcae C25 · 512:488` is a spot in the system Solcae.
Looks and pages only: no rule, message or server changed for it.

| What | Where |
| --- | --- |
| Numbers, text and back, the kept places | `games/lms/places.js` (no page in it) |
| The card of a spot | `games/lms/place-card.js` |
| Places in the chat | `pills()` in `games/lms/chat.js` |
| Going there | `goPlace`, `showSpot`, `arrived` in `games/lms/ui.js` |
| Test | `tests/test-lms-places.html` |

## A system's number

Letters for the sector, then two digits. The letters and the way of counting are **choices**, for Phex to confirm.

| Sector | Numbers |
| --- | --- |
| A team's island (Mint, Rose, Amber, Lilac) | `M01` to `M65`, the same with R, A, L; the home is 01, the Aerie 00 |
| A team's wilds | `MW01` to `MW10` |
| A battle zone, between two teams | `MR`, `RA`, `AL`, `LM`, each 01 to 25 |
| The core | `C01` to `C39`; the Heart is `C00` |
| A [fair](fairs.md) | `FA`, `FR`, `FM`, `FS` (Arena, Racing, Market, Stadium), each 00 to 07; 00 is its station |
| Wing halls | `MH01` to `MH15` by rank; your Wing's own hall is `MH00` |

Low numbers are near: counted by lanes from the team's home (a battle zone: from the first team's home), in the core from
the Heart; as near as each other goes by the system's id. Every page works them out alike from the galaxy
(`sectorCodes`), so nothing is sent. A new galaxy layout can give a system another number.

## A spot's numbers

`512:488`: across, then down. The middle of the map is 500:500 and one step is 100 map units (**choice**), so there is
no minus and always three digits. Every team sees the same numbers. A battle and Rift Breach have no systems: only the numbers.

- **Long**, where there is room: `Solcae C25 · 512:488` (the open chat, the cards, the lists).
- **Short**, where there is not: `C25 512:488` (the shut chat, the text line you type in).
- A system your team has not found shows its number only. The text that is sent has only the number, too: the name is put
  in where it is read.

## Where they show

- **A spot on the map**: hold a finger on it (550 ms, **choice**), or tap empty map with no fleet picked. A card comes up by
  the spot, with a ring of dots on it: Flag ([flags.md](flags.md)), Chat, Mail (online), Copy, Keep, Kept, Close. A tap elsewhere shuts it and does its own job.
  With fleets picked a tap still aims, with the numbers under the aiming ring.
- "Select fleets in the sidebar first" now only comes the first two times (**choice**).
- **A planet's card**, where it is right now (planets go round the sun), and **a fight's ring**.
- **The galaxy map**: name and number under the picked system and, close enough, under each one; on its board as a key that
  puts it in the chat.
- **The chat**: lines that happen somewhere have the numbers beside 🎯.
- A tester's report ([testers.md](testers.md)).

## In the chat

The Chat key adds the short form to what you are writing. Anyone can type one, too. In a line it is a pill:

- the system you are in: the camera goes there and the spot's card opens;
- another system: the galaxy map opens on it. Jump goes there, and the spot is shown when you arrive.

## Places you keep

Keep puts a spot on this phone, a flag of your own on the map (`lms.places`, 30 at most: then it says so and keeps the ones you have). Kept opens the list: a name of your own, a tap goes
there, ✕ forgets it.

## Not built

- By the minimap the plan had the numbers of the middle of the view: left out, there is no room on small phones.
