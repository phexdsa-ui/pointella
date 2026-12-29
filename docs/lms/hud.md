# Last Man Standing: the HUD

The HUD is everything over the map while you play: the top (clock and teams
in a battle, and Old files · reload when the page came from an old cached copy,
[fresh-files.md](../fresh-files.md)), the counters, the avatar frame with ⛶ and ?, the minimap with
⌂ ⚡ All, the fleets, the skills, the camera discs, the chat and the help
asks. Phex asked: "is the HUD a clear seperate testable part?" It is now one
part with its own files and its own test.

| What | Where |
| --- | --- |
| Markup | `games/lms.html`: `#hud` and its neighbours (`#avatar`, `#gauges`, `#cams`, `#chat` ...) |
| Look | `games/lms/hud.css` (the in-game part of the page's style; the start screen's stays in the page) |
| 🏗 page | `games/lms/built-view.js` full screen over the HUD ([below](#pages-from-your-frame-full-screen-with-a-title)) |
| Aerie board | `games/lms/aerie-view.js` ([wings.md](wings.md) step 5): the `#cam-aerie` camera disc shows only in your own Aerie online; its page is full screen (`aerieWhere` in `ui.js`), the Wing page's look |
| System card | `.gal-board` (`galaxy-view.js`): the picked system on the galaxy map; the map itself keeps clear of every part ([galaxy.md](galaxy.md), "The tactical map") |
| Mail disc | `#cam-mail` ([mail.md](mail.md)): online only, a dot while something is unread. From the fourth camera disc on, a phone on its side shows them in two columns |
| 👁 Watch bar | `games/lms/watch-view.js`: another system live over the map; its bar (👁, name, ✕) right of the camera discs, under the avatar, its discs and the minimap (`watchPlace` in `ui.js`); fleets and skills hide while watching |
| Front strip | Rift Breach only: `#minimap` turns into a wide rounded box with the whole band (`hud.css` `body[data-mode=rift]`, `drawRiftMini` in `ui.js`), ⌂ ⚡ All in a row under its left end ([rift-breach.md](rift-breach.md)) |
| Placing | `games/lms/hud.js`: `createHud()` places what CSS can't (the avatar frame level with the minimap, the camera discs under it, the counters through `gauges.js`) |
| Counters | `games/lms/gauges.js` ([economy.md](economy.md)) |
| Chat | `games/lms/chat.js` (where the open chat sits) |
| Rings and arcs | `games/lms/ring.js`, `.lms-ring` and `.lms-arc` in `hud.css` ([ui-patterns.md](../ui-patterns.md)); test `tests/test-lms-ring.html` |
| A fight's ring and its 3D page | `games/lms/fight-page.js` ([battles.md](battles.md)); test `tests/test-lms-battles.html` |
| A spot's coordinates | `games/lms/place-card.js` ([coordinates.md](coordinates.md)): the card by the spot, over the rest like the planet card; test `tests/test-lms-places.html` |
| What a fleet does | `games/lms/fleet-state.js`: the word and icon on each fleet disc (docked, idle, flying, joining, flying home, fighting, retreating, mining, no ships), the same at the side of the 3D fight |
| Check | `hudAudit(document)` in `hud.js`: every HUD part on screen, by pairs |
| Test | `tests/test-lms-hud.html` |
| Pictures | `tests/hud-shots.mjs` |

## The rules the test holds

For eleven sizes (360×640, 390×844, 412×915, 412×780, 640×360, 844×390,
915×412, 768×1024, 1024×768, 1280×720, 1920×1080) and six states (battle,
chill, chill with the chat open, chill with your frame open, chill with a long name and big numbers, the
galaxy), plus the chat and the keyboard: a tap elsewhere closes the open chat, and after the keyboard
(the window short, then tall again, the HUD played stuck at the short height) the HUD is as tall as the
window and the skills sit at the bottom again:

- **No two parts overlap.** Parts are rounded boxes: a disc is round all the
  way, so discs on an arc may sit by a corner of the frame but not on it.
  Your name lies inside the frame's foot (not a part of its own; the page checks a 16 letter
  name stays inside, on two lines at most). The allowed overlaps: the name field lies in the frame's
  foot while your frame is open, and a tester's badge
  ([testers.md](testers.md)) sits on the frame's top left corner, your ship's level
  ([inside.md](inside.md)) on its top right one. The open chat, the card of a
  spot ([coordinates.md](coordinates.md)) and the planet card ([planets.md](planets.md)) may lie over the rest (`OVER` in `hud.js`), but
  stay on screen.
- **Everything is on screen.**
- **Every disc is big enough to tap**: 30 px at least.

A failing line names the two parts, so a new HUD part only needs a line in
`HUD_PARTS` (in `hud.js`) to be checked against all the others.

The first run found two real overlaps, now fixed: ? sat on the avatar
frame's rounded corner (the arc is now further out), and on big screens ⚡
touched the minimap's edge (the check read the minimap's 50% corner as
50 px; that was the check's own mistake).

## The small words under the icons

Phex: "need a small font description beneath game icons" (with a picture of a framed icon, its name in small
type under it). Every icon disc of the HUD has one short word under it: the skills, the camera discs, ⛶ and ?,
⌂ ⚡ All, your own discs under the frame, and the galaxy map's skills. The words are in `HUD_WORDS` in `ui.js`
(the galaxy's beside its discs, `GK`), put there by `discLabel(button, word)` in `hud.js`; the look is
`.lms-lbl` in `hud.css` (Fredoka 10 px, `--ink`, a dark edge so it reads over the map). The word belongs to its
disc: it dims and hides with it, and a tap on it is a tap on the disc.

- **Choices** made while building, for Phex to confirm: the words themselves; the 🌌 disc says where it goes
  ("Galaxy", "System" on the galaxy map, whose fifth skill, Grid, says what is drawn: "Grid", "Sectors", "Stars"); the arcs and columns are a little wider apart to make room.
- **Without words**: the counters (Phex: "no texts", [economy.md](economy.md)), the fleets (their number is
  there; no room for a word on a phone on its side) and the build ring (costs stand there; a tap says the name).
- Each word is a HUD part (`label` in `HUD_PARTS`), so the sweep checks it against all the others, and the
  page checks that every icon disc has its word under it.

## The keyboard

Phex's phone (Firefox, on its side) kept the HUD at the keyboard's short height after the chat's
keyboard went: the discs were cut off half way until a later resize. `hud.js` `relayout()` makes the
HUD measure itself afresh (its height set to the window's for one layout, then let go) and places the
parts again, on every resize, viewport resize and when a text field lets go (again after 50, 300 and
700 ms while the keyboard slides away). Headless Chrome never shows the bug, so the test plays it by
setting the short height itself; whether it is gone on the phone is open ([gaps](../gaps.md)).
After PR 223 the phone still showed the discs cut off, so `relayout()` now also takes the HUD out of the
page and back in one go (not while its text field has the focus), which makes the browser paint all of it.

In a browser the keyboard lies over the page (`visualViewport` gets shorter); **in the app the page itself
gets shorter**, to about 180 px on its side. The chat takes a page under 300 px high on its side
(`STRIP` in `chat.js`) as the keyboard being up and fills that strip too; upright it keeps at least 180 px,
so its text field is never cut off (Phex, in the app: "the line to enter is hidden beneath the keyboard").
Its list stays at the newest line when the keyboard makes it shorter (Phex: "had to scroll manually"),
unless you scrolled up yourself. The test makes the page shorter for this, both ways.

The test also plays the keyboard on its side twice (a fake `visualViewport` 170 px tall): the text field
must sit above it with the whole chat in the strip, and after the keyboard the chat must be back at the
bottom left with nothing overlapping.

## Pictures

`PW_MODULES=<folder>/node_modules node tests/hud-shots.mjs <out folder>`
writes one picture per state and size (55) outside the repo and says what
the check found in each. Add sizes to keep just those (`412x915 844x390`).
They are for a look by eye: the check knows overlaps, not whether something
looks right.

## The counters and a top bar that grows

Eight counters at most: ships, treasures, ore, ice, gas, energy, and the galaxy's rare resources
**crystal** (mint, a cut gem) and **antimatter** (rose, an atom), which show only once you or your team
hold some (the galaxy's step 3a). With all eight and big numbers they still fit in two lines at every
size the HUD page checks.

The counters fit again whenever the top bar changes size (a `ResizeObserver` on `#top`): the
"Old files · reload" pill (`ui/fresh.js`) comes after the first fit and pushed them onto the bar.
They have no smallest size any more: with big numbers on a small phone a floor of 0.3 let them run
onto the minimap; now they get smaller and stay in their room (**choice**). The HUD page checks both
(chill, big numbers, the pill coming late at 640×360, then every size).

## Blinks, hints and the ⚡ pills

- The HUD measures itself afresh (`relayout` in `hud.js`, taking it out of the page and back) after a
  resize and when a **text field** lets go of the keyboard. It once did that whenever any button lost
  focus, so every tap made the whole HUD and the build ring blink four times (Phex: "the ring flickers
  as whole like 3x").
- The hint pill drops under the counters when it would lie on them (`dropHint` in `ui.js`).
- The ⚡ pills on flying fleets step aside while a fleet ring, the build ring, the open chat or your
  frame is open (**choice**: they lay over them on Phex's phone).

## Your marks on the map

What is yours wears a ring of big blue dots with a wave running round it, the dots swelling as it passes
(`games/lms/fleet-mark.js`): each of your fleets out on the map, and your mothership. A selected fleet's wave is
higher and faster with white crests, and white points stand outside the ring at every quarter. Phex, 2026-12-25:
"our fleet marker is way too fat and its filled glow is disturbing"; a thin faint ring was not it either: "clear
indicator for mine", "same for mine + selected", "some serious animated dot ring, not such thin points". Picked
from four moving ideas ([picture](../mocks/lms/fleet-rings.jpg): comets, gears, wave, lock-on): "i like C but with the 90 degree indicators of lockon on
top". The mothership "is never selected", so it has the one state.

- The points show on selected fleets only, as in the lock-on idea (**choice**).
- Nothing is filled, so the ships and the ground show.
- A fleet's number stands above its ring, its flagship's icon and the mothership's "You" below, clear of the
  dots (**choice**).
- At home only a selected fleet has a mark, small and without points (**choice**).
- Test: `tests/test-lms-mark.html`.

## The camera hole

The map and the grounds of the full screen pages go to the very edge of the screen, under the camera hole;
buttons and text stay clear of its strip, on whichever side it is (**choice**, after Phex's "thats not
fullscreen yet" with a black strip there in the app). `--in-l`, `--in-r`, `--in-t`, `--in-b` in `hud.css`
are the strips: the browser's `env(safe-area-inset-*)`, or what the app says (`Cutout.java` in
`android/shell` sets `--cut-*`; it no longer pads the page for the hole, only for bars and the keyboard).
In JS `insets()` in `hud.js` gives the same in px. A new part at an edge uses these, and `hudAudit` lists
parts in the strip as `hole`. `tests/test-lms-hud.html` plays a hole left, right and on top.

## What only a phone shows

The browser's bars coming and going, the camera hole, a font that loads late
and how small the counters get on an upright phone (two lines at about 0.7)
are for Phex to see ([gaps.md](../gaps.md)).

The chill opening scene ([opening.md](opening.md)) hides the whole HUD while it plays (`body[data-opening]`); its Skip is the one part on screen then (`opening skip` in `HUD_PARTS`), checked by `tests/test-lms-opening.html`.

## Pages from your frame: full screen, with a title

Phex: "such menus please full screen", "same icon + text title". The Wing page, the Mercs page and the
Aerie board open full screen over the HUD (`FULL` in `ui.js`, `z-index: 20`), each with its ✕ and a title:
the icon of the disc that opens it and its name ("Wings" or your Wing's tag and name, "Mercs", "The
Aerie"). The 🏗 page does too since Phex saw it on the phone on its side ("thats not fullscreen
yet": the HUD left it a strip of 130 px); its title is "Buildings" (**choice**). While it is open only the
hint shows over it, above its keys. The Watch bar still sits over the map (**choice**: it shows the map).
Tests: `test-lms-wings.html`, `test-lms-mercs.html`, `test-lms-built.html`.
