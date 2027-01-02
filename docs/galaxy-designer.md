# The Galaxy designer

`games/galaxy-designer.html`, on the start page under Resources. A tool for Phex and Claude to look at the whole galaxy of
[Last Man Standing](lms/galaxy.md), adjust it and extend it: systems, arms, regions, lanes, names and stories. The first of the three
[studio tools](studio.md) for the world. It is a workshop ([ui-patterns.md](ui-patterns.md)).

**It does not change the players' galaxy.** The game and its server build theirs from the seed as before. A shaped galaxy is a file, and it
goes into the game only with Phex's word.

What Phex said about the studio, on a call (2026-12-27, ideas, not orders): people "cross check, adjust, and extend what AI created, shape
the galaxy, give it a human flavor"; linting belongs in it; a PC or a tablet first, a phone to some extent. What is not in quotes is a
**choice** made while building.

## What is there

The galaxy has the whole screen, in 3D, in one of four styles (below). One finger moves it, two zoom, turn and tilt it (on a computer the
wheel, and the right mouse button). Come close and every system shows its planets, belts and clouds as the game builds them.

| View | What you do |
| --- | --- |
| A system's ring | Tap a system. **Look**: its star, what is inside, a special place. **Lanes**: tap another system to join the two or cut the lane. **Grow**: draw a line, and new systems come along it, a lane from one to the next. **Side**: home side or gate side of its island. **Story**: its name and what happened there. **Inside**: opens it in the [System designer](system-designer.md), out of this galaxy. **Take away** (a new one) or **As it was** (a generated one). Drag the system to move it |
| Regions | From above, a card for each of the 13: four islands, four wilds, four battle zones, the core. A card's ring: **Turn**, **Size**, **Story**, **Ideas**, **As it was**; drag the region to move it with all its systems |
| A thing in the void | Tap a cloud, a comet, a dark hole. **Size**, **Turn** and **Colour** on a dial of dots, **Story**: its name and what it is, **Take away**. Drag it to move it |
| Add | Stars, insides, special places and what goes in the **void**, as pictures. Lift one off and let go: on free ground it is a new system with a lane to the nearest, on a system it changes that one. A thing for the void lies where it is let go, and is no system |
| All four | On (as it starts): what you change goes on all four sides, turned, so every team has the same. Names and stories always belong to one place |
| Check | What would break the game (coral) and what someone should look at (amber). Tap one and the map goes there |
| Menu | The four styles, eight galaxies to start from (the players have Galaxy 1), Save, Open, Copy, the galaxy's own story, Ideas, Reset |

A mint dot marks a changed system, a mint ring a new one, mint lanes are new. What you change stays on the device; Undo takes a step.

## Four styles

Phex, 2026-12-28: "i also would like to have some different styles with real nice "realistic" rendered systems". They are in the menu, and
`?style=dots`, `real`, `neon` or `tact` opens one. The device keeps the choice; it is a way to look, so it is not in the galaxy's file (**choice**).

| Style | |
| --- | --- |
| **Dots** | The game's map, as it starts |
| **Realistic** | A sky of gas and thousands of stars, clouds with light in them, and up close suns with a surface that moves, planets with land, sea, ice, storms or lava, lit by their own sun, rings with shadows, moons, rocks, black holes with a disc |
| **Neon** | Took Painted's place. Phex, 2026-12-28: "think on a Tron style realistic mix instead of painted", with the look of the station's new inside ([interior-designer.md](interior-designer.md)): the realistic worlds in black glass, a skin of dots, lines of light along their coasts and bands, rings and ways as strips of light with a spark running along, gas in dots, over a dark floor that mirrors it all. The name is a **choice** |
| **Tactical** | The galaxy in sectors, for looking at who lies where (below) |

- The suns and planets are where the game puts them (`systemPlan`), so a system looks the same in every style. Only the 44 nearest are drawn that way.
- They are balls worked out in the shader on flat squares, in one draw call. No models and no picture files are loaded.
- The floor of Neon sinks as you go up, so the mirrored picture stays close. The mirroring is every star, sun and planet drawn once more below it, dimmed.
- The sky is painted once into a cube and then costs a single picture (12 MB on the graphics card); it is painted anew when the graphics memory was lost.
- In all styles the stars stay readable in the whole view, which is tested: this is a tool first.

## Tactical

Phex, 2026-12-28, with a picture of a round map cut into glowing sectors: "i also need a tactical map style. something like this but in our style. full
galaxy and island view. factored in the galaxy map like we do now in the interior".

- **The whole galaxy**: a slab of black glass with dots for each of the 17 regions, its border a line of light in the team's colour (a [fair](lms/fairs.md): coloured lights). A battle zone has the
  stripes of both teams beside it, the core is amber. On it stand its letter (as in a [system's number](lms/coordinates.md)), how many systems it has, and a
  dot for each special place. The stars and lanes stay, dimmed.
- **One region** (Phex's island view): tap it and the map goes in, the rest steps back. It is cut into sectors of its own, A to G on an island (three inside, four round them), five in the core and
  a battle zone, three in the wilds. A tap on a sector says what is in it; a tap on a system brings its tools, as in every style.
- **Each system's own ground**: Phex, 2026-12-28: "is it also possible to see each system in a territory (finer dotted line)?" Inside its sector a system has all that is nearer to it than to its
  neighbours, with a fine dotted border. In the global view they are fainter, and on a phone the dots run together into fine lines. Phex chose that from pictures with and without: "i like the middle one".
- **The small map** at the top right works like the deck plan of the [Interior designer](interior-designer.md): tap a region to go there, the one you are in to come
  back out. **Whole** and zooming far out do that too. It goes away while a ring is open.
- **Grid** in the bar switches it without the menu (Phex: "toggling view also needs to possible in the galaxy shaping tool"): sectors and every system's border, sectors only, no sectors (the style
  you had before), and round again. The game's galaxy map is this map too, with the same key ([lms/galaxy.md](lms/galaxy.md), "The tactical map").
- The sectors follow from where the systems are, so a system that is moved, added or taken away moves the borders. They are no part of the file and no rule of the game.
- **Choices**: the letters, how many sectors, that the void's things and gas are left out here, and that no numbers of who holds what are shown: the tool has no running game to take them from.

How it is cut (`games/lms/galaxy-sectors.js`): like a dartboard, rings and spokes round the middle, each piece to the nearest system's region, so borders are arcs and rays with
steps. The pieces are one small picture; the shader (`games/galaxy-designer/tactical.js`) finds the nearest border for each point, sharp from any height, in one draw call a board.

## The void and the background

Phex, 2026-12-28: "its lacking elements to fill the void and the background". Behind the galaxy are far stars, mist and 90 distant galaxies; under it
drift more stars. Between the systems lie eight kinds of **things**: gas cloud, burst star, star cluster, rock field, great comet, lone giant, dark
hole, broken ring. A galaxy starts with 18, placed by its seed in the widest gaps. They are scenery (**choice**): no system, no lane, nothing the check
counts, and **All four** leaves them alone, so the void need not look the same on every side.

## Ideas from Claude

The page calls no AI and costs nothing: it works with any Claude one has. **Copy for Claude** copies the wish typed in, our rules, the galaxy as it
stands (or the region in hand, with every system in it) and how to answer. **Paste answer** reads what comes back. Each idea is shown on
the map, one at a time, before it is in the galaxy: **Take it** or **Leave it**. One that can't be done says why. What was taken is marked
`by: 'ai'` in the file until a person changes it.

## What the check knows

`checkGalaxy` in `games/lms/galaxy-shape.js`. Wrong: a system nobody can reach; a lane that makes a hole in a wall ([the walls](lms/galaxy.md):
between two islands, into the core past the landings, out of an island from its safe side, into another team's wilds); a team with another way to the
Heart or a battle zone than the rest; a name that is there twice. To look at: teams with more systems or special places, a way that got shorter,
systems too close to tap apart, very long lanes, more than 7 lanes, a pirate haven where no pirates come, systems outside the edge. The generated galaxies come out clean.

For Claude, the same without the page: `node tools/studio/check-galaxy.mjs <file>`, with `--brief [region]` for the words above and
`--ideas <answer>` to try an answer, and `--take <answer>` to put it into the file, or into a new one.

In the [studio](studio.md#the-galaxy-in-it) this tool has the studio's toolbars instead of its own keys (`?in=studio`, `games/studio/galaxy.js`).

## The file

A [studio file](studio.md), kind `pointella-galaxy`, `base: { seed, layout }`. Under `galaxy` stand only the changes against
`buildGalaxy(seed)`:

| Key | |
| --- | --- |
| `systems` | By number: `at`, `name`, `star`, `layout`, `special`, `zone`, `story`, `inside` (the `id` of a `pointella-system` file), `by` |
| `added` | New systems, numbers from 540 on, each with `at`, `zone`, `arm` or `front`, `name`, `star`, `layout`, `special` and its own `seed`. `four` and `q` tie the same one on each side together |
| `lanes` | `add` and `cut`, pairs of numbers |
| `void` | What lies between the systems, the whole list: `kind`, `at`, `size`, `turn`, `tint`, `seed`, `name`, `story`, `by`. Without it the 18 of the seed are there; the first change writes the list down. At most 80 |
| `regions` | `island0` to `3`, `wild0` to `3`, `front0` to `3`, `fair0` to `3`, `core`: `move`, `turn`, `size`, `name`, `story` |

- `at` is a place in the generated frame; the region's move, turn and size come on top.
- A generated system can't be taken away: the players' records hang on its number. A new one can; the numbers after it move up, so its `seed` is what tells it for good.
- `shapeGalaxy(base, shape)` gives a galaxy of the same form as `buildGalaxy`: sector numbers, walls and system plans take it as it is (tested).
- A file from `LAYOUT` 6 opens as today's (`carryShape`: its own new systems go on after today's last). One from an older `LAYOUT` is refused: the numbers mean other systems there.
- A fair's systems keep their zone and stay calm.

Code: `games/lms/galaxy-shape.js` and `galaxy-void.js` (no DOM), `games/galaxy-designer/scene.js` (stars, lanes, marks), `deep.js` (the styles: sky, void, suns and planets), `tactical.js` with `games/lms/galaxy-sectors.js` (the tactical map), `pictures.js` (shelf and cards).
Tests: `tests/test-galaxy-designer.html`, `tests/test-galaxy-styles.html` (styles, sectors and the void); the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
