# The System designer

`games/system-designer.html`, on the start page under Resources. One star system of Last Man Standing's galaxy, opened as the game makes
it, to look at, change and extend: the star, planets, moons, belts, what there is to gather, lairs, special places, and the stories.
It changes no system a player sees: the game does not read its files.

It is one of the three tools of the coming studio ([studio.md](studio.md)). **Phex** (2026-12-27): "the other tools can start too or?", and
the idea, on a call: AI makes, people cross-check, adjust and extend, and give it a human flavour. For a PC or a tablet first, still
usable on a phone. What is not in quotes is a **choice** made while building.

`?system=<number>` opens one (0 to 507, or an added one of a galaxy file), `?galaxy=<seed>` another galaxy; without them it is a team's home system in the players' galaxy.

## What is there

It is a workshop ([ui-patterns.md](ui-patterns.md)): the system has the whole screen, five discs stand below, Menu and Undo in the corners.

| View | What you do |
| --- | --- |
| The ring | Tap anything. **A planet**: Size, Way (how far Out, where Round, how long a Time, Other way), Look, Ring, Moon, Story, Remove. **The star**: Kind, Size, Story. A moon, a belt and a thing have the ones that fit; a thing has **Swap**. "How much" is a dial of dots |
| Drag | What is in hand goes where the finger goes: a planet onto another way round, a thing onto a planet, a moon, the comet, into the main belt or into the open |
| Add | A shelf: Worlds, Space (moon, loose belt, nebula), Mines, Lairs, Places. Tap one and it goes where such a thing belongs and is free, or lift it off and drag it over |
| All | A card for the star, every planet, belt and thing in the open. Violet cards came from an AI and nobody has looked at them |
| Check | What is wrong (coral) and what to look at, worst first; tap a line to go there, **Fix** moves it to the nearest free place |
| Whole, Time | The whole system again; stand still, or run 60 or 600 times as fast as the game |
| Menu | Find a system by name or number, or tap it on the galaxy; Save, Open, Copy, Reset, Ask AI |

- The sentence above the discs says what the thing in hand is, or, in coral, what is wrong with it while you drag.
- A changed system stays on the device. Reset makes it the game's again, Undo takes a step (80 of them, also over other systems).
- With a keyboard: arrows move what is in hand, Delete removes it, Esc lets go, Ctrl+Z undoes.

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
| No ore or no energy | No ice or no gas |
| Crystal or antimatter where the zone has none | More of it than the zone's rule gives |
| Two monsters at one body; monsters or a haven in a calm system | More than one special place |
| Two planets of one name | No story; things from the AI nobody has looked at |

It is `checkSystem` in `games/lms/system-design.js` and runs in Node too. Many systems the game itself makes have findings ([gaps.md](gaps.md)).

## Working with an AI

**Ask AI** makes one text: what is wanted (your words), the rules above, the zone, the system and what the check found. Copy it into any AI chat, and
paste the answer back. Nothing is sent by the page, and no paid AI is called. The answer can have words round it; what can't be is left out.
What it changed is violet until a person changes it or taps **Fine** on its ring. One Undo takes the whole answer back.

## The file

`pointella-system`, as in [studio.md](studio.md), with `base: { galaxy, seed, layout, system }`. It holds the **whole system**, not only the changes,
so it stays the same when the game's generator changes.

- `star { kind, size }`, `nebula`, `comet`, `planets` with their `moons`, `belts` (the first is the main belt), `things` (what, and `on` which body, in the `belt` or in the `open`), `stories` for the star and the comet.
- Ways (`orb`) are shares of the map's edge, places (`at`) shares of a round, times (`lap`) minutes, backwards below zero; sizes are the game's units.
- The system file has the last word on its star and special place; name, place in the galaxy, lanes and zone belong to the galaxy's file.
- `tidySystem` leaves out what can't be: at most 9 planets, 4 moons each, 4 belts, 60 things.
- Not in it: monsters and loose finds that roam in the open, which the game strews by itself.

## How it works

- `systemFrom` asks the game's own rules for the system and reads what is there, so it can't drift from the game. `placesAt` says where everything stands at a time; the test compares it with the game, also a day later.
- `games/lms/system-space.js` draws it in three draw calls: planets as one instanced mesh with their dots in the shader, everything else as points moved on the graphics card. Small things are drawn larger from afar.

## Not in it yet

- The way into the game. A galaxy's file does not yet say by itself which system file belongs to a system (`inside`).
- Pictures of a place, its people and longer tales.

Test: `tests/test-system-designer.html`; the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
