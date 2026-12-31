# The System designer

`games/system-designer.html`, on the start page under Resources. One star system of Last Man Standing's galaxy, opened as the game makes
it, to look at, change and extend: the star, planets, moons, belts, what there is to gather, lairs, special places, and the stories.
It changes no system a player sees: the game does not read its files, but for a sky that is put in by hand ("The space behind it").

It is one of the three tools of the coming studio ([studio.md](studio.md)). **Phex** (2026-12-27): "the other tools can start too or?", and
the idea, on a call: AI makes, people cross-check, adjust and extend, and give it a human flavour. For a PC or a tablet first, still
usable on a phone. What is not in quotes is a **choice** made while building.

`?system=<number>` opens one (0 to 507, or an added one of a galaxy file), `?galaxy=<seed>` another galaxy; without them it is a team's home system in the players' galaxy.

## What is there

It is a workshop ([ui-patterns.md](ui-patterns.md)): the system has the whole screen, five discs stand below, Menu and Undo in the corners.

In the [studio](studio.md#a-star-system-in-it) it has the studio's toolbars instead (`?in=studio`, `games/studio/system.js`).

| View | What you do |
| --- | --- |
| The ring | Tap anything. **A planet**: Size, Way (how far Out, where Round, how long a Time, Other way), Look, Ring, Moon, Story, Remove. **The star**: Kind, Size, Story. **A belt**: Kind, Way, Shape, Rocks, Story, Remove. **The comet**: Kind, Size, Way, Story. A moon and a thing have the ones that fit; a thing has **Swap**. **The sky**: Kind, Colour, Clouds, Dust, Another. "How much" is a dial of dots |
| Drag | What is in hand goes where the finger goes: a planet onto another way round, a thing onto a planet, a moon, the comet, into the main belt or into the open. The comet takes its way along. Close up, a belt pulled at its edge gets wider or narrower |
| Add | A shelf: Worlds, Space (moon, seven belts, haze), Sky (ten kinds and "Only stars"), Mines, Lairs, Places. Tap one and it goes where such a thing belongs and is free, or lift it off and drag it over |
| All | A card for the star, every planet, belt and thing in the open. Violet cards came from an AI and nobody has looked at them |
| Check | What is wrong (coral) and what to look at, worst first; tap a line to go there, **Fix** moves it to the nearest free place |
| The picture | Moved like the battle simulator's: see below |
| Whole, Time | The whole system again; stand still, or run 60 or 600 times as fast as the game |
| Menu | Find a system by name or number, or tap it on the galaxy; Save, Open, Copy, Reset, Ask AI |

- The sentence above the discs says what the thing in hand is, or, in coral, what is wrong with it while you drag.
- A changed system stays on the device. Reset makes it the game's again, Undo takes a step (80 of them, also over other systems).
- With a keyboard: arrows move what is in hand, Delete removes it, Esc lets go, Ctrl+Z undoes.

## Moving over it

**Phex** (2026-12-28): "same map navigation as in battlesim (maps like)". One finger moves the picture, and the spot stays under it. Two fingers zoom to the
spot between them; turned (past 9 degrees) they turn it, both up or down tilt it. Two taps fly there. Mouse: the wheel zooms to the pointer, the right button
or Shift turns and tilts. It is `createMapView` of the engine ([engine.md](engine.md), "Moving over a map"); what is in hand still follows the finger.

## Planets and suns

**Phex** (2026-12-28): "think we need to upgrade the planets and suns to the style as in the others. realistic base + tron inspired dot style". Of three looks
([mocks/systems/planets-suns.jpg](mocks/systems/planets-suns.jpg)) Phex picked **B**: real worlds, built out of dots.

- Each look is a world of its own: Green has land, sea, clouds and ice at its poles, Ice has cracks, Lava glows in the dark, Desert and Rose have craters, the Storm giant and
  the Violet world have bands, Pale rock is bare. Moons are the same. All of the surface is dots in rows; rings are dots in lanes.
- A star's light is dots that get smaller further out. The pulsar has two beams, the black hole a disc of dots that is faster inside.
- **Choices**: the star lights them, but a night side is never black, since you must see what it is; a hole is drawn at 0.7 of its size to leave room for its disc.
- The pictures on the shelf and the cards are the same worlds (`space.portrait`).
- The Galaxy designer has these worlds in its own styles, and some looks are another kind there (Lava world is rust, Ice world a giant).

## Belts and the comet

**Phex** (2026-12-28): "nicer belts", "can you make me nicer and multiple belt object designs and add functionality to shape a belt?" and "the asteroid
also needs a rework and options". The last is read as the one body on a long way of its own, which the game calls the comet; the kinds, names and numbers are **choices**.

| | Kinds | Shaped by |
| --- | --- | --- |
| Belt | Stone, Ice, Iron, Crystal, Ember (glowing cracks), Wreck (pieces of hull, some lamps still burn), Dust | **Shape**: Width, Height, Gaps, Gap (how large), Lean and Toward. **Rocks**: Amount, Size, Bunches |
| Comet | Ice, Fire, Green, Broken (four pieces); Asteroid of stone, iron or crystal: hardly a tail | **Size**: Size, Tail. **Way**: Out, Egg (how long and narrow), Turn, Round, Time, Other way |

- A belt is large rocks where the game has them, smaller ones between, dust in lanes and a haze, all lit by the star, with dots on them like the planets. The large ones are drawn at about half
  the game's size, so that they are single rocks and not a wall.
- The main belt lies flat and has at least one gap, or no fleet gets through (the check says so).
- The comet has two tails, as real ones: gas straight away from the star, dust that stays behind and bends. Near the star they are longer.
- The systems the game makes have all of these kinds too, each by its star and place ([lms/star-system.md](lms/star-system.md#what-a-belt-is-made-of)), and open here with them. Their main belts have ten shapes ([lms/star-system.md](lms/star-system.md#the-shape-of-a-belt)), kept in a file as the belt's `shape` and `seed`; there is no tool to pick one yet, and Gaps does nothing to them. How else a belt or comet is *formed* (width, tail ...) is only here.
- Of a main belt's large rocks there are never fewer than of stone, whatever it is made of: in the game they are walls.

## The space behind it

**Phex** (2026-12-30): "can we experiment a bit with background coloring (obviously also in the system designer)", "textures. something worth a space game", "or star dust clouds"; of five
shown: "All 5 and more to be designed. A system obviously keeps its assigned one"; "the system designer needs to be able to design those too clearly". The kinds, names and
numbers are **choices** ([picture](mocks/systems/skies.jpg), [the game's side](lms/star-system.md#the-space-behind-it)).

- **Kinds**: Star dust, Nebula, Star river, Veil, Dot clouds, Pillars, Curtains, Shells, Star cluster, Far galaxies, and Only stars. Pick one on the shelf's Sky tab.
- **Its ring** (tap its card in All, or pick one): **Colour**: Colour, Second, Strength; they follow the star until set. **Clouds**: Size, Amount, Dark (dust that hides them), Swirl, Turn. **Dust**: Grain, Stars, Dots
  (any sky can be made of dots). **Another** draws the same kind with other clouds.
- It is painted on a dome round the system, a coarse picture at once and a fine one over the next half second. The game's map is flat: kind, colours and form are the same there, the clouds lie differently.
- What was the Nebula tile, the coloured fog among the planets, is called **Haze** now; the file still says `nebula`.
- **To the players**: `node tools/studio/put-sky.mjs <file>` writes a saved system's sky, and nothing else of it, into `games/lms/own-skies.js`; `--out <file>` gives the system the game's own again.
- **A new kind**: its shape in `src/engine/space.js` (`SPACES`, `space()`), its name and strength in `games/lms/system-looks.js`. It must not go into `MIX` there: that would give systems another sky than the one they have.

## Out of a shaped galaxy

**Phex** (2026-12-28): "i hope the tools can also load the files". So a system can come out of a galaxy that was shaped in the
[Galaxy designer](galaxy-designer.md), with the names, stars, stories and added systems it has there:

- **Open** takes a galaxy's file as well as a system's. Its systems are then in the Menu, the added ones first; one tile there closes the galaxy again.
- In the Galaxy designer, **Inside** on a system's ring opens that system here (`?from=galaxy`: it reads the galaxy as it is kept on this device).

The galaxy stays until it is closed, also after a reload. An added system is known by its own seed, as its number can move when another one is taken
away: it is kept under it, and its file has `base.systemSeed`. Such a file opens only together with its galaxy, and says so.

## The check

| Wrong | To look at |
| --- | --- |
| A planet through the star, the main belt, another planet, or off the map | Through the star's corona or a loose belt; moons and rings that touch in passing |
| A planet faster than the slowest fleet; a moon inside its planet | Things among the rocks of a belt |
| A main belt without a gap; the comet through the star or off the map | |
| No ore or no energy | No ice or no gas |
| Crystal or antimatter where the zone has none | More of it than the zone's rule gives |
| Two monsters at one body; monsters or a haven in a calm system | More than one special place |
| Two planets of one name | No story; things from the AI nobody has looked at |

It is `checkSystem` in `games/lms/system-design.js` and runs in Node too: `node tools/studio/check-system.mjs <file>`. The systems the game makes have nothing wrong since 2026-12-28 (**Phex**: "yes fix systems"; [lms/galaxy.md](lms/galaxy.md)), only things to look at.

## Working with an AI

**Ask AI** makes one text: what is wanted (your words), the rules above, the zone, the system and what the check found. Copy it into any AI chat, and
paste the answer back. Nothing is sent by the page, and no paid AI is called. The answer can have words round it; what can't be is left out.
What it changed is violet until a person changes it or taps **Fine** on its ring. One Undo takes the whole answer back.

## The file

`pointella-system`, as in [studio.md](studio.md), with `base: { galaxy, seed, layout, system }`. It holds the **whole system**, not only the changes,
so it stays the same when the game's generator changes.

- `star { kind, size }`, `nebula`, `comet`, `planets` with their `moons`, `belts` (the first is the main belt), `things` (what, and `on` which body, in the `belt` or in the `open`), `stories` for the star and the comet.
- `sky { kind, seed, ... }`: with `hue`, `hue2` and its form (`SKY_FORM`: `much`, `size`, `full`, `dark`, `swirl`, `turn`, `grain`, `stars`, `dots`) only where they differ from the usual; `skyForm` gives all of them. A file without it has the game's own.
- Ways (`orb`) are shares of the map's edge, places (`at`) shares of a round, times (`lap`) minutes, backwards below zero; sizes are the game's units.
- The system file has the last word on its star and special place; name, place in the galaxy, lanes and zone belong to the galaxy's file.
- A belt's `kind` and form (`BELT_FORM`: `wide`, `full`, `size`, `high`, `clump`, `gaps`, `gap`, `lean`, `to`) and the comet's (`COMET_FORM`: `size`, `tail`, `a`, `e`, `lap`) are in it only where they differ from the game's own; `beltOf` and `cometOf` give all of them.
- `tidySystem` leaves out what can't be: at most 9 planets, 4 moons each, 4 belts, 60 things.
- Not in it: monsters and loose finds that roam in the open, which the game strews by itself.

## How it works

- `systemFrom` asks the game's own rules for the system and reads what is there, so it can't drift from the game. `placesAt` says where everything stands at a time; the test compares it with the game, also a day later.
- `games/lms/system-space.js` draws it in six draw calls: planets and stars (`src/engine/worlds.js`, [engine.md](engine.md), "Worlds"), large rocks, small rocks and the comet's core as instanced meshes shaped and dotted in the shader, the comet's tails, and everything else as points moved on the graphics card. Small things are drawn larger from afar.

## Not in it yet

- The way into the game. A galaxy's file does not yet say by itself which system file belongs to a system (`inside`).
- Pictures of a place, its people and longer tales.

Test: `tests/test-system-designer.html`; the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
