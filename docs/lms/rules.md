# Last Man Standing: rules

Phex's side project: a multiplayer fleet game in Pointella style, bots
first. Code: `games/lms.html` and `games/lms/` (`rules.js` and `bots.js`
have no DOM, so the server can run them; `view.js`, `ui.js`, `looks.js`,
`icons.js`, `guide.js` draw). Numbers below come from `RULES` in
`rules.js`; the code wins if they differ.

Each rule is marked **Phex** (given by Phex) or **choice** (filled in
while building, open to change; Phex has not confirmed these).

## The map

- **Phex**: a huge circle map. Four teams. Players per team chosen in
  setup from 2 to 100, the map grows to match. Default now 25 a team.
- **choice**: radius 4,800 at 4 a team, growing with the square root of the
  team size (the same room for every mothership); bonuses, rocks and orbs
  grow with the area. The clock runs 15 min at 4 a team and grows a little
  with size (up to about 34 min at 100 a team).
- **Phex**: bonus items in **no-teleport rings**, a few obstacles round
  them. The middle five are **team bonuses**: the effect for every standing
  teammate.
- **Phex**: motherships spawn at random spots, never inside a no-teleport
  ring.

## Mothership and fleets

- **Phex**: one mothership and **5 fleets**, sent by hand. A sidebar
  controls many fleets. Start with ships to fill the fleets twice; more
  arrive every few minutes.
- **Fleets by size** (rules 38, `RULES.size`): **40 Darts, 20 Lances or 10 Wards**. **Phex**, 2026-12-27: "some ratio between [Wards],
  lances, and darts would make sense? Meaning one [Ward] is way larger, so you got technically less, basically setting the numbers of the
  darts higher and reducing the hit points based on it"; 2026-12-29: "fleet changes and math should go live next release". A Dart has half the hit points and
  attack of its place, a Ward twice, so a full fleet of any type is worth what it was: it hits monsters and pirates as hard, carries as much, brings
  as many points. In code `g.worth(f)`, its ships counted in Lances: whatever compares or adds up fleets goes by that, not by ships.
- **choice**: 100 places in reserve, +40 every 2 min. A Lance takes one place, two Darts share one, a Ward takes two. Darts changed to
  Wards at home stay worth the same; what does not make a whole ship goes to the reserve.
- **Drawn** (choice): a Ward 1.5 times as long, a Dart two thirds, on the map as in the 3D fight; 40 Darts stand closer, so a fleet is as wide as before.
- **Phex**: the mothership **teleports once at the start**, then recharges.
  **choice**: 90 s recharge; no teleport while under attack.
- **Phex**: fleets can attack motherships. A **defeated fleet loses 50%**
  and can be sent again. The first builds read that as: beaten at half its ships,
  home with the rest. **Phex**, 2026-12-27: "the home at half is anyway a
  misunderstanding from early days. dont remove it but deactivate it (set to 0)".
  So a fleet **fights to its last ship** (`RULES.defeatAt` 0, was 0.5; rules 35),
  is back at its mothership empty and fills up from the reserve there. To save
  ships, retreat. A monster's fight goes by the same number; its lost ships
  still come back whole when the fleet is home, after the way back.
- **Phex**: a **retreat** button per fleet: teleport home, −10%, takes
  a few seconds (**choice**: 3 s).
- **Phex**: a fleet **speed-up** with a cooldown, easy to reach (⚡ All,
  double tap, a ⚡ pill on the track after picking a target, with arrival
  times). **choice**: ×1.8 for 5 s, 20 s cooldown.
- **Phex**: return-to-base buttons (⌂, and ⌂ All).

## Ship types and flagships

- **Phex**: 3 ship types in constellations with animated effects, each
  strong and weak against another.
- **Who is shot at** (rules 38): all enemy fleets in the battle, split by the **hit points they have left**. **Phex**, 2026-12-28: "each one targets
  related to hitpoints left split among all types", "if there are 4k hitpoints [Darts], 4k hitpoints lances and 2k hitpoints wards they get hit
  40% 40% 20%". Before, a type shot at the biggest fleet of the type it beats, so in big battles the Darts were gone early. What beats what is
  as before; a mothership's guns split their fire the same way, and a mothership is hit only when no enemy fleet is left before it.
- **Whose ship it was** (choice): everybody hits everybody, so each ship lost counts for the fleet that has done the most damage to its
  type and not been given a ship for it yet. Over a battle everybody gets the share they did. A monster still goes for the biggest fleet, by worth.
- **choice**, the counter triangle: **Darts beat Lances, Lances beat
  Wards, Wards beat Darts** (×1.5 against, ×0.67 when beaten).

| Type | Speed | Effect (loops in battle) |
| --- | --- | --- |
| Darts | fast | Swarm: every 4 s they dodge half the hits |
| Lances | middle | Charge: a volley that hits 2.4× |
| Wards | slow, tough | Pulse: the shield ring takes 60% less |

Attack and hit points of a Lance's place (two Darts, one Lance, half a Ward): Darts 1.2 and 4, Lances 1.6 and 4, Wards 0.7 and 8. Darts had 1 and 3
until rules 39. Then **Phex** (2026-12-29, on Darts alone losing clearest to a mix): "look into the darts", and picked 1.2 and 4
([pooled-battles.md](pooled-battles.md), "Stronger Darts").

- **Phex**: every fleet flies under a **flagship** = its weapon modifier,
  picked in a setup phase; more modifiers can be picked up on the map.
- **Where it flies**: in the middle of its ships. **Phex**, 2026-12-30, on Darts and Lances, whose flagship flew behind them: "the flagship in
  the center like with the wards". Looks only. Choices: Darts stay an arrowhead (triangles round each other) and Lances a block four wide, both
  open in the middle; ships are lost from the outside in, so a fleet stays closed round its flagship; the same on the map, in the 3D fight, the
  simulator, the setup and the guide (`formation` in `games/lms/looks.js`).
- **choice**, what each flagship does:

| Flagship | Does |
| --- | --- |
| ⇄ Shifter | While its effect is on, it beats the type that beats it |
| ➹ Piercer | No weak side: full damage even against its counter |
| ⬣ Bulwark | Takes 25% less damage, flies 15% slower |
| ≋ Jammer | The fleet it aims at (the biggest of the type it beats) loses its effect for a moment |
| ✺ Burster | Against two or more fleets part of its damage splashes on: so much more in all |

- In Chill each has levels, ranks and one of two ways of its own: [crew-gear.md](crew-gear.md), "Flagships".
- **choice**: lilac modifier orbs give a second flagship modifier for 90 s.

## Skills

- **Phex**: one-use skills: fleet defence boost (**fortify**) and **2×
  points**; collectible on the map. **choice**: one charge of each at the
  start, more from the map, at most 3.
- **Phex**: recharging skills: **shield** (ends when you attack; you can
  still defend and join) and **shieldbreaker**. **choice**: shield 45 s,
  60 s recharge; breaker 75 s; no shield while under attack.

## Points and the end

- **Phex**: points per ship killed. **choice**: Darts 1, Lances 2, Wards 3;
  a mothership kill +25.
- **Phex**: a **defeated mothership fights on**; only its first kill scores
  (×2), then it **burns visibly** (the Ember look, a lava frame round your
  screen). **choice**: its "first kill" = its first whole fight.
- The last team standing, or the best score when the clock ends, wins.

## Teams and help

- **Phex**: teams; **help requests** (defence or attack) as a small icon of
  the mothership that asks, plus 🎯 that snaps the view there, marks it and
  shows the distance. A red flashing border while your own mothership is
  attacked.
- **choice**: a marked ask lasts 45 s; bots ask at most once a minute; the
  🎯 camera steps through the last minute's asks, one per mothership.

## Chill mode

- **Phex**: "lets add a chill mode. just join and be there. no points. just
  people and (really hard) monsters and treasures".
- **choice** (my reading, told to Phex):
  - One open world with no clock that never ends. It is the start screen's first tab
    ([start-screen.md](start-screen.md)).
  - No bots: a seat nobody holds is empty (`away`). `g.seat` and `g.unseat`
    let people come and go any time; leaving sends your fleets home whole.
  - No points, and nobody fights people: `hostile` is always false. Shield,
    shieldbreaker, ×2 and help asks are refused and hidden, and no ×2 items
    lie around.
  - Monsters: 4x the health (`chillHp`), 2.5x the damage (`chillDps`), and
    twice as many (`chillMonsters`). A beaten monster's treasure goes into the
    collection of everyone who fought it (`treasures`, `found` by kind),
    shown as ✦ at the top.
  - Offline you are alone in the world; online it is the galaxy with everyone
    ([galaxy.md](galaxy.md)).
- **Phex**: the chill world's map is a star system (sun, planets, a comet, a
  turning belt): [star-system.md](star-system.md).
- **Phex**: in chill, resources to gather, a bank of your own and a shared one a team (10% of what you earn), structures to build, and
  "teleportation shouldnt be on a timer but needs energy":
  [economy.md](economy.md). Battle mode keeps the recharge.
- **Phex**: "a direct entry to the chill mode which can be shared would be
  nice. maybe setting the name after game start in a profile icon?". The
  link is the game page with `?chill`
  (`https://phexdsa-ui.github.io/pointella/lms/?chill` for players): online
  it joins the chill world as soon as the server answers, with no menu and
  the name you used last (or Player); with no server it starts a chill world
  of your own. 👤 (top of the left buttons) opened a card (now the avatar's fan, below) with your name
  (cleaned like the server does, 2 to 16 letters, kept for next time;
  online the new `name` message tells everyone, `VERSION` 9.9) and the link,
  with Share (the phone's share sheet, or it copies). In the app the card
  shows the released page's link, since its own page is a local copy
  (**choice**). [Mock-up of the card](../mocks/lms/profile.jpg).
- **Phex**: "is there a direct entry to 25 player matches?" The link is the
  game page with `?match=25` (or 4, 10, 50: the online sizes; a bare or
  other `?match` is 25, **choice**), for players
  `https://phexdsa-ui.github.io/pointella/lms/?match=25`. Online it takes a
  quick match of that size as soon as the server answers, with your last name,
  so friends with the same link land in the same match while it waits to
  start; with no server it opens Battle's tab at that size. In a battle 👤's link
  is `?match=<your size>` (in chill, `?chill`). No rules change.
- **Phex**: "chill mode has no player limit. one mode for all". Chill has no
  size to pick (its tab has none; Battle keeps its own
  pick). The world starts at `chillTeam` (10) a team; online, when every seat
  is held, `g.addSeat()` (server-only command, like `seat`) adds a player on
  the team with the fewest, at a free spot away from everyone, with full
  reserve. Grown worlds save and load whole. Only the server's overall
  `MAX_SEATS` caps it (**choice**). `RULES_VERSION` 10, `VERSION` 10.10.

### Boss fights (chill)

- **Phex**: "in chill mode the monsters also need aid from "family". classic
  boss fights", then "fine do it" on the mock
  ([../mocks/lms/battles.jpg](../mocks/lms/battles.jpg)).
- **choice** (my numbers, open to change), in the rules tick, `g.rand` only,
  in `g.save` / `g.load`, RULES_VERSION 5:
  - At 2/3 and 1/3 of its health a monster calls `kinN` (3) of its family
    (`m.kin`, `m.phase`): krakenlings, little maws, wyrmlings, guards,
    spiderlings, floating eyes. Each has `kinHp` (8%) of the boss's health.
  - While any of them stands, `kinShare` (70%) of the fleets' damage hits them
    first, and each one adds `kinDps` (25%) to the boss's damage.
  - Below `rageAt` (20%) it rages (`m.rage`): `rage` (1.5x) damage, a red glow,
    its name shows "· RAGE".
  - Beaten, or healed whole when left alone, its family goes home and it
    calms down (`familyGone`). Battle games have no family and no rage.
  - On the map: the family circles the boss at `kinR` and shoots at the fleets;
    the health ring marks 1/3 and 2/3; the boss's name shows once it is hurt
    (THE ELDER KRAKEN, THE HIVE MOTHER, ...); a call is a ring of dots and a
    shout ("KRAKENLINGS!").

## Rift Breach

- **Phex**: a third mode, "left vs right linear battles", the goal the other
  team's HQ, rift anchors taken by fleets, motherships teleport to them.
  Its rules are built (`games/lms/rift.js`, `mode: 'rift'`, RULES_VERSION 22);
  its view (`rift-view.js`), bots and its tab on the start screen: [rift-breach.md](rift-breach.md).

## Controls and screens

- **HUD**: every side has its job, with the places, Galaxy and Station at the bottom right, what you do at the lower left and
  the fleets down the right edge ([hud.md](hud.md#every-side-has-its-job)). From Phex's first sketch stay the minimap in the **top right
  corner**, the fleets on the **right edge** under it and the chat line at the bottom left, **2/5** of the width on its side at most.
- On an upright phone what you do stays in **one column** (Phex: "any reason why the buttons are in 2 columns in portrait?").
- 👤 is now an **avatar frame** in the top left corner (Phex: "the profile
  button becomes an avatar frame. picture to upload. name be shown ...
  rounded a bit so the full screen button and the help button can be
  attached like on the other side at the minimap"; Phex picked A, the
  rounded tile, from [the mock](https://claude.ai/artifact/8aooSzELL93eVGjxgngpKC)).
  A rounded tile the minimap's size, level with it, your name on a pill
  across its foot, Menu and ⛶ right beside it. Tap it for your
  card: 📷 Take a photo, 🖼 From the phone, No picture. Without a picture it
  shows a dotted outline. A long name is cut short with … so it stays clear of ?.
  **No card since** (Phex sent the old card's screenshot; "no big card panels over a scene"): a tap on
  the frame fans dot-icon discs on an arc under it (take a photo, a picture from the phone, no
  picture once you have one, share the link) and the name pill turns into a field. Enter or a touch
  anywhere else keeps the name; a tap on the frame folds it. While it is open ⛶, ? and the camera discs
  under the frame step aside (**choice**).
  **Redesigned** (Phex: "the name bar looks dumb and by pressing it the other 2 disappear - like the menu
  where you can quit. needs a redesign"): your name now lies inside the frame's foot on a dark fade, in the
  middle, smaller for a long one and then on two lines (no … for any name the game keeps, 16 letters).
  **Since 2026-12-29** a tap on the frame opens one window for all about you, name, picture and the rest
  ([hud.md](hud.md#your-own-window)). Share uses the phone's share sheet, or copies the link (the
  link is no longer printed; if copying fails the hint shows it). ? is the menu and the help in one, with the
  game's dot help icon: ☰ went (Phex: "same goes for the help button with the three dashes ... meanwhile the ? is
  doing the job but aint looking pointella"). Offline it opens on the guide, online on who is in (**choice**). The picture is a
  192 px square kept on this phone only (**choice**). It can also be your commander, dressed in the Hangar:
  the shirt disc ([../gear.md](../gear.md)).
- The **chat** shut is a line at the bottom left that shows the last two lines (Phex: "maybe always show 2 lines in
  collapsed. either last 2 or 1 + actual typed"). **Since 2026-12-29** it opens as a panel from the left edge, with its
  channels down the side ([hud.md](hud.md#the-chat)); before that it grew up from the line's own place.
- A **touch anywhere else closes the open chat** (Phex: "in game text view should collapse as soon as one
  clicks / touches elsewhere"); the touch still does its own job there.
- **A text not sent yet** stays when the chat closes: the text field with Send and the newest chat line
  over it (Phex: "when i enter a text and decide to not send it yet, it shall be shown with the send button
  + 1 line of actual chat"). A tap on that line opens the whole chat; Send, or emptying the field, goes
  back to the one line bar.
- **Typing on its side**: the keyboard leaves a strip, and the whole chat fills it, over the rest of the HUD,
  its text field just above the keyboard (Phex: "the open chat window can overlay things and be larger").
- 🛰 flies the camera to your mothership with no "Your mothership" pop-up (Phex: "useless").
- Fleet discs (Phex, 2026-12-20): "default: all selected / single tap on fleet: select or unselect /
  double tap: select this fleet only / long tap: focus view on fleet. show menu / single or double tap
  while ring is open, close the ring and perform the action / long tap while ring is open sends the
  fleet home or retreats when in combat". A swipe along the discs still picks a group. **choice**: the
  long tap with a ring open acts on the disc pressed (not the ring's fleet); 550 ms is a long tap, 350 ms
  the double tap's window. A double tap on a fleet that is already selected selects all (Phex, 2026-12-22:
  "double tap on an already selected fleet (side bar) should toggle to select all"); with all selected it
  picks that fleet only, so double taps go back and forth. **choice**: in a part group (say 2 of 5) a double
  tap on one of its fleets selects all too. Your own mothership wins a tap over your own fleets.
- <a id="sending"></a>**Sending: tap, and a ring opens there** (Phex, 2026-12-29: "can we open a circle with teleport button (not executing but
  show the place in form of a transparent station and let the player adjust it and confirm) and a move button (default action at
  top). 2nd tap on the blue circle triggers the default"; [mock-up](../mocks/lms/move-ring.jpg)). With fleets picked, the first
  tap on the map aims: a ring of dots closes in on the spot and stays (coral on an enemy, a monster or a pirate, amber on a deposit,
  mint on your mothership, blue elsewhere), dots run to it from each picked fleet, and three discs stand round it
  (`games/lms/aim-ring.js`):
  - **On top, lit, what the fleets do there**: Move, or Attack, Join (a fight), Mine, Home, Fetch, Go through (a portal), Fly there (a teammate) (**choice**).
    A second tap on the circle or on the same target does it, soon or late, so a quick double tap still sends (Phex, before: "sending
    fleets needs to become a quick double tap with visual pointella style feedback after the first tap"). Its reach is 48 px (**choice**).
  - **Teleport**: puts the see-through station there (below).
  - **Close**. A tap elsewhere moves the aim; with no fleet picked any more, or the spot off the screen, the ring goes (**choice**).
  - In Rift Breach one tap still acts at once ([rift-breach.md](rift-breach.md)). The fleet ring's Send and the sidebar still send in one tap.
- **Teleport shows the place first.** From that ring, or from Teleport on the left (then it stands in the middle of what you see),
  a see-through station stands on the map with its cost. Drag it, or tap where it should go; a drag beside it moves the map.
  On rocks it slips to the nearest free spot. **Teleport** under it confirms, **Cancel** or a second tap on the Teleport button puts
  it away. Too little energy: the cost is crossed out and Teleport is off. Picked fleets come along. Rift Breach keeps its tap and hold.
- Tap a fleet: a Pointella ring (✓ group, 🎯 send, ⌂ home, ⤺ retreat,
  ⚡, type, ✕). The type disc shows the fleet's type, and a tap opens an
  outer ring with the three types.
- 🛰 centres on your own mothership. The minimap: tap or drag it to look
  there. It shows teammates as dots, enemy teams as solid shapes, your own
  fights, and monsters near you (Phex picked B). Full screen in the browser;
  Android bars hidden in the app.
- **Chat**, one line at the bottom left; open, a panel from the left edge. Phex:
  "event chat is meant to be match chat", "no events there. just human
  chat".
  - **Team**: your team's talk plus what happens to your team (Phex picked
    this on a card). Events between other teams are left out.
  - **Match**: only what the people in the match write. Online only.
  - The text line and Send show offline too.
  - A line that happens somewhere has a 🎯 that looks there (Phex: "icons for
    coordinates to click in each line").
- Start screen: a tab for each game, Chill first, with your faction, fleets and
  matches, then How to play of that game, its pages switching with the dot morph
  the animated dice use: [start-screen.md](start-screen.md).
  - The menu keeps its place (Phex: "the menu place stays consistant ... the
    jumping around when switching", "portait and landscape got to adjust",
    "can be technically full width"): the panel is the screen less an 8 px
    edge, the same on every tab, a longer tab scrolls inside it. Upright it is
    one column up to 600 px wide, on its side two columns up to 1100 px
    (the caps are a choice). The tab row keeps one width and the open tab one
    width (8em), so only which tab is open changes. `tests/test-lms-menu.html`.
- Buttons are drawn as dots, the "Constellation" look Phex picked.

![The start screen](../mocks/lms/start-screen.jpg)

Before 2026-12-23: [Setup](../mocks/lms/setup.jpg).

## Looks

### Battle animations

**Phex**: "i need some serious battle animations (missilies, energy bursts,
...). especially the monsters". Built from the mock
([../mocks/lms/battles.jpg](../mocks/lms/battles.jpg)) in
`games/lms/battle-fx.js`; no game state, all off the clock:

- Darts fire homing missiles with smoke trails, bursting where they land.
- Lances charge (dots drawn in) and then fire an energy burst: a wavy stream
  of dots that lands as a ring.
- Wards in their effect raise a hexagon shield of dots round the fleet.
- A besieged mothership fires amber tracers at the fleets round it.
- Each monster has its own attack on the fleet it goes for: the kraken's arm
  slam and shockwave, the maw's pull, the wyrm's fire cone, the hive's diving
  drones, the spider's web and venom, the watcher's charged sweeping beam.
  Since 2026-12-23 as real effects ([../beasts.md](../beasts.md), "Effects").
- Every fight has a centre you can tap: join it, or see it in 3D ([battles.md](battles.md)).
- Shots show from zoom 0.12 in; further out, battles stay plain dots.

Motherships from their 3D models, one faction a team ([model-ships.md](model-ships.md));
as before the models with `?ships=0`: lit dot spheres in the living dice looks
(Bloom, Clockwork, Poison, Mimic; Frost shield, Ember beaten). Then constellation fleets with lit
hulls, sand rocks, black hole bonuses. See
[../mocks/README.md](../mocks/README.md#last-man-standing).

## Your frame's discs in the app

Phex: "most buttons at the profile picture ring are wrong linked", in the app. In a browser every disc did
what it says; in the app the photo and picture discs did nothing and share only copied the link, because
the app's WebView had no file picker or share sheet. Now (`android/shell` `DiceActivity`): a file field
opens Android's picker (`onShowFileChooser`), the photo disc calls `Android.takePhoto()` (the camera app's
small picture comes back to `window.__lmsPhoto`), the share disc `Android.share(title, url)` (the share
sheet). Tested with a fake `window.Android` in `tests/test-lms-chill-link.html`; not tried on a phone.
