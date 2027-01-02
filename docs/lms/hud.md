# Last Man Standing: the HUD

The HUD is everything over the map while you play: the top (clock and teams
in a battle, and Old files · reload when the page came from an old cached copy,
[fresh-files.md](../fresh-files.md)), the counters, the avatar frame with Menu and ⛶, the minimap with
Map or Last ask beside it, the fleets with All, Home and Speed, what you do on the left, where you go at the bottom, the chat and the help
asks. Phex asked: "is the HUD a clear seperate testable part?" It is now one
part with its own files and its own test.

| What | Where |
| --- | --- |
| Markup | `games/lms.html`: `#hud` and its neighbours (`#avatar`, `#gauges`, `#skills`, `#orders`, `#cams`, `#compass`, `#chat` ...) |
| Look | `games/lms/hud.css` (the in-game part of the page's style; the start screen's stays in the page) |
| 🏗 page | `games/lms/built-view.js` full screen over the HUD ([below](#pages-from-your-frame-full-screen-with-a-title)) |
| Aerie board | `games/lms/aerie-view.js` ([wings.md](wings.md) step 5): the `#cam-aerie` place shows only in your own Aerie online; its page is full screen (`aerieWhere` in `ui.js`), the Wing page's look |
| System card | `.gal-board` (`galaxy-view.js`): the picked system on the galaxy map; the map itself keeps clear of every part ([galaxy.md](galaxy.md), "The tactical map") |
| Mail disc | `#cam-mail` ([mail.md](mail.md)): online only, a dot while something is unread. |
| 👁 Watch bar | `games/lms/watch-view.js`: another system live over the map; its bar (👁, name, ✕) under the avatar, its discs and the minimap (`watchPlace` in `ui.js`); fleets and skills hide while watching |
| Front strip | Rift Breach only: `#minimap` turns into a wide rounded box with the whole band (`hud.css` `body[data-mode=rift]`, `drawRiftMini` in `minimap.js`), Last ask beside it, upright under its left end ([rift-breach.md](rift-breach.md)) |
| Placing | `games/lms/hud.js`: `createHud()` places what CSS can't (the avatar frame level with the minimap, what you do, the fleets' orders, the places and the corner, the counters through `gauges.js`) |
| Counters | `games/lms/gauges.js` ([economy.md](economy.md)) |
| Chat | `games/lms/chat.js` (where the open chat sits) |
| Rings | `games/lms/ring.js`, `.lms-ring` in `hud.css` ([ui-patterns.md](../ui-patterns.md)); test `tests/test-lms-ring.html` |
| The move ring | `games/lms/aim-ring.js`: round the spot you tapped with fleets picked, and under the see-through station ([rules.md](rules.md#sending)); test `tests/test-lms-move-ring.html` |
| The Overview | `games/lms/overview.js`, the tab `#ovTab` and its panel `#overview` ([below](#the-overview)); test `tests/test-lms-overview.html` |
| A fight's ring and its 3D page | `games/lms/fight-page.js` ([battles.md](battles.md)); test `tests/test-lms-battles.html` |
| A spot's coordinates | `games/lms/place-card.js` ([coordinates.md](coordinates.md)): the card by the spot, over the rest like the planet card; test `tests/test-lms-places.html` |
| What a fleet does | `games/lms/fleet-state.js`: the word and icon on each fleet disc (docked, idle, flying, joining, flying home, fighting, retreating, mining, flying to the rally, at the rally, no ships), the same at the side of the 3D fight |
| Check | `hudAudit(document)` in `hud.js`: every HUD part on screen, by pairs |
| Test | `tests/test-lms-hud.html`, where the buttons stand: `tests/test-lms-hud-sides.html` |
| Pictures | `tests/hud-shots.mjs` |

## HUD elements

Every bar has a name (Phex, 2026-12-29: "name the bars and put them in the docs"). Use it in talk, pull requests and tests; "the Compass" was asked
for by its job, the names themselves are choices for Phex to confirm.

![The HUD's elements by name, on a phone held upright](../mocks/lms/hud-elements.jpg)

| Name | What stands in it | In the code |
| --- | --- | --- |
| **Frame** | your picture, power (Chill) and ship's level on its edge, Menu, Full | `#avatar` |
| **Time of day** | your own time, UTC beside it ([below](#the-time-of-day)) | `#dayClock` |
| **Points** | Dot Coins, mission, exploration and team points, one under the other ([profile.md](profile.md)); Chill only | `#pts` |
| **Counters** | what you have: command, resources | `#gauges` |
| **Minimap** | the small map, Map and 3D (in Chill, [system-3d.md](system-3d.md)) or Last ask (in a battle) beside it | `#minimap`, `#sideTop` |
| **Orders** | Together ([flags.md](flags.md)), Speed, Home, All: for your fleets | `#orders` |
| **Rally bar** | a rally you are in, the count before its attack, its flight ([flags.md](flags.md)); under the Orders | `#rbar` |
| **Fleets** | your five fleets, each with its **fleet slot**: a small button for Speed or Retreat | `#side`, `#side .fa` |
| **Compass** | where you can go from what you look at, two keys ([below](#the-compass)) | `#compass` |
| **Places** | Built, Wing, Mercs, Mail, Aerie | `#cams` |
| **Fold strip** | the thin strip that folds the Places away | `#camsFold` |
| **Actions** | what you do: Build, Teleport, Flag ([flags.md](flags.md)), Shield, Breaker, Fortify, the crew's skills you tap ([crew-gear.md](crew-gear.md)), Double, Ask help; the galaxy map's own keys | `#skills` |
| **Overview tab** | opens everything of yours that is running | `#ovTab` |
| **Chat line** | opens the chat | `#chatBar` |

A new part of the HUD gets a row here and a line in `HUD_PARTS` (`hud.js`).

### The Compass

Phex, 2026-12-29: "that group must be visible consistant in other views, just toggled to the right options". The same two keys at the
same spot, whatever you look at ([picture](../mocks/lms/hud-compass.jpg)):

| You look at | First key | Second key |
| --- | --- | --- |
| the map, in Chill | Galaxy | Station; Inside while your mothership is centred |
| the galaxy map | System: back to the map | Home: your home system; Inside while that is the one in focus (Phex: "when home and focus are equal, it could show instead the inside icon"): picked, near and on the screen (there is no second ⌂ among the Actions, Phex: "redundant") |
| your ship's rooms | Galaxy | Outside: back to the map |
| another system, Watch | Galaxy | Station: back to your own system, at your mothership |
| a fight in 3D | Galaxy, in a battle Map | Station: out of the fight, at your mothership |
| your system in 3D ([system-3d.md](system-3d.md)) | the map's: it is the same map | the map's |
| a battle's map | Map | Station |

- It does not move from view to view: the galaxy map hides the Fleets but still measures them, the rooms' page keeps clear of it.
- It steps aside while you furnish a room (a shelf, the plan or a thing in hand is open), with the fight's controls hidden and under its camera menu (choice).
- Pages with a title and a ✕ of their own (Built, Mail, Wing, Hangar ...) are menus, not places: no Compass there (choice).

## Your picture stays free

Phex, 2027-01-02, on your name lying over the picture: "it seriously needs to go elsewhere or go for good". It went for good: your name is in
[your own window](#your-own-window), a tap on the picture, and on your [profile](profile.md); others still see it at your mothership. On the
picture's edge stand only your ship's level (top left, clear of Menu; testers have their badge top right) and your power ([mock-up](../mocks/lms/power-plate.jpg), B).

## The time of day

Phex, 2026-12-29: "the game needs a UTC+local time clock too" ([mock-up](../mocks/lms/flags-clock.jpg), "Build it all"). Right under your frame, in
every view and at every size: one small line, your own time and UTC beside it (Phex, 2027-01-02, about the big one before: "you can make the clock
way smaller. its too huge"; events and the Wing ranking go by UTC). `games/lms/day-clock.js`, test
`tests/test-lms-clock.html`.

- Both are 24 hours, whatever the phone is set to (**choice**).
- **A number that races down is time left, one that stands is a time of day.** Phex took the time left on a rally flag for a time of day: "do as timer
  showing milliseconds and moving rapid down would do the trick too". So a battle's time left at the top runs in hundredths, the last two digits small
  and amber (`race` in `ui/text.js`). A new timer that runs out on the map does the same.

## Every side has its job

Phex, 2026-12-29: "the HUD button placement needs a bit of an overall strategy, kinda think they are a bit wild mixed now".
The names of the bars are [above](#hud-elements). The plan came out of three rounds of mock-ups, close to what Phex's players know, and Phex said "do it all"
([upright](../mocks/lms/hud-d2-upright.jpg), [chill](../mocks/lms/hud-d2-chill.jpg), [battle](../mocks/lms/hud-d2-battle.jpg)).
**A new button goes to the side whose job it is:**

| Side | Its job | What stands there |
| --- | --- | --- |
| Top left | you | your frame, Menu, ⛶ |
| Top right | looking round | the minimap, Map (in Chill), Last ask (in a battle) |
| Lower left, over the chat | what you **do** (`#skills`) | Build, Teleport, Shield, Breaker, Fortify, Double, Ask help; on the galaxy map its own keys |
| Right edge | your fleets (`#side`, `#orders`) | the fleets, over them All, Home, Speed. Phex: "the fleets stay as they are" |
| Bottom right | where you **go** (`#cams`, `#compass`) | the row of places: Built, Wing, Mercs, Mail, Aerie; big in the corner Galaxy and Station (which turns into Inside), in a battle Map and Station |
| Lowest | talking | the chat line |

- **Upright** there is one lane only, the row of places right over the chat; the corner stands up the right edge under the fleets
  (Phex: "so there is no 2nd deep lane mid screen"). A short phone has no room for that: there Galaxy and Station stand side by side over the row (choice).
- **Upright** All, Home and Speed stand right beneath the minimap and the fleets in the middle between them and the corner (Phex: "red section should
  stick at the top beneath the minimap. yellow section should be centered between the top and bottom buttons").
- **The fleet slot** beside each fleet (Phex, 2026-12-29: "next to each fleet button in a general slot an smaller action button containing speedup or retreat of that
  single fleet. those options are exclusive so need only one slot"): Speed while it flies, Retreat while it fights, empty else (`fleetAct` in `fleet-state.js`). It is for that
  fleet alone and leaves the group as it is. Speed counts down to its next use. For 0.45 s after it changes it takes no tap, so a Speed tapped as the fleet arrives is no Retreat (choice).
  Its place is always kept, so nothing moves when a fleet sets off. The same slot stands beside the fleets over a fight in 3D.
- **A fleet's flagship** shows as its icon at the top right of the fleet, over the icon of what it does (Phex: "what I miss is an icon for the assigned flagship"); the same over a fight in 3D.
- **A fleet's number** is one to five dots on its left rim, like on a die, on the map and over a fight in 3D (Phex: "we would probably save some space when we move the left side icons to the right and visualise the number different", and picked it from three; [mock](../mocks/lms/fleet-number.jpg)). The state and flagship icons stand on the right rim, so the fleet slot is 12 px closer.
- **Station is Inside** while your mothership is in the middle of the screen (Phex: "the inside could be simply a toggle when the mothership is focused
  and centered"): a tap on Station flies there, the same key then opens the rooms ([inside.md](inside.md)). 36 px off the middle turn it on, 72 px off;
  far zoomed out it stays Station, and a double tap does not go in (choice). Only in Chill.
- **On its side and on a computer** the row and the corner are one line, left of the fleets where they reach down to it. On a phone on its side
  what you do lies in rows, and All, Home and Speed stand in a row beneath the minimap, as upright (left of the fleets Phex found them
  "displaced", beside the minimap: "i dont like it. doesnt it fit beneath the minimap with some minor adjustments?", [mock](../mocks/lms/orders-side.jpg)). For that the fleets
  move down (Phex: "fleet can also move a bit down") and get smaller where they must, 44 to 31 px, and under 380 px of height the minimap shrinks too (choice; `packFleets`).
- **The strip** at the row's outer end folds the places away and back (Phex: "make it seriously thin"): 12 px, a finger's room beside
  it takes the tap too. Folded it keeps a rose dot while something is new. It is kept on the phone (`lms.placesFolded`). On a low
  screen the row folds by itself while you build, the ring needs the room (choice). In a small window (under 560 px wide, not upright) it starts folded and a tap opens it for the moment (choice).
- A single place needs no row and no strip: in a battle online Mail stands alone (choice).
- On a very low window (a phone on its side with the browser's bar) the Orders stand two by two left of the fleets, clear of the Compass
  (Phex's picture of 2026-12-30 had Together on Inside).
- Your team's asks for help stand beside the column under your frame, on a low screen in a line over the rows (choice).
- `hud.js` places all of it (`placeActions`, `placeOrders`, `placePlaces`), again whenever a button comes or goes.

## The Overview

A tab as thin as the strip, on the left edge right over what you do, opens a panel with **everything of yours that is running**
(Phex, on pictures of the game their players know: "thats what my players are used to"; [mock-up](../mocks/lms/hud-overview.jpg), "do it all").
Its rose number counts what runs.

- **Tabs** (Phex: "overview needs tabs inside"): Missions in Chill, the first ([missions.md](missions.md)), Fleets (each one out, with what it does; the ones at home in one row), Flags (by who
  set them; in Chill with Wing and Team as tabs inside, the team folded Wing by Wing, [flags.md](flags.md#by-wing)), Building (your team's sites and next levels, with the convoy's way), Mercs and Crew (the skills
  you tap with their waits, and when commander, gear and trees can change again, [crew-gear.md](crew-gear.md)). Each
  has the number of what runs in it, and the panel opens on the tab you had last. In Chill all are always there; in the other modes Building
  and Mercs only with something in them (**choice**).
- **War** (Phex: "we also need war tabs there. ongoing battles for wing and team seperated"), `games/lms/war-tab.js`: every battle going on that your
  team is in, with three tabs of its own. **Wing**: someone of your Wing (you too) fights other teams there. **Team**: the rest of those, so no
  battle is in both (**choice**). **PvE** (Phex: "i would put PvE fights in a seperate tab"): every fight with a monster, yours first, then
  your Wing's, then the team's (**choice**). It opens on the first with a fight until you pick one. A row says who against whom, the ships of both sides and a line in their colours; for a monster its health. In Chill they come from every system that is awake: the server's `fights`
  message, asked every 2 s while the tab is open, else every 10 s, 20 rows a tab at most. Go looks there; in another system it opens the
  galaxy map on it, with Jump. They do not count in the tab's rose number outside, which is for what is yours (**choice**). A match outside
  the galaxy has only Team and PvE.
- **Help asks**, the ones on screen, stand over the tabs, so they show on every one (**choice**).
- **A row is icons, numbers and names, no sentence** (Phex: "iconize the texts"; "the tabs are fine", so those keep their words). A fleet: its
  kind, its number, what it does. A flag: its kind, who set it, then an event's time, a place's number, a rally's people and fleets, or the
  station it stands on. A battle: both names in their teams' colours round the blades. The sentence is still there for a held finger and a
  screen reader (`title`). What each icon stands for is a **choice**.
- **Each row** has a line of dots that fills, the time left and one key, an icon: **Go** is a pin with the coordinates under it (Phex: "location
  instead of go", read as both), in another system the galaxy with that system's number; it looks there and closes the panel, **Speed** speeds that fleet up and
  the panel stays, **Send** picks the fleets at home for the map, **Call** opens the Mercs page (choice).
- The dots fill from the moment the page first saw the row: the rules keep no start time, so after a reload they start again (choice).
- A tap beside the panel, on the tab or Escape closes it. On the galaxy map, in Watch and over a 3D fight there is no tab (choice).

## Your own window

A tap on your frame opens **one window for all about you** (Phex, on pictures of the game their players know: "thats what my players are
used to"; [mock-up](../mocks/lms/hud-own-window.jpg), "do it all"). It took the place of the discs that lined up under the frame.
`games/lms/own-window.js`, markup `#meWin` in `games/lms.html`; test `tests/test-lms-own-window.html`.

| Tab | What is in it |
| --- | --- |
| You | your picture (Photo, Picture, Remove, Share), your name, your ship's level, your Wing (online in Chill), the [Depot](depot.md): everything you own, with how many treasures wait (Chill), your [Profile](profile.md): badges, power, points (Chill), the [Crew](crew.md): who wants to talk to you, their stories |
| Ship | the level and how near the next one is; Go inside (Chill) |
| Outfit | your commander and the ship looks, both in the Hangar |
| Friends | friends, mail, your number and recovery code, blocked; offline a line says they are for online. A number while something waits |
| Settings | full screen, music, the language, how the galaxy map looks (Neon or Realistic, [galaxy.md](galaxy.md#neon-and-realistic)), the tester code, the menu |

- **Your picture** (Phex: "picture / photo selection need a way to adjust the shown place"): after Photo or Picture the whole picture lies behind
  the frame, dimmed beside it. One finger moves it, two fingers, the wheel or the discs zoom (up to 6 times);
  it never leaves the frame empty. **Keep it** puts that part in your frame; Cancel, a tab, ✕ or Escape change nothing. Later a tap on your
  picture in the window (the small sign on its corner) opens it again as you left it. `games/lms/picture-fit.js`. Choices: the picture is kept
  on this phone at up to 1024 px (`lms.pictureWhole`), the frame's part at 320 px (`lms.picture`); without a picture the tap opens the phone's
  pictures; your commander's picture can't be moved.
- The big pages (Hangar, People, Wing) stay full screen pages of their own: a card opens them and the window closes (choice).
- The game goes on behind it. Enter in the name, the ✕, a tap beside it or Escape closes it and keeps the name typed.
- Upright only the open tab has its word, the others their icon (as in the mock-up).

## The chat

Shut it is the chat line at the bottom, two lines. A tap opens **a panel from the left edge** (Phex, on pictures of the game their
players know: "and thats the chat system"; [mock-up](../mocks/lms/hud-chat.jpg), "do it all"). `games/lms/chat.js`, markup `#chat`;
test `tests/test-lms-chat-panel.html`.

- Its channels stand down the side: **Everyone** (the match, online), **Team**, **Wing**. A rose number says what people wrote in a
  channel you do not look at; what happens to your team is not counted (choice). Opening the chat clears only the open one.
- A person's line is a bubble with their name and the time over it and a tile with their first letter in their team's colour; yours stand at the
  right in blue. What happens stays a plain line.
- The ✕ tab on its edge, or a touch anywhere else, shuts it. A text not sent yet stays as a small box in the chat line's place.
- It leaves the fleets and the minimap free on a phone on its side; upright it covers four fifths of the width (choice).
- **Groups** at the bottom of its side opens your group chats in the mail ([mail.md](mail.md#groups)), online only.
- **Translate** under it shows what others write in your language, on or off ([translate.md](translate.md)).
- Not in it: gifts (Phex: "ignore").

## The rules the test holds

For twelve sizes (360×640, 390×844, 412×915, 412×780, 640×360, 844×390, 752×302,
915×412, 768×1024, 1024×768, 1280×720, 1920×1080) and six states (battle,
chill, chill with the chat open, chill with your own window open, chill with big numbers, the
galaxy), plus the chat and the keyboard: a tap elsewhere closes the open chat, and after the keyboard
(the window short, then tall again, the HUD played stuck at the short height) the HUD is as tall as the
window and the skills sit at the bottom again:

- **No two parts overlap.** Parts are rounded boxes: a disc is round all the
  way, so a disc may sit by a corner of the frame but not on it.
  Your name lies inside the frame's foot (not a part of its own; the page checks a 16 letter
  name stays inside, on two lines at most). The allowed overlaps: a tester's badge
  ([testers.md](testers.md)) sits on the frame's top left corner, your ship's level
  ([inside.md](inside.md)) on its top right one. The open chat, your own window, the card of a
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
type under it). Every icon disc of the HUD has one short word under it: what you do, the places, Menu and ⛶,
All, Home and Speed, your own discs under the frame, and the galaxy map's skills. The words are in `HUD_WORDS` in `ui.js`
(the galaxy's beside its discs, `GK`), put there by `discLabel(button, word)` in `hud.js`; the look is
`.lms-lbl` in `hud.css` (Fredoka 10 px, `--ink`, a dark edge so it reads over the map). The word belongs to its
disc: it dims and hides with it, and a tap on it is a tap on the disc.

- **Choices** made while building, for Phex to confirm: the words themselves; the 🌌 disc says where it goes
  ("Galaxy", "System" on the galaxy map, whose fifth skill, Grid, says what is drawn: "Grid", "Sectors", "Stars"); the discs stand a little wider apart to make room.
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
must sit above it with the whole chat in the strip, and after the keyboard the panel must be whole again
with nothing overlapping.

## Pictures

`PW_MODULES=<folder>/node_modules node tests/hud-shots.mjs <out folder>`
writes one picture per state and size (88; `STATE=battle,rift` keeps just those states) outside the repo and says what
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
- The ⚡ pills on flying fleets step aside while the Overview, your own window, a fleet ring, the move ring, the build ring, the open chat or your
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
