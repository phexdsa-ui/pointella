# Playfield: the ground made of dots

Phex asked for "playfield animations in Pointella style with the dot
engine": the ground of the dice table and the mini-games is a field of dots
that reacts to what happens on it. It is decoration only: it never moves a
game object, and it sleeps when nothing happens.

![Playfield scenes](mocks/playfield/scenes.jpg)

The plan mock-up is [mocks/playfield/mockup.html](mocks/playfield/mockup.html)
(open it in a browser; it loads Bungee and Fredoka from Google Fonts).

## Module

`games/playfield.js` (in `games/`, not `ui/`, because games files are
inlined into the dice artifact): `createPlayfield({x0, y0, x1, y1, spacing,
level})` returns a field with

- events: `impact`, `wake`, `trail`, `footprint({ring})`, `clearPrints`,
  `burst`, `crack`, `touch`, `stream`, `gather`, `swirl`, `wipe`;
- `step(dt)` (returns whether anything is awake) and `draw2d(g)` (a cached
  resting picture plus colour buckets).

Levels: `off`, `calm`, `lively` (the dice editor's "Table dots"). Reduced
motion turns lively into calm.

## What reacts to what

| Where | Events |
| --- | --- |
| Dice table | a die hitting the floor = impact in its mark colour; rolling dice wake the dots; locked dice leave footprints; crit / success / win = burst; fumble / bust / fail / pig = crack; dice into the tower = gather at the mouth, out of it = stream; a new roll = wipe; a finger = touch and trail |
| Pool | cushion and ball hits, the shot, a pocket = swirl, the rack = wipe |
| Face catch | catch, kick, landing, miss, a red star = crack, the multiplier = burst |
| Herd Guard | fling, knock, a lost cow = crack, the stampede = burst and cow wakes |
| Games hub | the hub's own field |
| Last Man Standing | fleets part the ground as they fly, battles shake it |

## Crit and fumble (Phex: "way too little intense")

- **Fumble**: cracks run to the edges, the board quakes, the whole field
  sinks and throbs red for 3 s (`FUMBLE_S`).
- **Crit**: gold rings every 0.5 s and a field-wide gold throb for 3 s
  (`CRIT_S`). Each has its own throbbing sound on the dice table.
- Same strength at calm and lively.

## Performance

With many movers, do not loop every dot for every mover: look dots up by
grid cell (bucket index), skip events far off screen, and step only awake
dots. See [lms/performance.md](lms/performance.md).

Tests: `tests/test-playfield.html`, `tests/test-playfield-games.html`.
