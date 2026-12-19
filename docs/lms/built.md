# Last Man Standing: built across the galaxy (draft)

**Status: a plan for Phex to check. Nothing here is built yet.** Every rule
below is a **choice** made while drafting unless it says **Phex**.

Mock: [Built across the galaxy](https://claude.ai/artifact/CYpT1i6tupE4ZR6qi83yRU)
(picture: [../mocks/lms/built-overview.jpg](../mocks/lms/built-overview.jpg)).

## What Phex asked for

- **Phex** (2026-12-19): "we need to plan an overview of built things in
  galaxy. plan a page. attributes, nice visuals of the structure. clear
  arrangement of systems, navigation quick links to view live".

## Where it opens

- A new **🏗 disc** beside 🌌 on the left (**choice**; or a tab on the galaxy
  map: open). Like the galaxy view it **takes the map's place under the
  HUD**: the top bar, minimap, chat and the left discs stay (Phex: "we want a
  consistant HUD just switch buttons"). 🏗 toggles; 🌌 or the minimap goes
  back. It is a page you read, so it is a panel, not a card over the scene
  ([ui-patterns.md](../ui-patterns.md#5-a-panel-night-glass---radius-lg-or-18-px)).
- Online in the galaxy only. Offline (a chill world of your own) it lists the
  one system you are in.

## The overview

- **Title line**: "Built · 30 structures in 7 systems · +12 ⚡/s while
  awake".
- **Counters that filter**: pills in a row that scrolls sideways: All,
  Under attack, Repairing, then one per kind (its dot icon and a count). A
  tap filters the list; a second tap clears it.
- **Systems grouped by zone** (Rim, Outer, Inner, Core, each a Bungee tag with
  its zone's dot), and inside a zone by **lanes from you** (**choice**; open:
  or most built). The system you are in comes first, marked "You are here";
  your home has ⌂.
- **A system** is a row (night-800 panel, 18 px): the star as a lit dot in
  its kind's colour, the name, a line "Awake · 2 in it · 9 lanes" (mint dot)
  or "Asleep · 2 lanes" (grey dot), and two discs: 👁 **Watch** and 🌌 **on
  the galaxy map**. Under it, **tiles**: one per kind built there, a moving
  picture, the name, "×2" when there are more, and health as a row of dots
  (mint, amber when low, lilac while a ruin is being repaired). Past three
  tiles a "+7 more" tile opens the whole system.
- **Alerts**: a structure being hit shows a blinking rose dot on its tile and
  a line under the system, "Pirates at the drill · 2 raiders". A repair
  shows its time left and a bar of lilac dots.
- **On its side**: the galaxy, small, on the left; every system with
  something of yours wears a ring of your team's dots (bigger with more
  built), red glow when under attack. A tap scrolls the list there.

## A structure's page

A tap on a tile opens it in the same place (‹ goes back):

- **The big picture** (a third of the screen), moving.
- **Name and where**: "Turret · Naxsha ⌂ · Rim · near Big Peri's moon · 1 of 2".
- **Its numbers**, as tiles: health (number and dots), then what the kind
  does, from `STRUCT` in `build.js`: fire range and damage (turret,
  bastion), energy (solar, reactor, and the gas it burns), reach, rate and
  store (drill), jump cost (portal), command and logistics (station,
  shipyard), what it opens (veil anchor, ancient gate), what it makes
  (forge); built by (a name in your team, or "you") and how long ago on that
  system's clock. Counts such as shots or kills need new bookkeeping in the
  rules (**open**: worth it?).
- **Quick links**: 👁 **Watch live**, 🚀 **Jump** (moves you and your
  fleets, free while the galaxy is exploring), 🌌 **Map**.
- A row of round icons steps through the others in that system.
- Nothing to do to the structure from here at first (**choice**; open:
  repair, take down, send fleets to defend).

## Watch live

The quick link Phex asked for. Two ways, both in the draft (**open**):

- **Watch** (👁): look into another system **without moving** your
  mothership. The server gives you a watch-only seat in that system's match
  (no commands, does not wake it for long; a sleeping system wakes while
  watched, counting toward the 24 awake). The map shows it with a "Watching
  Orisha · ✕" pill and the camera on the structure; ✕ or 🏗 takes you back
  to your own system, which went on meanwhile.
- **Jump** (🚀): the jump that exists (`g.jump`), then the camera on the
  structure. Free while exploring; with `EXPLORE=0` it costs energy and goes
  one lane at a time, which is where Watch matters.

## What each structure looks like

Dot machinery in the style of the planet mock ([planets.md](planets.md#how-the-structures-look-draft)),
each in its kind's colour (`KIND_COLOUR`), your team's colour for its
lights (all **choices**):

| Kind | Picture |
| --- | --- |
| Station | a lit hull in a turning ring with spokes, running lights, a mast with your team's light |
| Solar array | two wings of panel dots, a glint sweeping over them |
| Gas reactor | a stack with a coral core pulsing, gas spiralling in |
| Turret | a hex foot, twin barrels tracking a raider and firing |
| Drill | a lattice derrick on a rock with ore, a turning bit, its drone flying out and back |
| Warp portal | a lilac ring with dots swirling into it |
| Shipyard | a gantry, a crane, a ship being drawn in dot by dot, welding sparks |
| Veil anchor | a spire with a rippling veil of dots behind it |
| Ancient gate | a big ring of blocks, a rift swirling inside; while repairing the blocks fill in |
| Ancient forge | a stepped block with a rose antimatter flame |
| Ancient beacon | a tower sweeping an amber beam |
| Ancient bastion | a dome of dots with two big guns |

The drawings go in one module, `games/lms/struct-art.js`
(`drawStruct(g, kind, x, y, size, t, opts)`), used by this page and, later,
by the build ring's picks and the map when zoomed in (**open**). Small tiles
draw a still frame unless they are on screen, so a long list stays cheap.

## Where the data comes from

- The awake systems hold their structures in their match (`g.structs`); a
  sleeping system's **record** holds them too (`systemRecord` in
  `travel.js`). The server (`server/lms/galaxy.js`) gathers a team's list
  from both: a new message `built` `{ sys: [{ id, name, zone, awake, people,
  structs: [{ id, kind, hp, built, fixAt, x, y, owner, near }] }] }`, sent
  when 🏗 opens and again every 5 s while it is open (**choice**), plus an
  `attacked` note when a structure of yours loses health in any system.
- Only **your team's** structures (**choice**; open: also other teams' you
  have seen).
- The phone copies stay sealed; the page reads only the message.

## Tests (when it is built)

- `tests/test-lms-built.html`: a fake galaxy with structures in awake and
  sleeping systems; 🏗 opens and closes it, grouping by zone and lanes, the
  counters filter, a tile opens its page with the right numbers per kind,
  Watch sends the watch message and puts the camera on it, Jump sends the
  jump, an attack shows its dot and line.
- `server/test/galaxy.test.js`: the `built` list from records and awake
  matches, only your team's, watch-only seats refuse commands.
- 🏗 is a HUD part: a line in `HUD_PARTS` and `tests/test-lms-hud.html`.

## Open questions for Phex

1. Only your team's structures, or also other teams' you have seen?
2. Watch without going there (a watch-only seat), or is Jump enough while
   the galaxy is exploring?
3. Its own 🏗 disc beside 🌌, or a tab on the galaxy map?
4. Sort by zone then lanes from you, by lanes only, or by most built?
5. Should a structure's page let you act (repair, take down, send fleets),
   or only show and link?
6. Keep counts such as shots and kills per structure (needs rules
   bookkeeping), or only what `STRUCT` already says?

## Building it (when Phex says go)

1. `struct-art.js` and the page (`games/lms/built-view.js`, hooks in `ui.js`,
   🏗 in `icons.js`), offline first with the system you are in.
2. Online: `built` and `attacked` from the server, the list over the galaxy.
3. Watch: the watch-only seat (server and `net.js`), the camera on a
   structure, the Watching pill.
