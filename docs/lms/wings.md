# Last Man Standing: Wings and their halls

**Status: a plan for Phex to check. Nothing here is built yet.** Rules are
marked **Phex** (Phex's words) or **choice** (made while planning, open).

Mock: [../mocks/lms/wings.jpg](../mocks/lms/wings.jpg) (five different
halls, one hall growing over four tiers, the hall editor on a landscape
phone, trophies and crests, treasures being opened and what falls out). The
mock's page and its 3D dot models are in the project files,
`lms/wings/mock.html` + `models.js` (built on the 🏗 mock's models).

![Wings mock](../mocks/lms/wings.jpg)

## What Phex asked for

- **Phex** (2026-12-20): "i want a clan concept. calling them wings.
  thatfor we have to introduce optional artifical systems in the safe area
  which are constructed show models of the clans power and achievements."
- **Phex**: "i want variance. customization".
- **Phex**, on treasures (today they are only collected and carried on a
  jump, nothing spends them): "treasures need definately be openable
  somewhere and they either be wing or mothership or flagship or fleet
  visual upgrades".

## A bigger Wing is always a little better (a must)

**Phex** (2027-01-02): "wing size shall always give a small advantage over many smaller wings. thats a must be design
criteria for wings and must be checked".

It holds for everything a Wing gives its members that counts in play, in fights above all. Looks are free of it.

- **The question to ask of every new Wing benefit**: would the same players get more out of it in several smaller Wings?
  Anything fixed for each Wing (a fixed number of points, one Hero each) fails: three Wings of 10 get it three times.
- **The check**: one Wing of n members against every split of them into smaller Wings (3 members or more each), for
  each size from 6 to 30 and each Wing level 1 to 10, and full Wings of 30 against any mix of smaller ones. The bigger
  Wing is never worse, and a full Wing is always better. It is a test, in the same pull request as the benefit.

**The elite badges** ([roadmap.md](roadmap.md), feature 11; planned, not built) share their points by size:

- A full Wing of 30 has two points for each Wing level from Dot Coins and up to 8 permanent ones from buildings at its
  hall (**Phex**), so 28 at level 10.
- A smaller Wing gets its share by members, rounded down, and one point less (**choice**): 10 members 8 points,
  20 members 17, 30 members 28, at level 10. Only members who played in the last 7 days count (**choice**).
- Checked on 2027-01-02 for the Hero and Champion strength of 1560 cases (sizes, levels, buildings built): no split is
  stronger, and full Wings are at least 4% stronger than any mix of smaller ones. Among Wings under 30, some splits are equal;
  there the badges for the whole Wing, which reach more members, make the difference. Without the one point less, 29
  cases failed. The check becomes a test when the badges are built.

## Numbers first

| What | Number | |
| --- | --- | --- |
| Members of a Wing | 3 to 30 | **choice** |
| Wings a player is in | 1 | **choice** |
| Teams a Wing is in | 1 (its founder's) | **choice**: halls stand on a team's island |
| Halls a Wing has | 0 or 1 (optional, **Phex**) | |
| Hall tiers | 4: Outpost (founded, 3 members), Hall (Wing level 3), Citadel (6), Wonder (9) | **choice** |
| Works on a hall | 2 / 4 / 7 / 10 by tier | **choice** |
| Orbits (frame size) | 1 / 2 / 3 / 4 by tier | **choice** |
| Trophy places | 4 / 8 / 14 / 20 by tier | **choice** |
| Wing level | 1 to 10, from Wing points (below) | **choice** |
| Hall places on the map per team | 15: top 3 by the way in, 12 behind the island (**Phex**: the places; **choice**: 12) | 60 in the galaxy |
| The Aerie | 1 per team, south of home | **Phex** |
| Your own hall | 1 system per team, south of the Aerie, shows each player only their Wing's hall | **Phex** |
| Systems in the galaxy | 440 + 60 places + 4 Aeries + 4 own-hall systems + 32 of the fairs = 540 | |
| Catalogue at start | 6 hearts, 5 frames, 10 works, 4 trophy kinds, 8 + 8 colours, 4 metals, 4 lights, 5 skies, crest 7×7 | **choice** |

Different halls from the catalogue alone (without trophies or crests):
6 × 5 × (works picked from 10, in any slot) × 8 × 8 × 4 × 4 × 5, well over
a million at Citadel tier; plus the crest (2^~20 patterns × 3 shapes) and
the trophy ring, which tells its own story.

## Wings

- **A Wing** is a group of players inside one team (**choice**: the team's
  island is where its hall stands, and two Wings of one team fight on the
  same side). Founded by one player for free; it becomes a real Wing at 3
  members (**choice**).
- **Roles** (**choice**): founder, up to 3 **stewards** (edit the hall,
  spend the Wing bank, accept members), members.
- **Name and tag, chosen by the Wing** (**Phex**: "Wings need tags and
  names selected by them"). The founder types both when founding; stewards
  can change them. (**choice**, the rules:)
  - **Name**: 3 to 24 characters, letters, digits, spaces, `-` and `'`;
    one space between words; unique in the galaxy (case ignored).
  - **Tag**: 3 to 4 characters (**Phex**: "i would suggest 3-4"), capital
    letters and digits only, shown in brackets with the faction's letter in
    front: `[M·EMBR]` (**Phex**: "wings need their faction embedded when
    named short to stay unique"; M, R, A, L as in a system's number,
    **choice**). So it is unique in its faction, not in the galaxy; names
    are one of a kind in the galaxy. `longTag(team, tag)` in
    `games/lms/wings.js` writes it; messages and `net.tags` carry the bare
    tag. A Wing from before with two letters keeps them until its next new
    name. `TAG` (The Aerie Guard) and `FLDG` (Fledglings) are kept for the
    game's own Wings. It stands before members' names
    in chat, the 👤 card and over their motherships, and on the hall's
    teleporter arch in the Aerie.
  - **Filter**: a word list of slurs and insults (with look-alike letters
    folded: 0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s) is checked on the server
    before a name or tag is taken; a refused one says "Pick another".
  - **Report**: any player can report a Wing's name (⋯ on its card). Three
    reports from different players outside the Wing (**choice** while
    building: a Wing is in one team, so "different teams" became "not its
    own members") hide it as "Wing N" with tag `[????]` until a steward
    picks a new one.
  - **Changing**: once every 7 days (the first change after founding is
    free, **choice**); the old tag stays reserved for 7 days.
  - Hall system names stay generated (**Phex** earlier: no player names on
    systems): a hall on the map is shown by its tag, `[EMBR] hall`, and the
    Wing name is on its card.
- **Crest**: dots on a 7×7 grid, mirrored left-right (or both ways), two
  colours from the palette, a disc, shield or hex frame. It flies on the
  hall's banners, its heart plate, a small badge beside members' names and
  on their motherships (**choice**).
- **Wing chat**: a third chat tab beside Team and Match (**choice**).
- **Wing bank**: members put resources in; stewards spend them on the hall
  (**choice**).
- **Wing points** (**choice**): prize held a day +10, enemy mothership
  beaten +2, core guard +25, vault beaten +100, Rift Breach win +20,
  system found +1, structure built +1. Points make the Wing level (lv 2 at
  50, then ×1.8 a level, lv 10 at about 5,500).


### The overview

Phex: "i also would put them in a wing overview where the wings details can be seen" ([mock-up](../mocks/lms/wing-overview.jpg)).
The Wing page opens on it, for whoever is in a Wing (`wing-view.js`):

- **Banner**: crest, name, tag and the day it was founded.
- **Six numbers**: members, who is online, power (everybody's ship level and structures, and the ships of who plays now), its place
  this week, the bank, the hall. A tap on members, week, bank or hall leads there.
- **Waiting to join**, for the founder and stewards, only when somebody waits.
- **Notices**, the next two, and **Next**: the coming Wing event with its I come key ([events.md](events.md)).

### Notices

Phex: "we also need wing mails with some more rules. like reoccuring notification and so on", and "yes" to these rules. The
numbers are **choices** (`NOTICE` in `server/lms/notices.js`).

- **Who writes**: the founder and stewards, five running at a time. Sending at once shares the three a day with the mail to the whole Wing.
- **How often**: once (now, or at a day and time), every day, or on chosen weekdays, with a last day. Times are the writer's own;
  everybody reads them in theirs. A server that slept through a time by more than an hour skips it.
- **To**: everybody, the stewards, or who has been away for three days.
- **Answer**: none, yes or no, a vote with two to four choices, or a key that shows a place on the map. The numbers stand on the keys.
- **It comes as a mail card** ([mail.md](mail.md#cards)). A repeat takes the place of the one before, so they never pile up, and
  it stays up to seven days.
- **Read by**: the list says "24 of 30 read". Who read it is not shown by name.
- **No repeating notices for me**: a tick under the list, for each member.
- **Stop** takes a second tap. A notice without repeats leaves the list three days after it went out.
- Everybody gets this while in the game. There is no message to a phone whose game is closed.

### The game's own two Wings

Phex (2026-12-30) wants two by default, one of each in every faction. They stand last in the list of Wings, say in a line what they are, and
nobody asks to join, reports or pins them. They are not kept as Wings: the server works both out when it is asked (`own` in `server/lms/wings.js`).

- **The Aerie Guard** `[M·TAG]`: the faction's army, flown by the game ([guard.md](guard.md)). Its number is its patrols.
- **Fledglings** `[M·FLDG]` (Phex: "I like the Newcomers home", "FLDG is fine"): everyone in the faction without a Wing, by itself
  (**choice**); joining or founding one takes them out, leaving it brings them back. They have the tag, a Wing chat with all other
  Fledglings of their faction, each other's flags in the Overview's Wing tab and each other's fights in War (**choice**). No bank, hall,
  level, mail or roles; for those the server still says "You are in no Wing".

## The hall: an artificial system

- **Optional** (**Phex**): a Wing with no hall has none. Founding a hall
  costs the Wing bank 2,000 ore, 600 ice, 400 gas, 1,000 energy and takes 6 h
  to build (the build light, dots appearing) (**choice**).
- **Where** (**Phex**: "in the safe area"): by its team's island, where no
  other team can jump. How many and where: below, "The map".
- **Safe and quiet**: no monsters, no pirates, no mining. A hall is a scene,
  not a match: the server keeps only its recipe (below), so 400 halls cost
  next to nothing (**choice**).
- **Seen by everyone** (**choice**): any player can 👁 Watch any hall from
  the galaxy map (also other teams': watching is not a jump). Own team's
  players can jump in. A visitor can leave a ✦ salute (one a day a hall);
  the hall counts visits and salutes.
- **Perks, not power** (**choice**): members jump to their hall for free,
  the archive work adds Wing bank room, the yard lets members swap their
  mothership look there. No combat bonus at all, so big Wings don't run
  over everyone else.

## The map

**Phex** (2026-12-20, drawn on the galaxy map): "red the top 3. rest
behind. number you calculate. blue a huge system intended for more in the
future. it will have a teleporter to the clans home system. if they got no
own, south of blue will be a dynamic one. you only see your own there if you
got no other". Mock on the real galaxy (seed 1, your island at the bottom):
[../mocks/lms/wings-map.jpg](../mocks/lms/wings-map.jpg) (page in the
project files, `lms/wings/map.html`).

![Wings on the map](../mocks/lms/wings-map.jpg)

- **Top 3** (red, **Phex**): the week's three strongest Wings of the team get
  the places by the way in: rank 1 at the far end of the wilds, by the door
  to the core; ranks 2 and 3 either side of the island's tip gate (**choice**:
  where exactly). The wilds' dangers don't reach into a hall (a hall is a
  scene, not a match), and the vault never breaks a hall (**choice**).
- **Behind the island** (cyan, **Phex**: "rest behind"): **12** places on an
  arc round the island's back, 6 a side, each with one lane to the nearest
  island system (**choice**: 12, about one every 0.08 along the arc, the
  island's own spacing; with the top 3 that is 15 a team, 60 in all).
- **Ranking** (**choice**): Wing points of the last 7 days, every Monday;
  a Wing that drops out of the 15 keeps its hall, it only moves to the own
  hall below (nothing is lost, the recipe moves with the Wing).
- **The Aerie** (blue, **Phex**: "a huge system intended for more in the
  future"): one per team, one lane south of home. A great ring station with a
  spire; empty build plates for what comes later (**choice**: what; e.g.
  Wing boards, the ranking, trading). The first plate is planned as the **Merc dock**, where
  mercs are hired ([mercs.md](mercs.md), Phex: "called mercs. belongs in
  the aerie"). Its ring holds **the teleporter**
  (**Phex**): an arch for each of the 15 places and one for your own hall;
  step in, pick a hall, you are there (**choice**: free, no energy, takes
  3 s).
- **Your own hall** (**Phex**: "south of blue will be a dynamic one. you
  only see your own there if you got no other"): one system south of the
  Aerie. It shows each player the hall of their own Wing, if that Wing has no
  place in the 15; members meet there (it is one copy per Wing on the
  server, **choice**). For a Wing with a place in the 15 it is empty
  and its arch points on to that place (**Phex**: "only ... if you got no
  other"). A player
  with no Wing sees an empty site and a "found a Wing" key.
- Other teams see a team's 15 places (by Watch from the map), not its own
  halls (**choice**).

### What it is made of (the customization)

Each hall is a **recipe**: a few dozen bytes the server stores and the
phones turn into a 3D dot model (`hallModel(recipe)`), so it looks the same
everywhere.

1. **Heart** (the star in the middle): forge star, caged star, binary on a
   bar, black hole with its disc, crystal, clockwork orrery. Treasures add
   more (a watcher's eye heart, ...).
2. **Frame** (how the orbits stand): flat rings, gyroscope (crossed tilted
   rings), spiral arms, a column (a spine with stacked rings), a lattice
   cube. The frame decides where the works sit.
3. **Works** (the megastructures on the frame's slots): ring world, Dyson
   swarm, shipyard arch, observatory dish, spire, garden moon, statue (a
   mothership in the Wing's look), arch gate, archive cube, forge moon. Each
   costs resources and build time; a few unlock by Wing level (swarm lv 7).
4. **Paint**: colour A and colour B (8 each, brand palette + gold), metal
   (steel, hull, gold, dark), lights (steady, pulse, sweep, blink). The
   team's colour stays on the heart plate and the member lights, so a hall
   always shows whose side it is on (**choice**).
5. **Sky**: dust (embers, snow, motes, sparks, comets) and a nebula tint.
6. **Trophies** (earned, never bought): on a gold ring round the hall: a
   banner moon (a prize system held 24 h), a wreck (a core guard beaten), a
   lilac shard (a Rift Breach won), a vault face (the vault beaten). The
   stewards pick which ones stand there when there are more than places.
7. **Arrangement**: works go to slots by hand (drag in the editor) or in
   order.

**Presets** (**choice**): six starting halls (Forge, Garden, Choir,
Horizon, Clockwork, Bastion), then change any part. **↻ roll** draws a whole
new hall from the crest's seed (a dice-table touch), **↶** undoes. Paint,
sky and arrangement are free to change; a new heart, frame or work costs
and builds.

### Power you can see

- **Size**: the tier (Outpost to Wonder) sets the orbits and work slots.
- **Member lights**: one dot round the heart per member, lit for each who
  played today.
- **Glow**: the heart's glow follows the Wing's war score this week.
- **Season band**: a ring round it all for a season's top three Wings
  (gold, silver, steel).
- **Trophy ring**: what the Wing has done, as objects.

## Treasures: analysed in the Wing's hall

**Phex**: treasures must be openable and give **Wing, mothership, flagship
or fleet** looks. Today a treasure is a count (`p.treasures`) and the monster
it came from (`p.found[kind]`); they are carried on a jump.

- **Where** (**Phex**: "treasures open in the wings main structure.
  motherships have to teleport there to analyse them"): only at **the
  hall's heart**, the Wing's main structure, with your mothership there.
  You get there by the Aerie's teleporter (or a lane, for the 15 places).
  So a treasure is a reason to fly home to your Wing.
- **Analysing** (**choice**): dock at the heart, tap a treasure: it is drawn
  into the heart and turns in a beam while the bar fills, common 10 s, rare
  30 s, epic 1 min, legend 3 min (the rarity shows only at the end); then it
  cracks, the dots fly out in the rarity's colour and form the look (mock,
  bottom row). One at a time per mothership; several members can analyse at
  once. Leaving the hall stops it, the treasure stays unopened.
- **Wing members watch**: everyone in the hall sees the beam and the
  reveal, and Wing chat says "[SKYT] Mira analysed an epic frost hull".
- **No Wing**: treasures are kept until you join one (the own-hall site
  shows "found a Wing" instead).
- **The Hangar** (**choice**): a page (a ✦ disc) that shows your
  mothership, flagships and fleets and the looks you own, to put them on,
  anywhere. Opening is only in the hall.
  Its last tab is **your commander**, one of the characters, dressed
  ([../gear.md](../gear.md)): treasures hold eleven pieces of gear too, and
  members' commanders show in the Wing page.
- **What falls out** (**choice**): a look for one of four:
  - **Wing**: a hall heart, work, sky or crest frame; it goes to your Wing's
    catalogue (kept for you until you join one).
  - **Mothership**: a hull look (the looks in `looks.js`: frost, ember, and
    more), a dot pattern, a halo.
  - **Flagship**: a crown or hull for one flagship kind.
  - **Fleet**: a trail (dots behind the ships), an engine glow.
- **Rarity** by colour (**choice**): common (muted) 60%, rare (sky) 28%,
  epic (lilac) 10%, legend (amber) 2%.
- **The monster sets the theme** (**choice**): a kraken's treasure leans to
  lilac tentacle works, a maw's to coral jaw hulls, a wyrm's to mint scale
  trails, a hive's to amber drone swarms, a spider's to crystal leg spires, a
  watcher's to rose eye hearts. So hunting a monster is how you aim for a
  look.
- **Copies** turn into ✦ dust; 10 dust buys one look you pick (**choice**).
- **Looks only**: your team's colour always stays the main colour of your
  mothership and ships, so the battle stays readable. No stats change.
- Treasures already collected stay and can be analysed once Wing halls are in.

## How it is built (steps, after Phex's go)

1. **Wings** (**built**): shared rules `games/lms/wings.js` (name, tag and
   filter, crest grid, points, level, tier), server `server/lms/wings.js`
   (`gx.wings`: found, apply, accept, decline, leave, kick, steward, rename,
   crest, report; kept in the galaxy copy), lobby message `wing` (`sync.js`
   second number 19), Wing chat to members in any system, tags in chat and
   over motherships (`[TAG] name`), crest drawing `games/lms/crest.js`, the
   Wing page `games/lms/wing-view.js` (the wing disc in the 👤 ring: Mine,
   Team, Edit tabs; icons and numbers). Points counted so far: system found
   and structure built; the others start when what earns them exists.
   **Not yet**: the Wing bank (moves to step 3: putting resources in is a
   rules command, and it is only spent on the hall), the crest badge beside
   names. People on the Wing page go by a public id (`gx.idOf`, random, kept
   in the galaxy copy); the token a phone signs in with goes to that phone
   alone. Tests: `server/test/wings.test.js`, `tests/test-lms-wings.html`.
2. **The hall model and editor** (**built**): `games/lms/hall.js` (the
   recipe with no DOM, so the server can check it in step 3: choices,
   presets, `cleanRecipe` with tier limits, locks and earned trophies,
   `rollRecipe`, `costOf`, `packRecipe` in about 20 characters),
   `games/lms/hall-art.js` (`hallModel(recipe, { tier, members, on })` in
   dots, from the mock's models; the heart's plate and member lights in the
   team colour), `games/lms/hall-view.js` (the editor: the hall turning,
   drag to turn; tabs START, HEART, FRAME, WORKS, TROPHY, PAINT, SKY with
   3D option keys, swatches, the lights' keys showing how they light;
   keys back, ↶, ↻ and build with its cost). Opened by `?hall` and by the
   hall key on the Wing page. Choices while building, for Phex to confirm:
   - trophies stand 1, 2, 4, 6 by tier; black hole heart needs Wing lv 5,
     clockwork lv 3, swarm lv 7; costs in ore: heart 1,500, frame 1,000,
     works 200 to 900, time the longest part (heart 4 h, work 1 h each);
   - `?hall` without a Wing is a preview: tier keys I to IV, every trophy
     to try, building free; until step 3 a built hall is kept on the phone
     (`lms.hall`), also for a Wing;
   - works fill the frame's slots in order (dragging them to a slot is not
     built), a tap on a placed one takes it away.
   Tests: `tests/test-lms-hall.html`.
   **The pieces in 3D** (**built**, 2026-12-29; Phex: "serious high quality
   models and textures"): the nine hearts, ten works and four trophies are
   solid models, built by code in Blender (`tools/blender/hall.py`), made
   light by `tools/model-kit/hall.mjs` into `src/builds/hall/` (100 KB to
   1.4 MB each, two pictures for all) and drawn by
   `games/lms/hall-models.js` in the hall, the editor, its keys, the
   Hangar's hearts and How to play. They wear the Wing's colours A and B
   and its metal, their parts turn. Only the pieces a hall has are fetched;
   until one is here, and without WebGL2 or with `?ships=0`, it is its dots.
   Choices while building, for Phex to confirm: orbits, member lights,
   team plate, dust and nebula stay dots; a solid hall is seen from above
   (its dots could be read either way); pieces stand 1.1 to 1.45 times as
   large as their dots; hearts, swarm, arch and ring world have a halo in
   colour A; the eye's, maw's and tentacles' skin keeps its own colour.
3. **Halls in the galaxy**: 3a **built**, 3b next.
   - **3a** (built): `LAYOUT` 6 in `galaxy.js` adds `HALLS` (15 places
     and an own-hall system a team, 508 systems, ids 0 to 443 kept):
     `gal.halls[team]` (place 1 to 15, `s.hall` the rank), `gal.owns[team]`
     (`s.own`, one lane to the Aerie). Places 1 to 3 by the way in (1 at the
     end of the wilds, 2 and 3 either side of the tip gate), 4 to 15 on an
     arc behind the island, one lane each to the nearest island system.
     All calm like the Aerie (`zones.js`, **choice**: halls are for showing,
     not fighting), found from the start, another team's behind its border;
     another team's own-hall system is never drawn. The server keeps each
     Wing's hall (`wing` `do: 'hall'`, founder or a steward, a Wing of 3
     or more, cleaned by `cleanRecipe` against its tier and level) and ranks
     the places by Wing points, live (**choice** until the weekly ranking of
     3b). A start in a hall system carries `hall` (the Wing there, or in the
     own-hall system your own Wing's when it has no place: **Phex**: "you
     only see your own there if you got no other") and `halls` (your team's
     taken places, for the map); a build tells everyone in those systems at
     once (`hall` message). `games/lms/hall-site.js` stands the hall beside
     the sun (**choice**: 0.3 R out) and draws it; the map shows a square of
     dots on each place (gold for the top 3, dim while empty) and its tag as
     the name. Online, treasures are analysed only at your own Wing's hall
     with your mothership at its heart (**Phex**: "motherships have to
     teleport there"); building is free until the Wing bank (**choice**).
     `RULES_VERSION` 29, `VERSION` .21.
   - **3b** (built): the Aerie's **teleporter**: an arch on the station's
     ring opposite the Merc dock (`aerie-art.js`); a jump from your Aerie to
     your team's hall places and own-hall system, and back, is free and needs
     no lane (`travel.js` `teleportOf`, **choice**: free; the walls still
     count, so a place past a shut wall stays shut). The galaxy board shows
     it as a teleport cell with 0. The **Wing bank**: + on the Wing page
     gives 100 ore of yours (the logged command `giveWing`; the server takes
     it only from a member of a Wing); a hall build pays `costOf` (only what
     is new) out of it and takes its time (a first hall: hours), shown on the
     Wing page; paint and sky are free and at once; one build at a time. The
     **weekly ranking**: the places are ranked every Monday 00:00 UTC by the
     week's Wing points (Phex's plan); a hall built during the week fills an
     empty place at once (**choice**). `RULES_VERSION` 30, `VERSION` .22.
   - Left for later: Watch a hall from the map, salutes.
4. **Treasures, analysed in the hall, and the Hangar**:
   - **4a (built)**: `games/lms/treasure.js` (32 looks: mothership halo,
     pattern, sparks; flagship crown; fleet trail, engine glow; Wing hearts
     eye, maw, abyss and dusts scales, drones, shards for the hall editor;
     rarity odds and times as above, the monster's theme 60% of the time,
     copies to dust, 10 dust buy one, one look of each part worn),
     `games/lms/deco.js` (the looks drawn over the game's: your mothership,
     flagship and fleets wear them in the game), the hall editor's **OPEN**
     tab (your treasures by monster; a tap analyses one at the heart: the
     beam, the dot bar, the reveal; one at a time; leaving stops it and the
     treasure stays), `games/lms/hangar-view.js` (what you wear drawn large,
     tabs mothership, flagship, fleet, Wing; a tap wears or takes off, a
     look you lack shows its dust price and two taps buy it). Tests:
     `tests/test-lms-treasure.html`.
     Choices while building: the Hangar opens from a treasure key on the
     Wing page and in the hall editor, not from a disc round your frame (a
     fifth disc there crowds the arc); `?hall` without a Wing gives three
     treasures to try; until 4b the looks are kept on the phone
     (`lms.looks`) and the loot is drawn on the phone.
   - Since 2026-12-30 about a third of the treasures hold **junk** instead of a common look, and all you own shows in the Depot: [depot.md](depot.md).
   - **4b (built)**: online, the `treasure` message: `analyse` only at
     your own Wing's hall with your mothership at its heart (the server
     checks both, `hall.js` `nearHall`), the server draws the loot and keeps
     the job; `take` once its time is up (the server's clock), when the
     server spends the treasure in the game (the logged command
     `spendTreasure`, the server's alone) and keeps the look
     (`gx.looksOf(token)`, in the galaxy copy too); Wing chat names every
     find with its rarity (**choice**). `wear` and `buy` from the Hangar go
     to the server too; what you wear goes to everyone in your system
     (`deco` in the seat news, `decos` in a start), so others see your looks.
     The looks a phone kept before (4a) are taken once, when the server has
     none of yours (**choice**). `RULES_VERSION` 31, `VERSION` .23. Not
     built: Wing members in the hall seeing the beam.
5. **The event board in the Aerie** (**Phex** asked: "you think the wing
   system eould be a good place to have a central join the event view?"):
   one of the Aerie's build plates becomes a board of what's on now or soon
   (Rift Breach matches, battle rounds, later the vault). Join alone or with
   your Wing as a group; Wing members land on the same side, and the board
   shows the Wing points each event gives (**choice**: the Aerie, not one
   Wing's hall, because every team member passes through it). Needs step 3.
   **Built**: in your own Aerie online one of the places at the bottom (the Aerie icon)
   opens the board (`games/lms/aerie-view.js`): on top the teleporter key
   to your Wing's hall (its place, else your own-hall system), then the
   events: the quick ones (Rift Breach 5, 10 and 25 a side, a battle) and
   the open matches with how many are in, how many of your Wing and how
   long it runs. ▶ joins alone; the Wing key joins and tells your Wing in
   its chat ("joins Rift Breach 5v5 from the Aerie: come along"). Joining
   leaves the galaxy for that match (`events` and `event` messages, only
   from your Aerie); a Wing member who joins a match with one of their
   Wing in it lands on that one's side (**choice**). Not built: the Wing
   points per event on the board (events give none yet), battle rounds and
   the vault (not built in the galaxy yet), a way back to the galaxy at the
   end other than the start screen.
   **Brawl** (**Phex**: "seperate mode page and put it in the game in the
   aerie") stood here first and is at the Arena now, one of the
   [four fairs](fairs.md): under the teleporter is the ferry's row, a key to
   each of them. Under it a row for the **battle simulator**
   (**Phex**: "i need a battle simulator in the aerie. duel to massbattle",
   [battles.md](battles.md#the-battle-simulator)).
6. **Trophies** wired to what earns them: **built**. A **banner** when the
   team takes a prize system (**choice**: on taking it, not after 24 h held,
   so it can't be lost to a clock), a **wreck** when a monster goes down in
   a core system, a **shard** when a Rift Breach is won. Each goes to every
   Wing with a member in that system or match, once per Wing per event
   (**choice**), and the Wing chat says so. Earned trophies are kept with
   the Wing (the last 60) and only earned ones can stand on the ring (the
   editor's trophy tab, and the server's check of a build). Not built: the
   **vault** face (the vault waits on galaxy 4c).

## Open questions for Phex

1. ~~How halls show on the map~~: answered by Phex's sketch (above).
2. ~~Mixed teams~~: **Phex**: "it somehow doesnt make sense having wings in other teams" — a Wing is inside one team.
3. ~~Names~~: **Phex**: names and tags chosen by the Wing (above).
4. ~~Where to open treasures~~: **Phex**: at the Wing's main structure, the mothership teleports there (above).
