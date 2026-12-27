# Pooled maths for large battles (a test)

**Phex** (2026-12-27), on a later, bigger model with fleets that grow with their account: "my idea for large battles would be to keep it pool
solveable due to leave/join hooks and a simple all in one calculation with a final transformation per tick", then "test it now".

It runs in the battle simulator only ([battles.md](battles.md)): **Options > Maths > Pools**. The game's battles, online and offline, keep
today's rules, and `RULES_VERSION` is as it was.

| Part | File |
| --- | --- |
| The maths, nothing else | `games/sim/pools.js` |
| A simulator's battle by it, for the 3D view | `games/sim/pool-fight.js` |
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
| 40 | 0.02 ms | 0.01 ms | 0.02 ms |
| 400 | 0.25 ms | 0.02 ms | 0.19 ms |
| 1,200 | 0.8 ms | 0.02 ms | 0.7 ms |
| 4,000 | 2.8 ms | 0.02 ms | 1.2 ms |
| 12,000 | 9.9 ms | 0.01 ms | 4.0 ms |

So the gain is the server's: it needs no single fleet. The simulator shows all of them, and there it is small.

180 battles by chance, two to four sides of 10 to 120 fleets: where today's rules have a clear winner (135) the pools have the same one in 122, with the
ships left about 10 points apart and the time about 12%. In all 180 the winner is the same in 135; today's rules with another seed agree with
themselves in 145. Close fights can go the other way, and equal sides can fight up to twice as long.

## Where it differs

- **Who is shot at.** Today all of a side and type shoot at the enemy's biggest fleet, so an enemy's fleets come level. In a pool they are level
  anyway; between pools, the one with the healthier fleets draws most of the fire (its mean health to the 16th).
- **No luck.** When an effect comes is averaged out, so equal sides would go home in the same tick. The simulator lets each fleet go home a little
  before or after half its ships (45 to 55%), by the fight's seed.
- **Jammers** keep the effect of half an enemy fleet each off. Today it is a few fleets, however many Jammers there are.
- **No "my fleet attacks yours"** inside a pool.

All of these, and the cap, are choices, for Phex to confirm.

## Not in it

Motherships, monsters, Fortify and the other items, retreat by order in the simulator (`leave` is there and tested), focus orders, several fronts in one battle,
anything online.
