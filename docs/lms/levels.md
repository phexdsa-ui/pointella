# Last Man Standing: structure levels

**Built** (rules version 24). The 🏗 page's ⬆ Upgrade key was waiting for
these ([built.md](built.md)); the planet upgrades of [planets.md](planets.md)
build on them. Rules marked **Phex** are Phex's words; every number is a
**choice** made while building, for Phex to confirm or change.

## What Phex asked for

- **Phex** (2026-12-20): structure levels and planet upgrades are more
  important than the galaxy's vault and keeping ("think 4c and 5 can wait.
  the others are more important"), then "yes" to building them together.

## The rules (`games/lms/build.js`)

- Every structure you build has **levels 1 to 3**: station, solar array, gas
  reactor, turret, drill, warp portal, shipyard. The ancient ruins and the
  veil anchor have **one level** (**choice**: what they do is all or nothing).
- **⬆ Upgrade** (`g.upgrade(pid, sid)`, a rules command, so online it goes to
  the server like a build): a built structure of your team, not at the top,
  one level at a time. Who taps pays, a teammate may raise yours (**choice**,
  like repair); the station's levels are paid from the team bank, as the
  station itself. A **convoy** brings the cost from your station (or your
  mothership), it counts against logistics like any convoy.
- Meanwhile the structure **keeps working** at its old level. When the convoy
  lands it is the next level, its new health **added to what it has** (a hurt
  one stays as hurt as it was).
- Pirates that take the convoy take the level: the structure stays as it
  was and may be raised again; what was paid is lost.

| | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| Cost of the level | the build | 1.5 × the build cost | 2.5 × the build cost |
| Health | as now | × 1.5 | × 2 |
| Energy (solar, reactor), damage, digging and a drill's store | as now | × 1.5 | × 2 |
| Fire range (turret) | as now | × 1.15 | × 1.3 |
| Energy a portal jump | 10 | 7 | 5 |
| Station: command / logistics | +4 / +2 | +6 / +3 | +8 / +4 |
| Shipyard: logistics | +2 | +3 | +4 |

(`LEVEL` in `build.js`; `statOf(kind, lv)` gives a kind's numbers at a level,
`kOf(s)` a structure's own.) A reactor burns the same gas at every level, so
a higher one is thriftier (**choice**).

- **Repair and take down count all that was paid**: mending a level 3
  structure costs up to half of the build plus both levels, taking it down
  gives half of all of it back.
- A structure keeps its level in `s.lv` (missing means 1) and the level on
  its way in `s.up`; both ride in saves, galaxy records and the copies' sum.

## How it shows

- **On the map**: a level 2 or 3 structure has amber dots over it, one a
  level; the one on its way blinks (**choice**).
- **On the 🏗 page**: the level is a number among its numbers (⬆ 2/3). The
  ⬆ key sits between Defend and Take down, with what the next level costs in
  colour; while a convoy brings it the key is lilac and off, showing the
  level on its way; at the top it shows 3/3 and is off. The veil anchor and
  ruins have no ⬆ key.
- **The sideboard** says what the next level costs and what it adds, each
  number as old → new ("energy 1.5 → 2.25").
- **The chat** (Team): who raises what to which level, and when it stands.
- The 3D models don't change with the level yet.
- The planet upgrades of [planets.md](planets.md) (rig, dock, grid) have the
  same three levels and costs, with their own gains; the suppression network
  has one level.
- Another system's structures on the 🏗 page (from the server) carry their
  level too; Upgrade, like Repair, works only in the system you are in.

## Tests

- `tests/test-lms-levels.html`: the numbers, Upgrade's rules (who, what,
  when, who pays, logistics), what a level does in play (energy, digging,
  range and damage, a cheaper jump, command), repair and take down, a convoy
  lost to pirates, save and load, two copies agree.
- `tests/test-lms-built.html`: the ⬆ key with touches (cost, tap, busy, the
  level landing, none on a veil anchor, five keys fit upright).
