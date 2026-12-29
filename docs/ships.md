# Ships

The ships page (`games/ships.html`, a card on the start page) shows ships made
from Phex's pictures as textured 3D models, drawn as they are, with only
Pointella's glowing dot highlights on top. Phex: "a ships model page for
starters. can we render them with texture and then add our dot style on top
(just the highlights)".

## How a ship is made

1. **Views from the sheet.** Phex's six-view reference sheet already has the
   views Tripo needs: front (nose on), back, and both sides, cut out onto
   white (`src/ships/models/<id>/views/`; the ship's folder also holds its README with the workflow and `source/` with Phex's pictures). Tripo is made for things that stand
   upright, so the ship goes in as if it stood with its length towards the
   camera: front = nose on, back = tail on, left = the side view with the nose
   to the right (Tripo's "left" faces screen-right), right = the other side.
   All four views are cut at one common scale, so the ship's length and span
   keep their proportions (the frigate's views were each fitted on their own).
2. **Textured model** with Tripo (HD v3.5, detailed shape, about 300 000
   faces, 2K texture): `src/ships/models/<id>/<id>.glb`, drawn as it is.
3. **Clean low poly** (Tripo's smart low poly, about 10 000 quads):
   `<id>-low.glb`. The highlights come from its sharp edges (a detailed model
   has creases everywhere), as glowing dots added up, with a slow light
   running along them.
4. **One entry** in `src/ships/ships.js`; the page and its test pick it up.

## The page

Tabs for the fleet (Gravity, Terran, Alien, Dice, Thorn, Dusk, Orb, Aexes, Reef, Regal, Relic, Rim, Flags: the flagships), under them a key for each of its ships with the icon of its weapon (a flagship's own icon), then the ship, then the team colours and the keys Highlights, Turn, Battle and
Play all. A faction's tab has its flagships too, so a whole faction is in one place; Flags has those of every faction (a choice made while building). The layout is the viewer page of [ui-patterns.md](ui-patterns.md): nothing can lie on anything else (Phex: "overlaps like those are a nogo"). Drag to turn, two fingers or the
wheel zoom; it turns slowly by itself. Loading shows the row of progress
dots, as on the rigged characters page. Choices made while building: the
ship scaled to fit the narrower side of the screen, a key light, a blue rim
light and a soft sky light; the highlights in the face's blue, only the edges
(the model's own glowing rings stay in its texture).

**Play all** (Phex: "now a ships tour"): a key at the bottom, or `?tour=1`.
Each ship in the list's order flies in from the side, stands for 8 seconds
(`?tourSecs=`; the times are choices made while building) turning and firing
its weapon ahead (Phex: "moving them out and the next in. with effects playing
while they stand?": a battle against a mark far off its nose that never fires
back and is never drawn), and flies out the other side; then the next, round
and round, the next one loading while this one stands. Its name is big in
Bungee with its fleet under it (Gravity, Terran, Alien, Dice, Thorn, Dusk, Orb, Aexes, Reef, Regal, Relic, Rim: the entry's `set`; a flagship's faction: its `look`). Each ship comes in the next
team's colour (Phex: "go through colors too"). A new ship shows only once it is
placed off to the side (it once flashed in the middle for a frame). It turns Turn on and Battle off; tapping Play all
again, Turn, Highlights, Battle or a name stops it.

## Light copies and full models

Phex (2026-12-23): "are we showing the full quality ships in the test or lighter copies?", then "yes I want the test with the full
modules too", to see which ones scenes should use: "the low quality are probably perfect for the battle map - but for scenes ... we
maybe use the high ones. lets see". Then, the same day: "didnt we do that all to havr nice scenes and videos?" So the story scene and
recorded videos fly the full models ([story-scene.md](story-scene.md), "Full models"); the game and the apps stay on the light copies.

| | Light copy | Full model |
| --- | --- | --- |
| Faces | about 300 000 | about 700 000 (Orb: fewer) |
| Colour texture | 2K | 4K |
| File | 6 to 11 MB | 10 to 21 MB (Orb: 2 to 3 MB) |
| Where | `src/ships/models/<id>/<id>.glb` | `models-full/ships/<id>.glb` |

The key **Full 4K** (or `?full=1`) swaps the ship on show for its full model from the same side, so the two can be compared, and back;
it is there only for a ship that has one (`full` in its entry: the file's size in MB). The line under the ships says which one is on
show. Two fingers zoom in, on a computer the wheel. Only the full model on show stays in memory (the next one too in Play all); the other ship
in a battle is a light copy. These are choices made while building.
The page runs on the engine ([engine.md](engine.md)): a slow phone gets fewer pixels, but not while a full model is on show; `?px=` keeps them fixed.

- **Who has one**: Thorn, Dusk, Orb, Aexes, Reef, Regal and Relic, all nine of each (Phex: "they all should be in 2 qualities"). Of the older fleets the 17 made with
  Sogni: the Terran, Alien and Gravity flagships, the Gravity mothership and dart. The Tripo ships stay in one quality: the Terran cruiser made again by Sogni from the same picture came out softer than Tripo's (Phex picked "Keep the Tripo ships").
- **Thorn** was made again from the same pictures, as its light copies had only 300 000 faces, so its shapes differ a little (`again` in the entry; up to 6% of a ship's length): most on the mothership, whose stern hook is
  gone. **Orb** is built by code: `FULL=1` in front of `spheres.mjs` gives rounder shapes (32 000 to 264 000 faces) and 4K colour, 2 to 3 MB a ship.
- **How it is made**: from the same raw model with the same `finish.mjs` settings (the ship's README) plus `--texture 4096 --faces 700000` (Relic: `relic.mjs` with `--full`);
  only its `<id>.glb` goes in, the highlights come from the light copy's clean mesh.
- **The 17 older ones** were made again from their pictures too (`again`), so details differ: the Terran Burster has no needle at its bow, the Gravity Piercer is wider at its stern (a tenth of its length). They keep relief and metal,
  which their light copies never had; where that pulled the colour away from the light copy, `match.mjs` brings it back. How each was finished (choices made while building, by eye):

<details><summary>Settings of the 17</summary>

| Ship | `finish.mjs --faces 700000 --texture 4096` plus | Colour |
| --- | --- | --- |
| `alien-burst` | `--maps --white` | colour matched |
| `alien-guard` | `--maps --white` | as it came |
| `alien-jam` | `--maps --white` | colour matched |
| `alien-pierce` | `--maps --white` | colour matched |
| `alien-shift` | `--maps --white` | colour matched |
| `flag-burst` | `--maps --engines "0.096,0.003;-0.096,0.003" --r 0.034` | colour matched, amber core |
| `flag-guard` | `--maps --engines "0.103,0.042;-0.098,0.042" --r 0.034` | as it came |
| `flag-jam` | `--maps --engines "0.128,0.132;-0.038,0.133" --r 0.028` | as it came |
| `flag-pierce` | `--maps --cut "y < -0.075" --engines "0.1,0.031;-0.09,0.031;0,-0.002" --r 0.02` | as it came |
| `flag-shift` | `--maps --gain 0.75 --engines "0.103,0.025;-0.099,0.025" --r 0.03` | as it came |
| `gravity-burst` | `--maps --white` | colour matched, rolled upright (`roll.mjs … 59.9`) |
| `gravity-dart` | `--maps --white --engines "0,0" --r 0.024` | colour matched |
| `gravity-guard` | `--maps --white` | colour matched |
| `gravity-jam` | `--maps --white` | colour matched |
| `gravity-mothership` | `--maps --white` | colour matched |
| `gravity-pierce` | `--maps --white` | as it came |
| `gravity-shift` | `--maps --white` | colour matched, metal 0.05 |

</details>

- **Not on the site**: the page loads them straight from the repo, and the light copies of Thorn, Dusk, Orb, Aexes, Reef, Regal, Relic and every newer fleet too
  ([resources.md](resources.md), "Left in the repo"). They are in no app.

## Team colours

Phex: "colors of the team shall be on the ships yes. maybe a ships own color +
a team color part". A ship keeps its own hull colour; its glowing parts (the
bright, bluish spots of its texture: rings, engines, lights) and the dot
highlights take the team colour. The teams are Last Man Standing's (Mint,
Rose, Amber, Lilac, `SHIP_TEAMS` in `src/ships/ships.js`, kept equal to
`games/lms/rules.js` by the test), as pills with their mood dot above
the keys; `?team=<id>` picks one. Choice made while building: the
glow is found in the shader by brightness and a blue lean, so any ship whose
lights are drawn bright and cool takes the team colour with no extra file.

## Battle

Phex: "battle effects as boss quality style", then "look into the core boss
quality. i think you took the monsters?": the first version followed the
monster battles (soft clouds, sparks); this one follows the **core boss**
mock-ups ([the vault and the titans](mocks/lms/galaxy-titans.jpg)): crisp,
evenly spaced glowing dots that draw geometry, nearer dots brighter, dashed
orbit rings, gold and white accents, parts that turn.

The Battle button brings in the next ship of the list in the next team's
colour, nose to nose, and they fight in a loop (`src/ships/battle.js`):

- **Engines**: two dashed streams (a dot every 1/40 s) and a white one.
- **Weapons** by the fleet type each ship stands for (`weapon` in
  `src/ships/ships.js`, the game's rock-paper-scissors):
  - frigate, **Darts**: six dot arrowheads (a white spine, two team-coloured
    barbs) curving in on dashed trails;
  - destroyer, **Lances**: three rings drawing in round the nose (one dashed
    gold, turning both ways) while a white point grows, then in three short
    pulses a white core
    line, four parallel lines turning round it, a two-strand helix and gold
    dashes running down to the target;
  - cruiser, **Wards**: a D20 shell of dot edges round itself with a gold D12
    turning inside (the vault); where it is hit its plates swing out and
    flare white, and it takes half of each hit (the game's "shield up, half
    the damage"); quick bolts on dashed trails.
- **Bursts, only ahead** (Phex: "the battle effects, especially the shots
  need to be in bursts and cant last when the ships turn away"): darts fly
  in two salvos of three, a lance fires three short pulses (each a hit, the
  power split between them) after its rings draw in, a ward three quick
  bolts. A ship fires only at what is ahead of its nose (within 60°); a lance
  breaks off at once when its ship turns away. `cease(si)` stops a side's
  fire at once (the story's retreat). A boss side (`omni`) fires all round,
  from its side facing the target. A pulse that a long frame steps over still
  lands (a slow phone).
- **Hits**: three orbit rings growing out (white, the shooter's colour, and
  one dashed in gold), a white point, a few sparks.
- **The end**: the ship comes apart in three shells of its own highlight dots
  round a growing white core sphere, with orbit rings; it comes back whole a
  few seconds later.
- **Boss bars**: the two names in Bungee in their team colours, each with a
  row of dots lit by health.

Choices made while building: the rates and powers in `WEAPONS` (a fight lasts
about half a minute), the dot sizes and spacing, up to 24 000 effect dots at
once, moved on the CPU. `?speed=<k>` runs a battle faster (the test uses 4),
`?fixed` steps 1/60 s a frame for pictures from a slow machine.

## The fleet

Phex's first three ships are a faction of their own, **Gravity** (`set: 'gravity'`):
dark green curved blades with light blue rings. Phex: "the initial models i made are
all assigned to terran? they got a different look and should be 4th faction". The name
comes from Phex's own sheet ("curvilinear / gravitational frigate"); Phex: "gravity is
fine. same style yes", so the rest of the fleet followed, made with Sogni from the
cruiser's three-quarter picture:

| Ship | Look | Files |
| --- | --- | --- |
| Gravity mothership (`gravity-mothership`) | one gravity ring standing round the whole hull, two long armoured arcs floating beside it, held by gravity | `models/gravity-mothership/` |
| Gravity dart (`gravity-dart`) | a slim dagger with two thin crescent wings and a glowing ring in each | `models/gravity-dart/` |

| Ship | Made from | Files |
| --- | --- | --- |
| Destroyer (Lances) | Phex's four pictures: front, back and two sides with the nose to the left (one mirrored for the other side); all four cut at one scale, as drawn | `models/destroyer/`: `destroyer.glb` (textured, about 300 000 faces), `destroyer-low.glb`, `views/` |
| Cruiser (Ward) | Phex's five pictures: front, two sides with the nose to the left (one mirrored); no back view among them, so Tripo guessed the tail; a top view and a three-quarter view not used. Their shaded backgrounds were taken off with rembg | `models/cruiser/`: `cruiser.glb` (textured, about 300 000 faces), `cruiser-low.glb`, `views/` |
| Frigate | Phex's sheet "curvilinear / gravitational frigate", variant C | `models/frigate/`: `frigate.glb` (textured, about 300 000 faces), `frigate-low.glb`, `views/` |

The second wave (2026-12-21), each from one three-quarter picture Phex made on
the Tripo website with the dot-ring insignia: `<id>.glb` (textured, about
300 000 faces, 2K texture; Tripo guessed the sides it could not see) and
`<id>-low.glb` in `models/<id>/`, the picture in `source/`, no views. Three
looks, four ships each:

| Set | Mothership | Cruiser | Destroyer | Dart |
| --- | --- | --- | --- | --- |
| Terran (graphite, teal) | Mothership (`mothership`: a ring station, spire, glowing core) | Heavy cruiser (`heavy-cruiser`) | Slim destroyer (`slim-destroyer`: one engine, the lance between twin prongs) | Dart (`dart`) |
| Alien (plum chitin, violet) | Hive seed (`alien-mothership`) | Alien cruiser (`alien-cruiser`) | Alien destroyer (`alien-destroyer`) | Alien dart (`alien-dart`, a manta) |
| Dice (ivory, gold, amber) | Dice mothership (`dice-mothership`: a D20 core in rings of dice) | Dice cruiser (`dice-cruiser`) | Dice destroyer (`dice-destroyer`) | Dice dart (`dice-dart`: a D4 with two cube engines) |

**The Dice fleet is built by code** since 2026-12-29, all nine, in Blender ([blender.md](blender.md)). Phex, asked which models would gain from it: "buildings and dice ships. but see
that the dices have soft edges". True D6, D8, D12 and D20 bodies with rolled brass edges, raised ivory plates, lit hangars, lamp rings, fire in the engines; after the same design pictures.
They have no Full 4K copy (a choice): their plates tile, so close up they are finer than one 4K picture round a whole ship.

**Made with Rodin.** The heavy cruiser is a new model from the same picture since 2026-12-23, made by Phex on
Hyper3D Rodin's website (Gen-2.5 Max, GLB, 4K, PBR; Phex: "cruiser can go in yes"): darker worn metal, deeper
panels, and a full model too. `tools/model-kit/rodin-ship.mjs` makes the three files. Rodin gives the lights as a
file of their own; the tool paints them into the colour as ice blue, so they take the team's colour like the
other ships' lights. `rodin: true` in `ships.js` is for the page's credit line. Its edges are many, so its highlights
start at sharper, longer ones (`angle` 1.1, `minLen` 2.4). The battle map in Last Man Standing still
draws the older model's light copy: at that size nobody sees the difference (a choice).

Choices made while building, for Phex to confirm: the weapons (motherships and
cruisers ward, destroyers lance, darts darts), the names.

**Thorn** (2026-12-23) is a fifth faction: black ships that look grown, not built. Phex, with pictures of
black living ships: "we can try to create a faction inspired by to those?" Only the mood comes from those
pictures; the shapes are our own, made from words, and the pictures went into no model. Phex picked Thorn (horned seed
pods with ember light) out of [four looks](mocks/ships/thorn-looks.jpg) and then "Yes, the whole fleet".

| Ship | Look | Files |
| --- | --- | --- |
| Thorn mothership (`thorn-mothership`) | a wide ribbed dome, two huge horns closing in front, two swept back | `models/thorn-mothership/` |
| Thorn cruiser (`thorn-cruiser`) | the first one: a ridged pod between two horns, red light inside them | `models/thorn-cruiser/` |
| Thorn destroyer (`thorn-destroyer`) | a long neck with a beak, a fan of ribs at the stern | `models/thorn-destroyer/` |
| Thorn dart (`thorn-dart`) | an arrowhead of ribs, two short horns behind | `models/thorn-dart/` |

Its red light is the faction's own and stays red in every team; the team colour is in the dot highlights along its
edges, which also keep a black ship visible on the dark ground. The first ships with relief, shine and light of their
own in the file (`finish.mjs --maps --ember`). Choices made while building, for Phex to confirm:
the name (the look's working name), the weapons, the red that stays.

**Dusk** (2026-12-23) is a sixth faction: dark steel hulls with sickle wings and violet light in the seams. Phex, with three
pictures of violet swept-wing ships: "probably also a good inspiration". Only the mood comes from them; the shapes are our own, made
from words, and the pictures went into no model. Phex picked Dusk out of [four looks](mocks/ships/dusk-looks.jpg), then "Yes, make the
fleet" and "Ships page". Nine ships, one for each role: "well when we have 9 ships then 9 ships belong on the card".

| Ship | Look | Files |
| --- | --- | --- |
| Dusk mothership (`dusk-mothership`) | a spearhead hull between two long wings that close in front, two horns behind | `models/dusk-mothership/` |
| Dusk cruiser (`dusk-cruiser`) | a wide shield of a hull, crescent wings close to its sides | `models/dusk-cruiser/` |
| Dusk destroyer (`dusk-destroyer`) | a long lance with a split nose, violet light between the blades | `models/dusk-destroyer/` |
| Dusk dart (`dusk-dart`) | a small pod between two crescent blades | `models/dusk-dart/` |

Its violet light is the faction's own and stays violet in every team; the team colour is in the dot highlights. The silver edges are
made neutral so they do not take it (`finish.mjs --maps --violet`). Choices made while building, for Phex to confirm: the name (the
look's working name), the weapons, the violet that stays.

**Orb** (2026-12-23) is a seventh faction: whole grey spheres of large plates with a narrow belt round the middle, a nearly black
underside and a bundle of long rods behind, one length painted rust red. Phex, with a picture of grey sphere ships and ring-shaped
escorts: "can make something out of those?"; the first draft strayed ("not even remotely close"), the second stays close to that
picture in its basic shapes ([orb-look.jpg](mocks/ships/orb-look.jpg)). Then "you can combine it with the geode from the previous
draft" (a ball broken open with a lit city inside), and to the nine finished ships: "all fine". The picture went into no model.

| Ship | Look | Files |
| --- | --- | --- |
| Orb mothership (`orb-mothership`) | the ball broken open at the bow, a lit city on a deck at belt height | `models/orb-mothership/` |
| Orb cruiser (`orb-cruiser`) | the whole, closed ball | `models/orb-cruiser/` |
| Orb destroyer (`orb-destroyer`) | a small ball behind a long gun of rods that runs through a ring | `models/orb-destroyer/` |
| Orb dart (`orb-dart`) | an open upright ring with a beam through it, the rods behind | `models/orb-dart/` |

Its shapes are in `src/ships/parts/shapes.js`, and the [Ship designer](ship-designer.md) builds new ships from the same pieces.

These are the first ships built by code: `node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models` makes all nine
again, with their colour, relief and metal textures ([model-kit.md](model-kit.md)). A ball stays round, rods stay straight, and a ship
is 1 to 2.5 MB. Their only light (city streets, engine floors, a few lamps) is the team colour. Never a round dish or circle on a
ball: it looks like a known film ship. Choices made while building, for Phex to confirm: the name, the weapons, the six designs
beyond the picture.

**Aexes** (2026-12-23) is an eighth faction: glossy red armour with jagged black war paint, bare steel cutting edges and dark machinery
between the plates. Phex, with two pictures of red war-painted ships: "good starting point for another sample". Only the mood comes from
them; the shapes are our own, made from words, and the pictures went into no model. Phex picked the double axe out of four looks, found
them "a bit stall and cheap though", and said to the second round "those are good now" ([aexes-look.jpg](mocks/ships/aexes-look.jpg)),
then "Yes, make the fleet". The name is Phex's: "Aexes is their name".

| Ship | Look | Files |
| --- | --- | --- |
| Aexes mothership (`aexes-mothership`, drawn as "Warlord") | an iron citadel with two horns behind a long painted ram | `models/aexes-mothership/` |
| Aexes cruiser (`aexes-cruiser`, "Cleaver") | a double axe: two crescent blades on a long thin hull | `models/aexes-cruiser/` |
| Aexes destroyer (`aexes-destroyer`, "Reaver") | a sabre of bare steel under a scaled red back | `models/aexes-destroyer/` |
| Aexes dart (`aexes-dart`, "Fang") | two flat sickle wings, two big engines | `models/aexes-dart/` |

The red stays red in every team; the team colour is in the engines and the dot highlights, and the steel is made neutral so it does not
take it (`finish.mjs --maps --crimson`). Choices made while building, for Phex to confirm: the weapons, the red that stays.

**Reef** (2026-12-23) is the Alien ships in a second look, as sea creatures: plates of dark pewter with a violet and teal sheen,
mother-of-pearl, and aqua lights. Phex, with a picture of a sea-creature fleet: "those as variant of our existing ones"; that "our
existing ones" are the Alien ships is how it was read while building. To the first six: "arent it 9?", so it has all nine. Only the
idea comes from the picture; the shapes are our own, made from words, and the picture went into no model
([reef-look.jpg](mocks/ships/reef-look.jpg)).

| Ship | Look | Files |
| --- | --- | --- |
| Reef mothership (`reef-mothership`) | a jellyfish: a bell of coloured glass over a hanging city, six arms round it | `models/reef-mothership/` |
| Reef cruiser (`reef-cruiser`) | a spiral shell with a gun deck for a bow | `models/reef-cruiser/` |
| Reef destroyer (`reef-destroyer`) | a squid, its arms closed round the lance | `models/reef-destroyer/` |
| Reef dart (`reef-dart`) | a ray in metal | `models/reef-dart/` |

The aqua lights are in the team colour; the plates, the pearl and the glass keep their own (`finish.mjs --maps --skin`). Choices made
while building, for Phex to confirm: a fleet with a tab of its own beside the Alien one, the weapons. The name was one too; Phex: "name ok".

**Regal** (2026-12-23) is a faction of its own: pearl-white armour plates edged in polished gold, with black slots between them. Phex, with a
picture of a white and gold spired fleet: "got to be able to make something out of that too?" Only the mood comes from it; the shapes are
our own, and the picture went into no model. Phex said to the first four looks "dont like those", to the second round yes as one fleet
([regal-look.jpg](mocks/ships/regal-look.jpg)), and to the first 3D "fear they are too low quality". So every model has its picture laid back on
([model-kit.md](model-kit.md), "Laying the picture back on"), and the ships whose first picture gave a melted or lopsided model got a new one.

| Ship | Look | Files |
| --- | --- | --- |
| Regal mothership (`regal-mothership`, drawn as "Crown") | a broad split-nosed hull, a golden wheel in each side, white towers on its back | `models/regal-mothership/` |
| Regal cruiser (`regal-cruiser`, "Lance") | a flat armoured arrowhead with two golden points and two upright horns | `models/regal-cruiser/` |
| Regal destroyer (`regal-destroyer`, "Glaive") | two long blades forward, golden fins on the back | `models/regal-destroyer/` |
| Regal dart (`regal-dart`, "Seraph") | a needle nose, one pair of crescent wings | `models/regal-dart/` |

The gold is real metal (it mirrors the page's surroundings) and stays gold in every team, as the white stays white; the team colour is in
the engines and the dot highlights. Choices made while building, for Phex to confirm: the name, the weapons, the blue crystals that stay blue. Each has a full model too (`models-full/ships/regal-*.glb`, 700 000 faces, 4K).

**Relic** (2026-12-23) is a faction of its own: ancient bronze machines whose thick armour shells stand open round dark machinery and round
lenses of light. Phex, with a picture of dark bronze ships: "any idea to those?". Only the mood comes from it; the shapes are our own, made
from words, and the picture went into no model. Phex picked the open shells ("Seed") out of four looks, called the first model
"general low quality", and after a redrawn one with plates and engraved lines said "Yes, make the fleet" and "Yes, as 'Relic'"
([relic-fleet.jpg](mocks/ships/relic-fleet.jpg)).

| Ship | Look | Files |
| --- | --- | --- |
| Relic mothership (`relic-mothership`) | a long split hull with a row of lenses down the middle, a stepped citadel behind | `models/relic-mothership/` |
| Relic cruiser (`relic-cruiser`) | a wide oval shield in two halves, a dark trench between them | `models/relic-cruiser/` |
| Relic destroyer (`relic-destroyer`) | two barrels in a pod of straight shells | `models/relic-destroyer/` |
| Relic dart (`relic-dart`) | a small pod between two cupped shells, one big eye | `models/relic-dart/` |

Its light is the team's: lenses, engines and the row of small lamps along the edge take the team colour, the bronze stays. The
generator tears a light that lies behind something, so `tools/model-kit/relic.mjs` builds the lamps as shapes of their own
([model-kit.md](model-kit.md)). Choices made while building, for Phex to confirm: the weapons. Each has a full model too (`models-full/ships/relic-*.glb`, 700 000 faces, 4K).

**What metal mirrors.** Metal has no look of its own, it shows what is round it. In the page's plain grey room the bronze looked brown, like
wood (Phex, asked whether to make it shinier: "do it"), so the Relic ships mirror a photo studio instead: long strips of light on a dark
ground (`src/ships/studio.js`). `SHINE` in `src/ships/ships.js` says which fleets do and how strongly; the others keep the room. The
strips and the strength (1.6) are choices made while building. A page that shows a fleet of polished metal does the same.

The Rim set (2026-12-22): working ships and pirates, the first ones made with
Sogni instead of Tripo. Phex: "can you try creating a 3D model there? for some
more ships", and after the first one, "ok, do them".

| Ship | What | Files |
| --- | --- | --- |
| Hauler (`hauler`) | the cargo ship of the supply convoys: four containers on a spine | `models/hauler/` |
| Mining ship (`miner`) | two drill arms and an open hopper full of ore | `models/miner/` |
| Pirate raider (`raider`) | rust-red patched hull, a spike and blades for a nose | `models/raider/` |

Choices made while building, for Phex to confirm: the set's name and its tab, the
names, the weapons (hauler ward, mining ship lance, raider darts).

The flagships (2026-12-22): the five that lead a fleet in Last Man Standing
(`FLAGS` in `games/lms/rules.js`; an entry's `flag` says which, its `look` whose), made
with Sogni, in four looks. Phex: "and flagships we need too or?". Their shapes follow the
game's own flagship hulls ([mocks/lms/flagships.jpg](mocks/lms/flagships.jpg)).

| Flagship | Look | Files |
| --- | --- | --- |
| Shifter (`flag-shift`) | a smooth egg-shaped hull, half graphite, half violet | `models/flag-shift/` |
| Piercer (`flag-pierce`) | a needle with a white steel tip | `models/flag-pierce/` |
| Bulwark (`flag-guard`) | a wide armoured shield of a hull with a dome | `models/flag-guard/` |
| Jammer (`flag-jam`) | a radar dish as big as its bow, a tall mast | `models/flag-jam/` |
| Burster (`flag-burst`) | a glowing amber core, spikes all round | `models/flag-burst/` |

Choices made while building, for Phex to confirm: a tab of their own ("Flags": the whole word does not fit a phone on its side), and the weapon
each fires in Battle (Shifter and Burster darts, Piercer lance, Bulwark and Jammer
ward): in the game a flagship changes how its fleet fights and has no weapon of its own.

The alien and dice ones (Phex: "do them") were made from the picture of a ship of the
same faction, redrawn with Qwen Image Edit, so the materials match; two dice ones
(Jammer, Burster) came out better from words alone.

| Flagship | Alien (`alien-<id>`) | Dice (`dice-<id>`) |
| --- | --- | --- |
| Shifter (`shift`) | pearl below, plum above, a violet seam | ivory above, violet stone below, an amber seam |
| Piercer (`pierce`) | a swordfish with a bone lance | a steel spike on a spine of cubes |
| Bulwark (`guard`) | a dome of six-sided shell plates | rows of ivory shield plates round a D12 and its spine |
| Jammer (`jam`) | a manta with a bowl on its back | a gold dish and mast on an ivory hull |
| Burster (`burst`) | an amber core under thorns | a D12 core full of light, gold spikes |

The Gravity ones (`gravity-<id>`), from the picture of the Gravity cruiser:

| Flagship | Gravity |
| --- | --- |
| Shifter | violet below, dark green above, a light blue seam |
| Piercer | a white steel spike as long as the ship behind it |
| Bulwark | a shell of thick curved plates over the hull, light between them |
| Jammer | a bowl of dark ribs with a blue eye |
| Burster | a cracked glowing core, dark spikes, a dagger bow |

The Thorn ones (`thorn-<id>`), from words like the rest of that fleet, their light added with Qwen Image Edit:

| Flagship | Thorn |
| --- | --- |
| Shifter | a closed ribbed shell, a red seam all round, open at the stern |
| Piercer | a twisted bone-white tusk as long as the ship behind it |
| Bulwark | two broad ribbed shell plates over the whole ship, light between them |
| Jammer | four cupped petals round a red ball on a flat ribbed hull |
| Burster | a red core held in black claws that close into a beak |

The Dusk ones (`dusk-<id>`), from words like the rest of that fleet:

| Flagship | Dusk |
| --- | --- |
| Shifter | a ring hull, violet light on its inside |
| Piercer | one long blade with a violet seam, four short blades at the stern |
| Bulwark | layers of curved plates with silver edges, two blunt wings in front |
| Jammer | horns round a violet orb on its back |
| Burster | four claws round a violet ball under the nose |

The Orb ones (`orb-<id>`), built by code like the rest of that fleet:

| Flagship | Orb |
| --- | --- |
| Shifter | two crossed rings round a small ball |
| Piercer | one long steel spike through a small ball |
| Bulwark | the ball under a second skin of thick curved plates |
| Jammer | half a ball, open to the front like a bowl, a sender on a mast in it |
| Burster | the ball blown into eight pieces round a burning core |

The Aexes ones (`aexes-<id>`), from words like the rest of that fleet:

| Flagship | Aexes |
| --- | --- |
| Shifter | a slim hull through a flat ring of axe blades |
| Piercer | a steel drill in front of a stout red hull, two engine pods |
| Bulwark | layers of thick red shield plates over the whole ship |
| Jammer | a war drum on its back: a round dark dish with a red middle, horns round it |
| Burster | a spiked mace: a round armoured head on a dark shaft |

The Reef ones (`reef-<id>`), from words like the rest of that fleet:

| Flagship | Reef |
| --- | --- |
| Shifter | a cowrie, dark above, mother-of-pearl below, a lit seam between |
| Piercer | a narwhal with a twisted lance of mother-of-pearl |
| Bulwark | a trilobite, rows of shell plates behind a shield |
| Jammer | a scallop upright on its back is the dish |
| Burster | a sea urchin, spikes round a burning core |

The Regal ones (`regal-<id>`), redrawn from the destroyer's and the dart's pictures:

| Flagship | Regal |
| --- | --- |
| Shifter | a flat ring round a blue crystal disc, two crescents round the ring |
| Piercer | one long spear with a golden rail in a slot along its top, four crescent blades at the stern |
| Bulwark | layered shield plates with golden rims, two blunt crescents forward |
| Jammer | a golden sphere on its back between two curved blades |
| Burster | a claw of two long blades round a blue sphere |

The Relic ones (`relic-<id>`), from words like the rest of that fleet:

| Flagship | Relic |
| --- | --- |
| Shifter | a long spearhead through a broken ring |
| Piercer | a slim split hull, a beam of light in the trench on its back |
| Bulwark | a dome of stacked shells with a lens in the bow |
| Jammer | a ball of dark glass with light running through it, held by four claws |
| Burster | four open shells round a chain of three lenses |

In the parade each look flies past on its own. The game's
ships are light versions of these models in 3D
([lms/model-ships.md](lms/model-ships.md)).

### Made with Sogni

The tools and the steps for a new one: [model-kit.md](model-kit.md). How the first ones were made:

1. **One picture**, three-quarter from above, nose to the lower left, no flames
   (they would become part of the model), the engines closed in front: Z-Image
   Turbo, put right with Qwen Image Edit 2511.
2. **Model** with Pixal3D from that one picture (`pixal3d_int8_i23d`, shape
   resolution 1536, 300 000 faces, 2K texture). Four views, themselves made from
   the picture, gave a worse model.
3. **Put right**: Pixal3D leaves the model lying at the picture's camera angle, so
   it is levelled by its mirror plane, nose to +z (`turn: 0`). Only the colour
   texture is kept, brightened; a glowing disc goes into each engine nozzle (the
   picture shows none).
4. **Clean mesh** for the highlights: the same mesh cut down to about 20 000 faces.

## Shared loading

`src/ships/load-ship.js` (`loadShip`, `loadModel` for things that are not ships ([builds.md](builds.md)), `dotsMaterial`, `teamPaint`, `teamShip`)
loads a ship with its highlights for any page, and paints a copy of it in a
team colour: the ships page and the story scene ([story-scene.md](story-scene.md)),
where one ship is cloned for each flight. The loader turns every model so its
nose (the pointed end) points along +z: Phex, "i think the ships need to be
turned to face the boss". The models' own "front" was their tail (the back
view shows the engines), so before this every ship flew tail first; the
ships test checks that each model is narrower at the front than at the back.
Ships made from one three-quarter picture lie another way: an entry's `turn`
(radians about up) says how far its model turns, and `front` says what the
ships test checks there: `narrow` (a pointed nose), `wide` (a jaw or prongs
ahead of a thin tail: it checks the front is the wider end) or `round` (a
mothership: about as wide at both ends).

## Tests

`tests/test-ships-full.html`: the full models, their key and the zoom.

`tests/test-ships-view.html`: the page on the engine: the graphics memory taken and given back, polished metal looks the same after it, Battle and Play all wait; fewer pixels on a slow phone.

`tests/test-ships-fleets.html`, `-fleets-2`, `-fleets-3` and `tests/test-ships-flagships.html`, `-flagships-2`, `-flagships-3` (Resources group;
checks in `tests/ships-each.js`, which shares the ships out evenly: a new fleet needs no change there; when a page comes near its limit, raise `PARTS`
and add a page), with simulated touches, for every ship in the list: it loads with its texture and its highlights, is drawn
frame after frame, turns by itself, Turn stops and starts that, a drag turns
it, Highlights hides and shows the dots.
