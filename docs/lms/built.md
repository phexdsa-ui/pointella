# Last Man Standing: the 🏗 page, what your team built

**Repair all, the time a structure has left and its wear: [own-things.md](own-things.md).**

**Status: a plan for Phex to check. Nothing here is built yet.** Rules are
marked **Phex** (Phex's words) or **choice** (made while drafting).

Mock (fifth version): [Built across the galaxy](https://claude.ai/artifact/CYpT1i6tupE4ZR6qi83yRU)
(picture: [../mocks/lms/built-overview.jpg](../mocks/lms/built-overview.jpg)).
The 3D dot models are in the mock's `models.js`.

## What Phex asked for

- **Phex** (2026-12-19): "we need to plan an overview of built things in
  galaxy. plan a page. attributes, nice visuals of the structure. clear
  arrangement of systems, navigation quick links to view live".
- On the first mock: "quality on level of the core bosses please";
  "switchable between own and team"; a list of every system with tiles "too
  hard to use for so many structures", instead "probably a single system
  focus (actual) and a way to check others".
- On the questions: "only own" (your team's, never other teams'), "watch
  shall work yes", "a disk", "action buttons too", "no need to count" (no
  shots or kills per structure).
- On the second mock: "looks good, as long as i get high quality buttons and
  no pills but serious tab design"; "all actions"; "repair and takedown are
  fine" (repair up to half the build cost, half back on take down); "opens
  on mine".
- On the third mock: "lesser texts. icons. numbers only. when someone
  watches the detailed structure you can show texts about it in a
  sideboard. also think on portrait mode"; "think upright the sideboard
  becomes bottom half?".

## Icons and numbers, words in the sideboard

**Phex**: the page shows **icons and numbers only**; words about a structure
live in its **sideboard**. So (the icons are **choices**):

- No labels anywhere on the page: the system bar (star, name, ⌂, people),
  the Mine / Team tabs (a person, a group, each with its count), the line
  under them (structures, energy a second), the rows (model, ×count, a dot
  icon and number for each stat, health dots, ›), the keys (icon and a
  number: ore to repair, fleets that go, next level, ore back).
- Icons are drawn as dots (`icon(name)` in the mock: health heart, range
  arcs, damage burst, energy bolt, command flag, logistics box, reach
  circle, pick, store, drop, clock, gate, eye, people, lanes, alert, info).
  Names of systems stay (they are what you pick by).
- **The sideboard** (ⓘ on a structure): its name, one short line on what it
  does, each stat with its word, and what each action costs or does.
- **Where it stands is a picture, not a sentence** (**Phex**: "keep the where
  we are info in a nice visual, dont add such bloated texts"): a small map of
  the system (its sun or suns, the orbits, the structure's orbit lit in
  blue, the planet and moon it sits by, the structure blinking in your
  team's ring, raiders as rose dots) and beside it icon lines: star and
  system name (⌂ for home), orbit number, who built it (you or a teammate)
  with how long ago, raiders on it.
- **Resources are coloured icons** (**Phex**: "iconize and colorize texts
  like ore. can be dual (icon + text) if its in a textual detail
  description"): ore an amber rock, energy a coral bolt, gas a lilac drop,
  antimatter a rose drop (the game's resource colours, `RES_COLOUR`). On keys
  and rows: the icon and the number in that colour. In the sideboard: icon,
  number and word, all in that colour ("24 ore"). **On its side** it stays open on the right, beside
  the model. **Upright it is the bottom half** (**Phex**): the model moves to
  the top half, the words fill the bottom, the keys stay at the foot; drag
  it down or tap ⓘ to shut it.

## Where it opens

- Its own **🏗 disc** beside 🌌 (**Phex**: "a disk"). It opens **full
  screen** over the HUD (**Phex**, on a phone on its side: "thats not
  fullscreen yet"; it first sat in the map's place, which left a strip), with
  its title (icon and "Buildings", **choice**) and a ✕, like the Wing page.
  On its side the title, the system bar and ✕ share one line, the tabs and
  the totals the next, and wide screens show the rows in columns (**choice**).

## One system at a time

- It opens on **the system you are in** (**Phex**). On top, a **system bar**
  (a panel with 14 px corners, not a pill): the star, the name (⌂ for home),
  "Rim · you are here · 3 in it", and a ▾ key that opens the others, with a
  rose dot when another system needs you (a structure being hit).
- Under it, **Mine / Team tabs** (**Phex**: switchable): your own structures,
  or everything your team built there, each with its count. It **opens on
  Mine** (**Phex**). Never other teams' structures (**Phex**: "only own").
- A line: "11 built here · 6 yours · +7.5 ⚡/s".
- **The small map**: the system from above (sun, orbits, planets), every
  structure a dot in its kind's colour in a ring of your team's dots (dimmer
  for a teammate's), a rose glow when hit, "You" at your mothership. A tap
  on a mark opens that structure.
- **The list**: one row per kind built here: a still picture of its model,
  name, "×3", what it does in numbers (range 900 · damage 8/s), a row of
  health dots for each one (mint, amber when low, rose when being hit, lilac
  while repairing), and a › key. A tap opens the first; ‹ › step through the
  rest.

## Checking other systems

- A tap on the pill opens a **sheet of your team's systems** (those with
  something built), the one needing you first, then by lanes from you
  (**choice**). Each: star, name, zone, lanes, state (asleep, awake · 2 in
  it, pirates at a drill, repairing the ancient gate), a dot per structure,
  the number built and how many are yours. A search field, Mine / Team
  tabs, and a row of small tabs to filter (All, Needs you, a zone each).
- A tap on one shows that system the same way, with **👁 Watch** and **🚀
  Jump** beside the pill, and an alert line with 🛡 Defend when something
  there is under attack.

## A structure's page

- **The model**, a third of the screen, turning slowly; drag to turn it.
- Name, and where: "Naxsha ⌂ · inner orbit, by Big Peri's moon · built by
  you, 2 h 14 m ago".
- **Its numbers** from `STRUCT` in `build.js`: health (number and dots), then
  what its kind does: range and damage (turret, bastion), energy (solar,
  reactor, the gas it burns), reach, rate and store (drill), jump cost
  (portal), command and logistics (station, shipyard), what it opens (veil
  anchor, ancient gate), what it makes (forge), repair time (ancient ones).
  No counts of shots or kills (**Phex**).
- **Action buttons**, all five (**Phex**: "action buttons too", "all
  actions"), as keys (below): 🎯 Show on map (camera on it, in the system you are in), 🔧
  Repair (cost by damage taken, up to half the build cost; **Phex**: fine), 🛡
  Defend (your idle fleets in that system fly to it), ⬆ Upgrade (only where
  a kind has levels, such as the planet upgrades of
  [planets.md](planets.md)), 🗑 Take down (half the cost back, **Phex**: fine; only your
  own, **choice**). In another system: 👁 Watch and 🚀 Jump instead of Show
  on map; Repair and Defend still work there (a convoy or your fleets in
  that system).

## Tabs and keys, not pills

**Phex**: "high quality buttons and no pills but serious tab design". So this
page uses no pills (all **choices** in the mock, for Phex to see):

- **Tabs** (Mine / Team, the filters, the structure picker): side by side
  over a rule of `--rim-strong`, corners cut at the top (9 px), Bungee
  labels, a count in a small box. The open tab is taller, lighter (night-600
  into night-700), and joins the panel under it; a row of glowing blue dots
  runs along its top edge.
- **Keys** (the actions, Watch, Jump, ›, ‹, ▾): 14 px corners (12 px for
  the 40 px square ones), a lit top edge and a darker bottom lip, a
  `--rim-strong` rim, an icon **drawn as dots** (a target, a wrench, a
  shield, chevrons, a bin, an eye, an arrow; no emoji), the word under it
  and a small line with what it costs or does ("24 ore", "3 fleets",
  "+40 ore"). The main action is filled in the face's blue and glows; Take
  down has a red rim. 62 px high in the action row, 42 px with the icon
  beside the word elsewhere.
- **Phex**: "and yes in brand". Tabs and keys are now brand-wide shapes:
  [brand.md](../brand.md) (principle 2, Components) and
  [ui-patterns.md](../ui-patterns.md) (shapes 6 and 7). Their icons come
  from the one list, [icons.md](../icons.md).

## Watch live

**Phex**: "watch shall work yes". 👁 looks into another system **without
moving** your mothership: the server gives you a watch-only seat in that
system's match (it takes no commands). A sleeping system wakes while
watched and counts toward the 24 awake (**choice**). The map shows it with a
"Watching Orisha · ✕" pill, the camera on the structure; ✕ or 🏗 takes you
back to your own system, which went on meanwhile. 🚀 Jump is the jump that
exists (`g.jump`), then the camera on the structure.

## The models

Phex wants them at the level of the core boss mock-ups
([galaxy-titans.jpg](../mocks/lms/galaxy-titans.jpg)): 3D models of dense
glowing dots (2,000 to 7,000 each), seen in perspective, nearer dots
brighter, parts that turn, lights that blink. In the mock (all **choices**):

| Kind | Model |
| --- | --- |
| Station | hex hull with a sky core, a turning habitat ring on six spokes with running lights, docking pods, a mast with your team's light |
| Solar array | lattice mast, two wings of panel cells, a glint sweeping over them |
| Gas reactor | a ring reactor wrapped in coils, coral plasma running round it, a column, four lilac gas tanks |
| Turret | hex foot, a turning head with twin long barrels that swing to aim, muzzle flashes, a radar ring |
| Drill | an asteroid with ore, a lattice derrick, a spiral bit turning into the rock, its drone circling |
| Warp portal | a ring of sixteen blocks with lights, a turning vortex inside |
| Shipyard | an open gantry, a crane running along it, a ship's hull filling in dot by dot |
| Veil anchor | a four-legged spire, turning rings, crystals at its foot, a waving veil of dots behind |
| Ancient gate | a ring of twenty stone blocks round a rose rift; while repaired the grey blocks take your team's colour |
| Ancient forge | a stepped pyramid, four pylons, an antimatter core in three turning rings |
| Ancient beacon | a tall obelisk, a turning lens on top sweeping a beam |
| Ancient bastion | an eight-sided fort with towers, a dome of shield dots, two turning gun towers |

In the game they go in one module, `games/lms/struct-art.js`
(`structModel(kind)`, `drawStruct(g, model, w, h, t, view)`). On a phone the
page's big model turns live; the rows show still pictures drawn once
(**choice**, for speed).

## Where the data comes from

- Awake systems hold their structures in their match (`g.structs`); a
  sleeping system's record holds them too (`systemRecord` in `travel.js`).
  The server gathers your team's from both: a new message `built` (the
  systems with something of your team's, and for the one shown its
  structures: id, kind, hp, built, fixAt, x, y, owner), sent when 🏗 opens,
  on picking a system, and every 5 s while open (**choice**), plus
  `attacked` when one of your team's loses health in any system.
- The actions are rules commands (`repair`, `defend`, `takeDown`,
  `upgrade`), logged like the others, so a new `RULES_VERSION`.

## Tests (when it is built)

- `tests/test-lms-built.html`: 🏗 opens and closes; the pill shows the system
  you are in; Mine / Team changes the rows; a tap on a row and on a map mark
  opens the structure with the right numbers per kind; ‹ › step; the sheet
  lists systems needing you first, filters and search work; picking one
  shows it with Watch and Jump; each action sends its command; an attack
  shows the rose dot and the alert line.
- A rules page for the actions (repair cost, defend, take down refund).
- `server/test/galaxy.test.js`: `built` from records and awake matches, only
  your team's; watch-only seats refuse commands.
- 🏗 is a HUD part: a line in `HUD_PARTS` and `tests/test-lms-hud.html`.

## Answered

- Take down: **Phex**: "own structure can be taken down yes". Only the one
  who built it sees the Take down key; on a teammate's structure it is not
  shown.
- Tabs and keys: **Phex**: "yes in brand" (above).

## Built: step 1 (Phex: "yes", 2026-12-19)

- `games/lms/struct-art.js`: the twelve models of the mock (`structModel`,
  `drawStruct`); the team ring takes your team's colour.
- `games/lms/built-view.js`: the page for **the system you are in** (offline
  and online alike, from `g.structs`), opened by **🏗** (`#cam-built`, one of
  the places at the bottom, only in a chill world: it takes the place of the battle's
  🎯). The system bar (its name, ⌂ in your home system, people of your team
  in it), Mine / Team tabs with counts, built here and energy a second, the
  small map (tap a mark), a row a kind (still model, ×count, two numbers,
  a health bar each, ›). A structure's page: the model turning (drag to
  turn), ‹ n/m ›, its numbers (`statsOf`), ⓘ the sideboard, and **Show on
  map** (the page shuts, the camera on it).
- **Choices** while building, for Phex to confirm: while the page is open
  the fleets, skills and the map's drawing pause on screen (the game goes on,
  as under the galaxy map); the small map shows the
  whole system; the rows' pictures are drawn once, the page's own model
  turns; "being hit" is a structure losing health, seen on this phone (a
  rose glow for 3 s); when it was built is not shown yet (the game keeps no
  time for it: step 2 adds it with the rules).
- Test: `tests/test-lms-built.html`.

## Built: step 2, the actions

- Three new rules commands (`COMMANDS` in `sync.js`, so online they go to
  the server like a build; `RULES_VERSION` 21):
  - **Repair** (`g.repair`, `build.js`): a hurt structure of your team
    mends over 20 s; it costs up to half its build cost, by the damage
    (`REPAIR` in `build.js`: half the cost for a structure at 0 health, a
    quarter at half). A teammate may mend yours; a station is paid from the
    team bank, the rest by who taps. One repair at a time. The health bar is
    blue while it mends.
  - **Defend** (`g.defend`): your fleets at home fly to it. The key shows
    how many are home.
  - **Take down** (`g.takeDown`): only who built it (Phex), half its cost
    back to who paid, its convoy and drone go too; ancient ones stay.
- **Upgrade**: came with structure levels, see [levels.md](levels.md) (a
  ⬆ key between Defend and Take down, rules version 24).
- Structures now keep when they were built (`since`); the sideboard says
  how long ago.
- **Choices** while building, for Phex to confirm: the repair numbers above
  (20 s, half the cost at most), Take down needs **two taps** (the first
  turns the key red and the hint asks again, for 4 s), Defend sends every
  fleet at home, the chat says who mended or took down what.
- Tests: `tests/test-lms-built-actions.html` (the rules),
  `tests/test-lms-built.html` (the keys with touches).

## Built: step 3, your team's other systems

- Online in the galaxy the bar (star, name, ⌂, people) is a key with ⋯: it
  opens the **sheet of your team's systems** with something built. Tabs
  with counts: All, Needs you (under attack or hurt), Where you built; a
  search by name. Each row: a dot in its zone's colour, the name, ◉ where you
  are, ⌂ your home, then icons and numbers: under attack (rose), hurt,
  people of your team there, built there, yours.
- A tap on one shows it like the system you are in (rows, small map with
  its orbits, Mine / Team, a structure's page with its turning model and
  sideboard), with **Jump** and **back to where you are** under the tabs.
  There only Jump: Repair, Defend and Take down are commands of the system
  you are in (**choice**).
- The server: a new message `built` (`server/lms/galaxy.js builtOf`, asked
  by `net.built(sys)`): the team's systems from awake matches and sleeping
  records, the ones that need you first, and the picked one's structures
  (never another team's). Asked when 🏗 opens and every 5 s while the
  sheet or another system is shown (**choice**). Under attack: a structure
  that lost health in the last 10 s (**choice**), seen by the server when
  it is asked (no message of its own pushed yet).
- **Mine across systems**: the server keeps who built each structure (the
  build command's token, `gx.builders`, kept in the galaxy's copies), as a
  seat's number changes when a system sleeps and wakes again.
  When a system wakes again, each person gets back the seat that built
  their structures there (`gx.seatFor`), and no newcomer takes a seat whose
  structures someone else built while another is free, so Mine and Take
  down in the system you are in stay right.
- Offline (your own chill world) the bar is not a key: there is only the
  one system.
- `VERSION` second number 14 (a new message).
- Tests: `tests/test-lms-built-online.html` (the page with the real server
  code behind a made-up WebSocket), `server/test/galaxy.test.js`.

## Built: step 4, Watch

- **👁 Watch** is the main key under another system's tabs and on its
  structures' pages (Jump beside it). A tap: the server sends that system's
  game (`watch`, then its ticks as `wtick`; `server/lms/match.js`
  `m.watch`), `net.js` keeps a copy following it (`net.watched`,
  `net.stepWatch`), and `games/lms/watch-view.js` draws it over the map with
  the map's own drawing, the camera on the structure. A bar under the
  avatar: 👁, its name, a blinking online dot, ✕. Drag to look around, the
  wheel zooms.
- You don't move: no seat there, your mothership and your own system go on
  (its commands and chat stay yours). The minimap shows the watched
  system and the box of what you look at. ✕, 🏗 or 🌌 take you back;
  a jump ends it.
- **Choices** while building, for Phex to confirm: only a system where your
  team has built something can be watched; a sleeping one wakes for it and
  stays awake while watched (it counts toward the 24 awake); it is drawn as
  one of your team's seats there (your team's colours); no pill: a bar
  with ✕ (Phex: no pills); no tap on its fleets or structures yet.
- `VERSION` second number 15 (new messages).
- Tests: `tests/test-lms-built-online.html` (Watch section),
  `server/test/galaxy.test.js` (the server's side, the copy stays the same
  game).

## Building it (when Phex says go)

1. `struct-art.js` and the page (`games/lms/built-view.js`, hooks in `ui.js`,
   🏗 in `icons.js`), offline first with the system you are in.
2. The actions as rules commands.
3. Online: `built` and `attacked`, the sheet of systems.
4. Watch: the watch-only seat (server and `net.js`), the Watching pill.
