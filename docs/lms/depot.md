# The Depot

One page for everything you own in Last Man Standing. Phex: "i guess we need a "depot" where players see what they got. extendible for
future things. tabs and so on". `games/lms/depot.js`, `#depot` in `games/lms/hud.css`, test `tests/test-lms-depot.html`. It is step 1
of the four amusement factions (Phex picked "One attraction each"); the market and its trading post come later.

It opens from the **Depot** card on the You tab of [your own window](hud.md#your-own-window), which took the place of the Treasures card and
still says how many treasures you have (choice: no new button on the HUD). `lms.html?depot=junk` opens a tab straight away.

| Tab | What is in it | Its key |
| --- | --- | --- |
| Resources | your bank, only what you have (Chill) | none until the trading post |
| Treasures | still shut, by the monster they came from (Chill) | your Wing's hall, or the Wing page without one; online only |
| Looks | dust, and the looks you found: how rare, for what, whether you wear it | the Hangar |
| Gear | your commander's pieces, also the ones everyone has | the Hangar's commander |
| Junk | what is worth nothing, with how many | none until the market |

- The page only shows. What a thing is for has a place of its own, one key away (choice).
- A tap picks a thing: large in a card beside the grid, upright under it. The key in the card is always in sight.
- An empty tab says how to get some. There is no limit to what fits in (choice).
- Opening a treasure brings Dot Coins ([profile.md](profile.md)). No keys to the market yet: they come with it ([roadmap.md](roadmap.md)).

## A new kind of thing

One entry in `KINDS` in `depot.js`: its tab (id, icon, name), a line about it, the words when it is empty, `items(state)` for what you have,
and, where it is used somewhere, a `key`, with what the key does in `go` in `ui.js`. The page, its sizes and the card need nothing else.

## Junk

Phex: "the trash ivan sells is the trash you get from opening treadures (not everything is valueable)".

- **35 in 100 treasures** hold junk (`JUNK_SHARE` in `games/lms/treasure.js`, one number to change). It is taken from the common looks alone,
  so a treasure is now 25% common, 28% rare, 10% epic, 2% legend, 35% junk (choice).
- It is one of the twenty things Ivan sells in [Relic dealer](../relic.md), by the same keys and names; the test holds the two lists together.
- Opening it takes as long as a common look, so the bar gives nothing away. Then it shows itself, and the Wing's chat hears of it as of any find.
- It piles up: no dust, and dust doesn't buy it. It is kept with the looks (`junk` in the collection), online by the server.
- What a phone collected before its first time online keeps its looks but not its junk: a phone could claim any number, and the market will pay
  for junk one day (choice).
- The pictures are one sheet, `games/lms/junk.webp`, baked from Relic dealer's 3D things with `tools/junk-sheet.mjs`.
