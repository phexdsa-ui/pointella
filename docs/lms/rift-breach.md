# Last Man Standing: Rift Breach

**Status: playable offline and online (Phex: "proceed", 2026-12-20; online: "yes").** The rules
(`games/lms/rift.js`), the view (`rift-view.js`, `rift-art.js`), the bots and
the Setup's **Breach** chip, the ownership colours, the front strip and
online matches are in (below, "How it is built"). Links: `games/lms.html?mode=rift`
(offline), `games/lms.html?rift=10` (an online quick match of 10 a team). A third mode
beside Battle and Chill. Rules are marked **Phex** (Phex's words) or
**choice** (made while planning, open: Phex has not confirmed them).

Mock: [../mocks/lms/rift-breach.jpg](../mocks/lms/rift-breach.jpg) (the whole
map (one draw: every match draws a new one, below), a landscape phone in play beside the rift, anchor and HQ states, the
builds, the Setup tab). The mock still shows the energy and builds that
Phex turned down (below); it gets redrawn once the open points are answered.

![Rift Breach mock](../mocks/lms/rift-breach.jpg)

Second mock (**Phex**: "gimme some mocks of maps, sections and battles"),
redrawn with the shared-anchor forks:
[../mocks/lms/rift-breach-maps.jpg](../mocks/lms/rift-breach-maps.jpg): four
drawn maps (3 lanes sand, 3 lanes ice, 3 lanes ember with a lane without a
bridge and a rock island, 4 lanes crystal) with closed ridges, forks and
anchor levels; close-ups of the HQ section, a fork and the rift; three
battles (a bridge storm against a level 2 turret, a teleport with its two
wormholes and counters, an HQ breach).

![Rift Breach maps, sections, battles](../mocks/lms/rift-breach-maps.jpg)

### How the map's objects look

- **Phex**: "i assume the maps object quality is on latest level (like
  structures)". So the anchors, the HQs, the bridges and the wormholes are
  **3D dot models** at the level of the structures on the 🏗 page (lit dot
  points, parts that turn, blinking and pulsing lights, the team's colour),
  not the flat sketches of the maps mock. Third mock:
  [../mocks/lms/rift-breach-models.jpg](../mocks/lms/rift-breach-models.jpg)
  (models in the project files, `lms/rift-breach/models.html`, built on the
  🏗 mock's `models.js`).
- **choice**, what each looks like: the **rift anchor** is a turning lilac
  crystal with a rose heart held by three claws over an octagon plate, its
  ring of team dots on the ground and level pips on the plate; level 1 adds
  a sky dome of dots, level 2 an amber turret, level 3 a mint mending ring
  and a small yard. The **HQ** is a stepped hexagon fortress with an amber
  core, a spire with the team's light, six pylons and two turrets under a
  sky dome; breached, the dome hangs in pieces with rose cracks and the
  capture ring fills. A **bridge** is a deck on four lit pylons over the
  falling lilac and rose dots of the rift, its anchor in the middle. A
  **teleport** is a turning wormhole of sky and lilac rings with the
  mothership streaming into it, the counter ring over it.

![Rift Breach models](../mocks/lms/rift-breach-models.jpg)

**To watch**: the Stadium in Chill shows running matches, 30 seconds late ([fairs.md](fairs.md#rift-breach-to-watch)).

## What Phex asked for

- **Phex** (2026-12-19): "i want another mode planned named "rift breach".
  its left vs right linear battles. two teams trying to cross the rift. a
  symetric linear map from start of one team to the other. goal is to
  capture the others teams HQ. section inbetween have rift ankers to capture
  (simply get there with fleets) and motherships can teleport at those in
  anker places than. rest to plan".

So, from Phex: two teams, left against right; one long map, the same from
both ends; a rift to cross; the goal is the other team's HQ; the sections in
between hold **rift anchors**; fleets take an anchor by being there; a
mothership can teleport to an anchor its team holds. Everything below that
is not quoted is a **choice**.

## The map

- **choice**: a long band, four times as long as it is high, mirrored round
  its middle. Your team always sees itself on the **left** (the view flips
  for the right team), so "forward" is always to the right. Upright the view
  does not turn: you see all the lanes and less of the length.
- **choice**: seven sections, left to right:

| Section | Holds |
| --- | --- |
| HQ | your HQ and where your motherships start; your own teleport ground |
| Outer | anchor column 1, a bonus pocket |
| Mid | anchor column 2, a bonus pocket |
| Rift | the rift down the middle, one bridge a lane, an anchor on every bridge (column 3) |
| Mid, Outer, HQ | the same, mirrored, for the other team (columns 4 and 5) |

- **Phex** (on the plan): "map size looks fine but it needs variety. 2-4
  width. also not each time the same map", then "i would say 2 lanes is too
  few, it just can be due to a fork only 2 on a column". So the band is **3
  or 4 lanes wide**, a column has 2 anchors only where a fork takes one away,
  and every match draws a new map.
- **choice**, lanes: the band is split into **lanes** by ridges of rocks
  (the sand rocks of Battle). Each match draws 3 or 4 lanes (any team size);
  the band's height follows the lane count, its length the team size.
  Anchors: one a lane in each column, less one for each fork (below): about
  12 to 19.
- **Phex**: "guess crossing lanes counts as full length back to the last
  crossing and forth. we may need some forks though. not many and just 2
  way". So the ridges are **closed**: a lane is its own way, and to change
  lanes you go back to the last crossing and forward again in the other lane.
- **Phex** on the first fork drawings (a gap in a ridge): "dont like those
  kind of forks. its more like the section moves inbetween two lanes". So a
  **fork** is an anchor column where two neighbouring lanes **share one
  anchor**: the ridge between them opens round it and the anchor sits in the
  middle, between the two lanes, reached from both (my reading). That column
  has one anchor fewer; a 3 lane column with a fork has 2.
- **choice**, forks: lanes meet only at the HQ section (every lane starts
  there) and at these shared anchors. A fork always joins **two** lanes,
  never three. Each half gets **1 or 2 forks** (drawn per match, mirrored),
  in the outer or mid column, never on the rift, never two in one column on
  a 3 lane map. Ships, bots, linking and teleport times all go by this way along
  the lanes, never through a ridge.
- **choice**, the rift: a tear of lilac and rose dots from top to bottom.
  It is a wall (fleets path round it like rocks) except at the **bridges**,
  one a lane, each with an anchor on it. Crossing the rift means going over
  a bridge: that is where the fights gather.
- **choice**, size: the band's length grows with the square root of the
  team size (the same room a mothership as Battle): about 19,000 long at 10 a
  team, about 1,580 high a lane. Bonus pockets (ships, repair, recharge,
  overcharge) in no-teleport rings; loose fortify and modifier orbs as in
  Battle. **No monsters** in the first version.

### A new map every match

- **choice**: the map is made from the match's seed (`g.rand`), so every
  match differs and the server and the phones still draw the same one. What
  is drawn, left half only, then mirrored left to right so both teams get
  the same:
  - the lane count (3 or 4) and how wide each lane is (a lane may be
    half as wide again as its neighbour);
  - the ridges: how they wind and how thick, where the forks are (above),
    and now and then a short third ridge that splits a lane round an island
    of rock (it joins again behind it, so it is no fork);
  - where each anchor sits in its column (shifted along the lane and up or
    down, never into a ridge), and the column spacing (sections 12% to 20%
    of the length);
  - the rift: its wiggle, how wide it is, where the bridges sit in their
    lanes, and sometimes a lane with **no bridge** (that lane's rift anchor
    moves to the nearest bridge, so there may be one rift anchor fewer);
  - the bonus pockets (where, which kind) and a few rock fields or dust
    clouds in the open that fleets go round;
  - one of a few **looks** for the ground (sand rocks, ice shards, ember
    rock, crystal), art only.
- **choice**: the fairness checks run on every drawn map, and it is drawn
  again if one fails: every anchor reachable, the paths from each HQ to the
  first bridge the same length, no anchor ring touching a ridge or the
  rift.
- **choice**: Setup shows the drawn map in the front strip before Start,
  with a ↻ key to draw another (offline; online the server draws it).

## Rift anchors

- **Phex**: taken "simply" by getting there with fleets.
- **choice**, taking one: an anchor has a ring (radius about 320). Fleets
  of one team inside and no enemy fleet inside: the ring fills.
  **12 s** with one fleet, each more fleet of the team +25%, up to twice as
  fast. An enemy's anchor first empties, then fills for you (so twice as
  long). Enemies in the ring: it stops (**contested**, ⚠ on it). Nobody in
  it: it slides back to its holder, 5% a second.
- **Phex** (2026-12-20): "it needs fleets to stay inside to be defended".
  Only fleets hold a ring: a mothership standing in it neither stops the
  enemy filling it nor fills it. (It was a choice before that a mothership
  held it; that let motherships parked on the front block the rift.)
  **choice**: the same for the HQ's ring once it is breached.
- **Phex** (on the plan): "any anchor counts. new anchors must connect to an
  anchor but later on that may not be HQ anymore. even cut ones can be used
  to connect new ones. but I would give some penalty so cutting is
  beneficial". So:
  - **Every anchor you hold counts**: teleport spot, levels, the end count.
  - **A new anchor must connect**: you can only start filling an anchor's
    ring if it is next to one you hold, along the lanes (the one before or
    after it in its lane, or a fork anchor shared with the next lane; never
    through a ridge), or next
    to your HQ section. The anchor it connects to may itself be cut off.
  - **Cut off** = no longer joined to your HQ through anchors you hold. It
    still counts and still connects new ones, with a **penalty**
    (**choice**, my reading): while cut off it does not grow, its level
    gives nothing (no slower take, no turret, no mending, no ships), and a
    teleport to it takes 50% longer. Joined up again, all comes back at the
    level it has. So cutting the enemy's line weakens everything behind
    the cut, without taking it away.
- An anchor shows: neutral (grey ring), filling (a ring of dots in the
  taker's colour with the seconds left), contested (⚠), yours (team
  colour, its level dots), yours and cut off (dim level dots, a dotted outer
  ring), and an anchor you can't start yet (not next to one of yours) has no
  glow for you.

## Motherships and teleport

- **Phex**: motherships teleport to anchors their team holds.
- **choice**: in Rift Breach a mothership may teleport only to **its HQ
  section** or into the ring of **any anchor its team holds**, nowhere
  else. **60 s** to recharge after it lands (Battle 90 s: here it is the
  only way forward). No teleport to a contested anchor.
- **Phex** (2026-12-20, on the live build): "selecting a teleport spot is
  impossible. (a) it claims all the time too close to rocks. (b) it needs a
  preview when hold. (c) it needs an autoarrange teleport when just pressing
  at the center or when clicking from zoomed out view". As built
  (`g.tpSpot` in `rules.js`, `teleportAt` in `aim.js`, `drawTpPreview` in
  `view.js`): a tap goes to the spot itself when it is free, else to the
  free spot **nearest to the tap in the same anchor ring** (or HQ section),
  so rocks, a bonus ring or a teammate there no longer refuse it; a tap on
  an anchor's middle is arranged beside whoever is there. Zoomed out, a tap
  within **40 px** of a held anchor's dot is a tap on that anchor (its middle,
  else the nearest free spot). A **hold** (0.28 s) shows the ghost
  mothership where it would land with the jump's seconds, or a coral cross
  and why not; a drag moves it, letting go jumps there. **choice**: 40 px,
  0.28 s, the search reaches 500 (HQ 800) round the tap. The rules' checks
  are the same (no `RULES_VERSION` change): only the page picks the spot.
- **Phex**: "teleportations must take time as of the rift disturbances.
  they are visualised with a wormhole with countets and the stations
  materialising (animated at start and origin at the same time)".
- **choice**, how long: **6 s, plus 1 s for every 1,000 of the way**, at
  most 20 s (about 8 s to the next column, 15 s from the HQ to the rift).
  **Phex**: the way is counted along the lanes, so a jump into another lane
  counts back to the last crossing (a fork anchor or the HQ) and forward again: a
  jump straight across a ridge can take longer than one far down your own
  lane (the 20 s cap still holds, **choice**).
  Through the rift's own section, +50% (the disturbance is strongest there).
- **choice**, what you see: at the start a wormhole opens under the
  mothership and a second one at the landing spot, **both at once**. The
  mothership comes apart into its dots at the start while the same dots
  gather at the landing (a mothership of dots, so it is drawn as dots
  streaming out and in); a ring of dots round each wormhole fills, and a
  **counter** (seconds left, Bungee, in the team's colour) stands over both.
  The landing wormhole and its counter show to **both teams**, so the
  enemy can see where you come and wait for you.
- **choice**, while it travels: the mothership is half at each end. It can
  be hit at **either end**, each hit counting half; fleets taken along come
  with it and arrive with it. It can still be stopped by a tap on either
  counter (it stays where it started, the recharge starts as half). If the
  anchor is lost or becomes contested before it lands, it **still lands**
  (the danger of a slow jump; **choice**).
- **choice**: the teleport key (in the skills, with its recharge) lights
  the anchors you can go to, on the map and in the front strip, each with its
  travel time; tap one.
- **choice**: an anchor lost while your mothership sits on it leaves it
  there, in the open: teleport out or fight for it.
- **choice**, a beaten mothership: after 20 s it comes back at its HQ with
  half its hull, teleport recharging; its fleets fly home. (Battle's "fights
  on, burns" is for the last-man-standing end; here the goal is the HQ.)

## The HQ

- **Phex**: the goal is to capture the other team's HQ.
- **choice**: the HQ sits in the middle of its HQ section, a big hexagon
  with a sky shield of dots. It is **shielded** while its team holds all of
  its own outer column (column 1 for the left team). Once the enemy holds
  one of those anchors, the shield breaks:
  **breached** (rose, broken dots).
- **choice**, taking it: like an anchor but slow: **60 s** of fleets in its
  ring with nobody of its team there (each more fleet +25%, up to twice as
  fast). Two turrets on it shoot fleets in the ring. Retaking your outer
  column shields it again and empties its ring.
- **choice**: the HQ taken ends the match: that team wins.

## Match length and the end

- **choice**: **20 min** at 10 a team (15 min at 5, 25 min at 25).
- **choice**, when the clock ends: the team holding more anchors wins (a
  cut off one counts too); equal, then **2 min of overtime** with anchors taking half
  the time; still equal, the team that held more anchor-seconds over the
  match wins.
- **choice**: ship kills still score points, shown at the end, but don't
  decide the winner. ×2 points is left out.

## Teams

- **Phex**: two teams, left against right.
- **choice**: Mint on the left, Rose on the right (`TEAMS` 0 and 1). Team
  size in Setup **5, 10 or 25** (keys), 10 by default; online the same three
  sizes as quick matches. Bots fill free seats, as in Battle.
- Help asks, the Team and Match chats, the 🎯 lines: as in Battle.

## Fleets, flagships, skills

- **choice**: as in Battle: 5 fleets, the counter triangle, flagships picked
  in Setup, speed-up, retreat, ⌂. Skills: shield, shieldbreaker and fortify
  stay; ×2 points goes (no points race).
- **choice**: ships: Battle's reserve (100) and +40 every 2 min, and +10 a
  minute to the team for each anchor of level 3 (below).

## No resources: anchors grow by themselves

- **Phex** (on the plan): "resources we got to talk. i think players should
  concentrate on fighting. taken anchors shall upgrade themself slowely so
  fast retakes are advantageous". So: **no resources, no bank, nothing to
  build.** An anchor gets stronger the longer one team holds it, and a team
  that takes back a lost anchor quickly faces a weak one.
- **choice**, the levels (held and not cut off, counted from the take):

| Level | After | What it gives its holder |
| --- | --- | --- |
| 0 | just taken | a teleport spot, nothing more |
| 1 | 90 s | taking it lasts 1.5 times as long |
| 2 | 3 min | a turret on it shoots enemy fleets in its ring |
| 3 | 5 min | your fleets in its ring mend 1 ship every 5 s; +10 ships a minute to your team's reserve |

- **choice**: a taken anchor starts again at **level 0** for its new holder,
  so its old levels are gone. A cut off anchor stops growing and its level
  does nothing until it is joined up again (above). A contested anchor keeps growing.
- **choice**, the fast retake: if the team that lost an anchor takes it back
  within **60 s**, it gets its old level back, less one. A quick answer to a
  raid is worth more than a slow one, and an anchor that has changed hands
  many times stays small.
- **choice**: the level shows as dots round the anchor's ring (one, two,
  three, in the holder's colour), and filling between levels as the next dot
  growing; in the front strip each anchor shows its level the same way. The
  draft pylon icon, the turret and shipyard keys and the energy gauge in the
  mock go.
- **choice**: the HQ has no levels: its two turrets are always there.

## How it fits with Battle and Chill

- **choice**: a third tab in Setup's mode row: Battle, Chill, **Breach**
  (rift icon), with the team size keys and a line of icons (lanes, anchors,
  minutes). Link: `?mode=rift` (offline) and `?rift=10` for a quick online
  match of that size, like `?match=25`.
- Battle (four teams, a round map, last one standing or points) and Chill
  (the open world) stay as they are. Rift Breach uses the same motherships,
  fleets, flagships, looks, chat, help asks and bots, on its own map with its
  own goal.
- **choice**, the HUD: the minimap becomes the **front strip**: the whole
  band in a wide rounded box at the top right (HQ, the anchor columns with
  their levels, the enemy HQ, your view's box), with Last ask beside it. Between the avatar and the strip, gauge rings for the clock,
  ships in reserve and anchors held. It gets
  a line in `HUD_PARTS` and goes through `tests/test-lms-hud.html`.
- **choice**, new icons for [../icons.md](../icons.md) (drafts in the mock):
  `rb-anchor` rift anchor (lilac ring, steel spike), `rb-hq` HQ (team hexagon,
  amber core), `rb-breach` breach (broken dome, rose crack). The mode tab uses `rift`.

## Quick action

- **Phex** (2026-12-20): "a quick action mode which is turned on in this
  match. so clicking somewhere results in immediate action". In Rift Breach
  one tap on the map sends the picked fleets (Battle and Chill keep the
  aim-then-send double tap), with a ring of dots in the target's colour where
  they go. **choice**: it is always on in Rift Breach, with no switch.

## Bots

- **choice**: every bot keeps to a lane (spread evenly over the lanes).
  It sends fleets to the nearest anchor in its lane it can connect to,
  goes for an anchor that cuts the enemy's line when one is close, keeps one
  fleet back when an anchor of its team behind it is being taken, teleports
  its mothership to the newest anchor in its lane when its recharge is
  up, goes back first for a lost anchor of a high level (the fast retake),
  and once the enemy HQ is breached sends everything there.
- **choice** (2026-12-20, the stall at the rift): a mothership in an
  anchor's ring stops it being taken, and bots jumped theirs onto the front
  anchors, two or three a ring, behind shields. Now a bot jumps to the most
  forward anchor of its lane whose neighbours are all its team's, one
  mothership a ring. And both teams holding in one ring never fought (the
  ring is wider than the distance at which fleets meet), so a bot's fleet in a
  contested ring now goes for the nearest enemy fleet in it. A team push
  (gather next to an anchor, then all in) was tried and made it worse.
  Phex then settled it: only fleets hold a ring (above). Keeping motherships
  one anchor back still takes more anchors (155 against 91 over 8 matches).

## Who owns what, at a glance

- **Phex** (on the first playable build): "it needs some serious coloring to
  show who owns it immediately".
- **Phex** (2026-12-20): "the coloring on the battlefield has to stay at the
  sides. its too much". As built (`rift-view.js` `drawTerritory`,
  `TERRITORY`): the colour is a strip along the band's top and bottom edges
  (about 420 in, at least 12 px on screen), fading in towards the field; the
  field itself keeps its own ground. Each HQ section's stretch of both edges
  and its back wall in its team's colour; each held anchor colours its
  column's stretch (0.42 of a column's gap either side) of the edge nearest
  its lane (a lane in the middle: both edges, half as strong), a little
  stronger each level, dimmer when cut off; an anchor being taken fills its
  stretch from the middle out in the taker's colour. A held anchor's ring is a double ring of
  bigger dots in its colour, and far out a solid disc of it. The front strip
  shows the same colours. **choice**: the strip's depth, stretch and strength.

## The front strip

- As built: in Rift Breach the minimap (`#minimap`, `hud.css`) becomes a
  wide rounded box, 2.3 times as wide as the minimap and 0.74 as tall (1.7 by
  0.56 upright): the whole band with the HQ sections and each held anchor's
  ground in their colours, anchors as dots by level, teammates, enemies as
  triangles, your fleets and the view's box; a tap or drag looks there.
  Last ask stands beside it, upright under its left end. **choice**:
  the sizes, the spot. `tests/test-lms-hud.html` sweeps it at all eleven sizes.

## How it is built

1. **Built** (step 1). Rules: `games/lms/rift.js` (no DOM): the band and its lanes, ridges and
   rift (walls in the path grid), anchors and their rings, connecting and cut off, the
   capture tick, the HQ and its shield, the end. Hooks in `rules.js`:
   `mode: 'rift'` in `newGame`, two teams, the teleport check, the beaten
   mothership coming back, the end of the match. Randomness only from
   `g.rand`; anchors, HQs and the bank in `g.save` / `g.load`;
   `RULES_VERSION` up.
   As built: `createGame({ mode: 'rift', teamSize, seed, rift: { lanes, noBridge, forks, look } })`
   (the `rift` options only for tests and a later Setup); `g.rift` holds the map
   (`g.rift.map`), the state (`g.rift.st`) and the checks (`canStart`, `cut`,
   `level`, `live`, `tpWhy`, `tpTime`). Events: `anchorTaken`, `riftShot`,
   `hqBreached`, `hqShielded`, `msBack`, `overtime`. **choice** while building:
   the anchors of one outer column are each other's neighbours (the lanes meet
   in the HQ section), so a lane without a bridge can still be taken from the
   enemy's side; the rift's section for the +50% is between the two mid
   columns, or any jump that crosses the rift; a teleport's way is the fleet's
   path round the rocks. Built later (2026-12-20): the mothership hit at both
   ends while it travels (it stays at its start until it lands; a fleet at the
   landing spot starts a fight there, `b.msEnd`, which becomes its own fight
   when it lands; every hit on it, and its guns, count half at either end; beaten
   on the way, the jump stops), and the half recharge (30 s) after a stopped
   jump. A tap on either end stops it (the landing's counter, or the
   mothership at its start).
2. **Built** (the view; the HUD's front strip comes with step 3). View:
   `games/lms/rift-view.js`: the rift, the bridges, anchor rings with
   their filling dots, the HQ and its shield, the view flipped for the right
   team. HUD: the front strip and the gauges (`hud.js`, `HUD_PARTS`).

   As built: `drawRift` (under the fleets: the band's edge in the look's
   colour, the HQ section lines, the rift as a tear of flickering dots open at
   the bridges, bridges as two rails of steel dots, anchors, HQs) and
   `drawWormholes` (over the motherships); the 3D dot models are in
   `games/lms/rift-art.js` (`riftModel`, drawn by `struct-art.js`'s
   `drawStruct`): an anchor's model once its ring is over about 34 px on
   screen, a lilac dot with its owner's colour in it further out. The view is
   mirrored for Rose (`view.flip`, `toWorld` / `toScreen` and the camera drag
   follow), so each team has its HQ on the left. **choice** while building: a
   cut off anchor is drawn half faded with a broken ring and grey pips; a
   contested one gets a pulsing amber ring; the HQ's shield is a sky ring that
   breaks into rose dots; the edge and tear colours a look:
   sand, ice, ember, crystal (`RIFT_LOOK`). Picture: the band for Mint and for
   Rose, a bridge fight, a jump: [../mocks/lms/rift-breach-view.jpg](../mocks/lms/rift-breach-view.jpg).
3. **Built.** Setup tab, links, bots (`bots.js`).

   As built: a **Breach** chip after Battle and Chill, with the `rift` dot icon
   (also on the Online tab's Breach), sizes 5, 10 and 25 a team (10 first), a line with the drawn
   map (motherships, lanes, anchors, length, minutes) and a **New map** key
   (a new seed, the same picks); `?mode=rift` opens it. In the game: no 2x key,
   the top's team chips show the anchors each team holds, the round minimap
   draws the band (mirrored for Rose) until the front strip comes, the
   teleport hint and recharge use the jump's own time, the end screen says
   how it was won (took the HQ, more anchors at the end, held anchors
   longer). Bots as planned (below "Bots"), and with all their fleets at an
   enemy's anchor. **choice**: the chip's word "Breach". Bot
   matches used to end on the clock with the front at the rift; fixed
   2026-12-20 (below "Bots"): over 8 matches of 10 a team, anchors taken from
   the enemy went from 39 to 144, and past the rift from 12 to 53. They still
   end on the clock, not at an HQ.
4. Online (as built): the server's matches take a mode (`server/lms/match.js`:
   `mode: 'rift'`, two teams, the seats it costs are size × 2), quick matches
   and rooms of 5, 10 or 25 a team; a quick match only meets others of its
   mode, "again" after the end is a Breach again, a takeover keeps the mode.
   Breach's tab on the start screen ([start-screen.md](start-screen.md)) has its sizes 5 10 25;
   its open list says "Breach · 10 a team". `?rift=10` (or 5, 25) joins a
   quick Breach as soon as the server answers, like `?match=25`; with no
   server it opens Breach's tab at that size. 👤's share link in a
   Breach is `?rift=<size>`. Messages: `quick` and `make` carry `mode: 'rift'`,
   the lobby's list `mode` (`sync.js` VERSION second number 17). **choice**: a
   size the server doesn't take is 10. Tests: `server/test/rift.test.js`,
   `tests/test-lms-rift-online.html`.

Tests (one page, `tests/test-lms-rift.html`): the map is mirrored; fleets in
a ring take an anchor in 12 s and faster with more; an enemy in the ring
stops it; an anchor not next to one of yours can't be started; a cut off
anchor still counts and connects, does not grow, its level does nothing and
a teleport to it takes 50% longer; levels come at
90 s, 3 min and 5 min and reset on a take; a retake within 60 s gives the
old level less one; teleport only to
your anchors and the HQ section, taking 6 s + 1 s a 1,000 (+50% through
the rift), hit at either end at half; the HQ shield breaks when the outer column
falls and comes back when it is retaken; taking the HQ ends the match; the
clock's end picks the team with more anchors; save and load keep it
all; taps on the front strip and on an anchor to teleport. Plus the HUD page
for the strip, and a long bot run on Phex's PC (bots finish a match).

## Open for Phex

- The penalty for a cut off anchor (no growth, level off, slower teleport).
- Anchor levels: when they come, what each gives, the 60 s fast retake.
- Map variety: what is drawn each match (above), mirrored left to right.
- Forks: 1 or 2 a half, a shared anchor between two lanes; lanes also meet at the HQ.
- Teleport: travel times, being hit at both ends, landing on a lost anchor.
- The numbers: 12 s an anchor, 60 s the HQ, 60 s teleport recharge, 20 min,
  team sizes 5 / 10 / 25 (or up to 100 like Battle).
- The HQ shield rule (shielded while you hold your whole outer column).
- No monsters in the first version.
