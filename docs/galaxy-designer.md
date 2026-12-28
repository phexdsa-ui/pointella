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

The galaxy has the whole screen, in the dots of the game's map, but in 3D. One finger moves it, two zoom, turn and tilt it (on a computer the
wheel, and the right mouse button). Come close and every system shows its planets, belts and clouds as the game builds them.

| View | What you do |
| --- | --- |
| A system's ring | Tap a system. **Look**: its star, what is inside, a special place. **Lanes**: tap another system to join the two or cut the lane. **Grow**: draw a line, and new systems come along it, a lane from one to the next. **Side**: home side or gate side of its island. **Story**: its name and what happened there. **Inside**: opens it in the [System designer](system-designer.md), out of this galaxy. **Take away** (a new one) or **As it was** (a generated one). Drag the system to move it |
| Regions | From above, a card for each of the 13: four islands, four wilds, four battle zones, the core. A card's ring: **Turn**, **Size**, **Story**, **Ideas**, **As it was**; drag the region to move it with all its systems |
| New system | Stars, insides and special places as pictures. Lift one off and let go: on free ground it is a new system with a lane to the nearest, on a system it changes that one |
| All four | On (as it starts): what you change goes on all four sides, turned, so every team has the same. Names and stories always belong to one place |
| Check | What would break the game (coral) and what someone should look at (amber). Tap one and the map goes there |
| Menu | Eight galaxies to start from (the players have Galaxy 1), Save, Open, Copy, the galaxy's own story, Ideas, Reset |

A mint dot marks a changed system, a mint ring a new one, mint lanes are new. What you change stays on the device; Undo takes a step.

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
`--ideas <answer>` to try an answer.

## The file

A [studio file](studio.md), kind `pointella-galaxy`, `base: { seed, layout }`. Under `galaxy` stand only the changes against
`buildGalaxy(seed)`:

| Key | |
| --- | --- |
| `systems` | By number: `at`, `name`, `star`, `layout`, `special`, `zone`, `story`, `inside` (the `id` of a `pointella-system` file), `by` |
| `added` | New systems, numbers from 508 on, each with `at`, `zone`, `arm` or `front`, `name`, `star`, `layout`, `special` and its own `seed`. `four` and `q` tie the same one on each side together |
| `lanes` | `add` and `cut`, pairs of numbers |
| `regions` | `island0` to `3`, `wild0` to `3`, `front0` to `3`, `core`: `move`, `turn`, `size`, `name`, `story` |

- `at` is a place in the generated frame; the region's move, turn and size come on top.
- A generated system can't be taken away: the players' records hang on its number. A new one can; the numbers after it move up, so its `seed` is what tells it for good.
- `shapeGalaxy(base, shape)` gives a galaxy of the same form as `buildGalaxy`: sector numbers, walls and system plans take it as it is (tested).
- A file from an older `LAYOUT` is refused: the numbers mean other systems there.

Code: `games/lms/galaxy-shape.js` (no DOM), `games/galaxy-designer/scene.js` (the picture), `pictures.js` (shelf and cards).
Tests: `tests/test-galaxy-designer.html`; the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
