# Pooled maths for large battles (a test)

**Phex** (2026-12-27), on a later, bigger model with fleets that grow with their account: "my idea for large battles would be to keep it pool
solveable due to leave/join hooks and a simple all in one calculation with a final transformation per tick", then "test it now".

It runs in the battle simulator only ([battles.md](battles.md)): **Options > Maths > Pools**. The game's battles, online and offline, keep
today's rules, and `RULES_VERSION` is as it was.

| Part | File |
| --- | --- |
| The maths, nothing else | `games/sim/pools.js` |
| A simulator's battle by it, for the 3D view | `games/sim/pool-fight.js` |
| What a step costs, for the fps details | `games/sim/cost.js` |
| Tests | `tests/test-lms-pools.html`, the switch in `tests/test-battle-sim.html` |
| Against today's rules, many battles by chance | `node tests/pool-compare.mjs [battles] [seed]` |

## How it works

A pool is all fleets of one side and one type: at most twelve with four sides, however many fleets there are.

1. **Join.** Ships, type, flagship and the account's bonuses become a few final numbers once (`finals`): hull, and attack against each of the three
   types. They are added to the pool's sums. After that the battle never looks at the account.
2. **Tick.** Pool against pool, all at the same moment. Each pool keeps one number, how much of everybody's health is left (F). It only falls.
3. **Final transformation.** A fleet's health is F now over F when it joined. It is worked out when someone looks, or when it leaves.
   What it shot down works the same way, so kills and points are each fleet's own.
4. **Leave.** The same numbers come off the sums again. Each fleet has its mark for going home; they stand in a line by it, and a tick looks only at the first.

All sums are whole numbers, so after any number of joins and leaves nothing has drifted.

What a flagship does goes into the final numbers: a Shifter's and Piercer's counters, a Bulwark's armour, a Burster's splash. An effect that comes
and goes counts with its mean over its loop. **Bonuses** (sample ones, no account has any yet): those of one kind are added, the kinds are
multiplied, each kind ends at +50%. +20% attack and +20% hull are worth 20% more fleets.

## What came out (2026-12-27, on a computer)

| Fleets | Today, a step | Pools, a step | Pools, every fleet worked out for the screen |
| --- | --- | --- | --- |
| 40 | 0.17 ms | 0.01 ms | 0.02 ms |
| 400 | 0.7 ms | 0.01 ms | 0.06 ms |
| 1,200 | 1.5 ms | 0.01 ms | 0.14 ms |
| 4,000 | 6.5 ms | 0.01 ms | 0.4 ms |
| 12,000 | (8.9 ms by rules 37) | 0.01 ms | 1.0 ms |

Today: rules 38 (2026-12-29), where all fire goes to all; rules 37 took about half of that. In a match nobody notices: the same ten minutes of bots take as long as before.

A server needs no single fleet, so it has the whole gain. The simulator shows all of them. It asks each only for its ships (`ships`; at first it worked
out kills and points too, at every step), and in a big fight it moves none on the map, since the 3D view places the groups by itself.

**On the phone** a tap on the fps number shows the maths (**Phex**, 2026-12-27: "math is a detail of the FPS tab?", "split it between pool handled and
single handled"), `games/sim/cost.js`: ms a step, the mean of the last 5 s. Pools: the tick, pool against pool. Single: all that goes fleet by fleet.
With Today that is everything; with Pools it is who goes home and each fleet's ships for the screen. Motherships and monsters would count as single too,
but the simulator has none.

180 battles by chance, two to four sides of 10 to 120 fleets, all fighting to the last ship: where today's rules have a clear winner (112) the pools
have the same one in 86, with the ships left about 22 points apart and the time about 36%. In all 180 the winner is the same in 108; today's rules with
another seed agree with themselves in 146. With today's targeting in the pools it was 105, 8 points, 16% and 137: the difference is the rule in the
next section, wanted, not the pools' maths. Close fights can go the other way.

**Home at half made it worse** (**Phex**, 2026-12-27, with a picture of 4 x 300 where only Wards were left: "not sure if that is right"). All fleets of a type
left almost together, in the pools the Lances just before the Darts, and then Wards shot at Wards for two more minutes: 187 s against today's 79. With the
rule turned off (**Phex**: "deactivate it (set to 0)", [rules.md](rules.md)) all three types fight on for about two minutes in both, and the pools follow
today's rules to the end: 540 s against 490 at 10x hit points.

## Who is shot at: by the hit points left

**Phex** (2026-12-28), with a picture of 4 x 300, no Darts left and about 800 other ships on every side: "darts still die early". Today a type puts all its
fire on the type it beats, however few of those are left, so the Wards of three sides shot at the last Darts, which also have the fewest hit points.
Not the ship numbers: with 20 or 40 Darts a fleet (each worth half) they were gone after the same 35 s.

**Phex's rule**, in the pools since then: "each one targets related to hitpoints left split among all types", "if there are 4k hitpoints [Darts], 4k hitpoints
lances and 2k hitpoints wards they get hit 40% 40% 20%". Every pool splits its fire over all enemy pools by the hit points they have left (`life`:
without shields and armour, those only make the fire hurt less). The counters stay: who is hit by the type that beats it is hurt more.

4 x 300 at 3x hit points (even sides, two seeds):

| | Darts at half / gone | Lances | Wards | Over |
| --- | --- | --- | --- | --- |
| Today's targeting | 13 s / 34 s | 12 s / at the end | 23 s / 87 s | 161 s |
| By hit points left | 22 s / the last minute | 18 s / the last minute | 21 s / at the end | 338 and 361 s |

What it changes besides:

- **The end is longer** when all sides are even: at 73 s a tenth of the ships is left, the rest melts away slowly. Uneven fights (30 against 24) take 30 s instead of 23.
- **Lances alone beat a mixed side** of as many fleets now (about 20% left); by today's rules they lose. They have the highest attack, and a mix no longer
  sends all its Darts' fire at them. One type against another is as before: Darts beat Lances, Lances Wards, Wards Darts.

**In the game too since rules 38** (**Phex**, 2026-12-29: "fleet changes and math should go live next release"), fleet by fleet instead of in pools
([rules.md](rules.md), "Who is shot at"). "Today" in the tables above is the rule before that. By rules 38, with 1x hit points: one type against another as before
(12 of 12 each way). Nine fleets of one type against a mix of nine, 30 fights each (corrected 2026-12-29: a first count took ships refilled at home for survivors
and said nine Ward fleets had won 11 of 12 before):

| Against the mix | Rules 37: wins | Winner has left | Rules 38: wins | Winner has left | Lasts |
| --- | --- | --- | --- | --- | --- |
| Wards | 6 of 30 | 11 to 12% | 0 of 30 | the mix 27% | 39 s, now 27 s |
| Lances | 0 | the mix 61% | 17 of 30 | 17% either way | 8 s, now 15 s |
| Darts | 0 | the mix 47% | 0 | the mix 66% | 10 s, now 8 s |

Bots alone,
four ten-minute matches: 28 motherships and 60 monsters beaten (before 28 and 65), points a team much the same.

### Stronger Darts (rules 39)

**Phex**, 2026-12-29: "look into the darts. its probably related to firepower getting lost more granular". Tried one by one, 60 fights each, nine fleets against nine,
what the winner has left (no winner named: about even):

| | Darts, the mix wins | Lances, the mix wins | Wards, the mix wins | Darts beat Lances |
| --- | --- | --- | --- | --- |
| Rules 37 | 47% | 61% | about even | 60 of 60, 51% |
| Rules 38 | 66% | about even | 27% | 42 of 60, 8% |
| 38, fire fading with every hit, not ship by ship | 66% | about even | 35% | 48 of 60, 16% |
| Darts with 4 hit points | 55% | 26% | 35% | 60 of 60, 52% |
| **Darts with attack 1.2 and 4 hit points (rules 39)** | 45% | 38% | 38% | 60 of 60, 63% |

So it is not the small steps (nor the ship numbers: 64% with 20 Darts a fleet). It is the split fire: before, Darts shot at the Lances first, which they beat; now more than
half of their fire lands on Wards, and then their numbers, the lowest of the three, count. Lances still beat Wards (67% left) and Wards Darts (82%) in all 60. Eight ten-minute
matches of bots: 57 motherships beaten (52 by rules 38), 137 monsters (124).

Since the fire goes to everybody (rules 38), four exactly equal sides often fall in the same moment, and nobody wins: 241 of 600 with one Dart fleet each, 33 of 240 with six
mixed fleets each; before, never. The wins are shared evenly between the sides (86, 89, 84, 100).

## Coming and going

The simulator's key Join ([battles.md](battles.md#the-battle-simulator), "Joining late") uses the two hooks in a running fight: who comes in is
turned into its final numbers once, with what the account brings, and who retreats is settled and taken out. Nobody else in the pool is touched.

## Where it differs

- **No luck.** When an effect comes is averaged out, so equal sides would be gone in the same tick. Which fleet loses its last ship first is by the
  fight's seed. Should fleets go home early again (`RULES.defeatAt`), each does it up to 10 points of its health before or after that.
- **Whole ships.** All of a pool are equally healthy; rounded alike, a hundred fleets would lose a ship in the same moment, and the counters and
  explosions would jump. Each fleet rounds at its own point, so they fall one by one and still add up.
- **Jammers** keep the effect of half an enemy fleet each off. Today it is a few fleets, however many Jammers there are.
- **No "my fleet attacks yours"** inside a pool.

All of these, and the cap, are choices, for Phex to confirm.

## Not in it

Motherships, monsters, Fortify and the other items, focus orders, several fronts in one battle,
anything online.
