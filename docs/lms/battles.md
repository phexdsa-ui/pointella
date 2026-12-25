# Last Man Standing: battles

**Phex** (2026-12-25): "i want battles to be formed. fleets fighting need a clear battle center indicator which can be
selected and shows as option join / speed join / cancel ... and view. yes i want to enter a 3D view of the fight".

The rules ([rules.md](rules.md)) already form battles: enemy fleets that meet stop and fight round one centre. This is how
you see that centre, get in and look at it. It changes no rule and sends only orders that were there before.

| Part | File |
| --- | --- |
| Which fights there are, who is in them, whom a fleet shoots at | `games/lms/fights.js` (no page needed) |
| The marker | `drawFightMarks` in `games/lms/view.js` |
| Its ring, and the 3D page's controls | `games/lms/fight-page.js`, `#bfring` and `#fight` in `hud.css` |
| The fight in 3D | `games/lms/fight-3d.js`, on the engine ([../engine.md](../engine.md)); loaded the first time someone looks |
| A light ship model as three.js geometry | `src/ships/light-mesh.js` (Brawl's ships use it too) |
| What a fleet does, in a word and an icon | `games/lms/fleet-state.js` |
| The battle simulator | `games/battle-sim.html`, `games/sim/` ([below](#the-battle-simulator)); from the Aerie: `games/lms/sim-door.js` |
| Tests | `tests/test-lms-battles.html`, `tests/test-battle-sim.html` |

## The marker

Crossed blades in a thin ring of dots. The ring is split like the fight: each team's part is its share of the ships, a
monster's part is its health. All of this is a choice:

- Battles in the open have it on their centre. A siege has it above the mothership, a fight with a monster above the monster.
- Far out only your own fights have one. Of two that would touch, yours stays, then the one nearer to your mothership.
- A tap within 24 px of it is the marker's, also where a fleet lies under it.

## What a tap offers

A ring like a fleet's ([../ui-patterns.md](../ui-patterns.md)), with the ships of both sides under it. What the words mean is a
choice, for Phex to confirm:

| Disc | What it does |
| --- | --- |
| Join | Sends your group there. With no group picked: every free fleet. A second tap on the marker does the same. |
| Speed join | The same, and each fleet uses its speed-up as soon as it flies. It also speeds up those already on their way. |
| View | The fight in 3D |
| Retreat | Your fleets leave it, by the usual rule (a tenth of the ships stays behind). Added: Phex's "..." left room for more. |
| Cancel | Your fleets on their way there turn back home. With none on the way it only closes the ring. Fleets in the fight stay. |

A tap anywhere else closes the ring and does its own job.

## The fight in 3D

The real fight, live, not a scene made up for it:

- Every fleet in it and every one flying up to it, with as many ships as it has now, in the ships its player picked
  ([model-ships.md](model-ships.md)), where it is round the centre.
- They shoot at whom the rules let them shoot at (`shotAt`), when their effect says so: Darts fly attack runs with missiles,
  Lances load and fire beams, Wards raise their shield. A ship the game takes away blows up here.
- A besieged mothership fires back and burns as its hull goes down. A monster moves, goes for the biggest fleet, and has its kin round it.
- The system's sun stands where it is, seen from the fight.

Choices: the camera flies in from above and turns slowly until you touch it. On its side the screen shows your fleets on the
left and the enemy on the right; upright it looks over your fleets at the enemy. Drag looks round, two fingers or the wheel
come closer. Join, Speed join and Retreat are there too. When the fight is over it says who won, and the camera goes along with
who is left until you go back to the map.

**Phex** (2026-12-25), after a first look: "a) sidebar showing own fleet state. also those flying (docked, joining, flying home,
idle icon) b) the buttons are ugly c) more action - fleets engaging each other". So:

- **Your fleets at the side**, all of them, also those not in the fight: type, ships, and an icon with its word: Docked, Idle,
  Flying, Joining (with the seconds to go), Flying home, Fighting, Retreating, Mining, No ships. The same icons sit on the fleet discs of the map's HUD
  ([hud.md](hud.md)). A tap (choice): a free fleet joins, one on its way in turns back, for one in the fight the camera goes to it.
- **Round keys** like the HUD's discs, with their word under them; Join is the bright one. The ring on the map has the same words.
- **Fleets engage**: each charges at the fleet it fights, flies through it and comes round again, its ships trailing behind the
  flagship. Round a mothership or a monster they fly arcs. In a big fight they spread over all enemies. This is only how it
  looks: who is hit and how many ships fall is the game's, whose map holds fighting fleets still.
- Your side is always the first in the score, so the two don't swap places as ships fall.

Large fights use lighter copies of the ships (over 70 ships, over 160), and the engine takes pixels away on a slow phone.
The match goes on while you look.

## The battle simulator

**Phex** (2026-12-25): "and i need a battle simulator in the aerie. duel to massbattle".

A row on the Aerie's board ([wings.md](wings.md)) opens it full screen over the game; you stay online meanwhile, and it gives and
costs nothing. It is a page of its own too: `games/battle-sim.html`.

- **Setting up**: a size (Duel 1 fleet a side, Skirmish 3, Battle 10, Mass battle 30, so 1,200 ships), then for each side the ships of any
  faction, how many Darts, Lances and Wards (30 fleets at most), and one flagship for all or all of them mixed. Random rival, Swap.
  It is kept on the device. From the game your side starts with your colour and ships.
- **The fight** is a match of the game's own rules (`rules.js`) with nothing in it but these fleets (`games/sim/battle.js`), shown by
  the same 3D page. So what wins here wins there. All fleets are in one battle from the start.
- Each fight has another seed, which shifts when each flagship's effect comes, so equal sides win about equally often.
- Keys: Setup, Slow (half speed, on at first: a duel is over in five seconds else), Again.
- The end says who won and how many of its ships are left.

Choices, for Phex to confirm: the four sizes and their numbers, the limit of 30, slow at first, no motherships, monsters, levels or
upgrades in it.
