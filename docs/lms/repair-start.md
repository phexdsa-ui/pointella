# The start: repairing your mothership

Phex: "the starting sequence should be entering the game with repairing the mothership - after the film desaster. there may be
something more necessary to do as it should guide players". The eight steps were shown as a picture
([mocks/lms/repair-start.jpg](../mocks/lms/repair-start.jpg)) with the question step by step or free order; Phex: "yes" (step by step).

A new player's first minutes in Chill: the film's battle is over, your ship is a wreck, and each repair wakes the next part of the game.
Rules: `games/lms/repair.js`. Guide: `games/lms/repair-view.js`. Lines: `src/story/repair-lines.js`. A few minutes of play.

## The steps

| `p.fix` | Scene | What happens | What wakes |
|---|---|---|---|
| 0 | core | You stand in your dark, red ship (Inside). A tap on the core wakes it. Marek: "She's still here. Barely." | |
| 1 | ore | The hangar door is jammed: one fleet gets out, to the ore rock. Nova: "Door's jammed. One fleet fits through. Bring me ore." | the counters, one fleet, Station |
| 1 | hangar | 30 ore are home: the broken hangar, **Repair**. Nova: "That will do. Stand back." | |
| 2 | power | The fleet brings 30 ore more, the camera shows where the solar array goes, you build it. Jade: "I can almost hear the engines. They want energy." | Build, the minimap |
| 3 | raid | Three weak raiders stop before your ship. Rook: "Contacts! They came back for the scraps." | |
| 4 | bridge | The galaxy table on the bridge, 30 ore. Marek: "I want to see where we are." | |
| 5 | jump | The galaxy, the marked system, Jump. Nyx: "They waited for us. Look." | Galaxy |
| 6 | done | She flies again: ship level 2 and 70 ore, 10 ice. Marek: "The galaxy is yours, Commander." | everything, all your fleets |

The crew's card says the line, under it in blue what to do, and dots how far you are. A turning ring of dots marks the one thing to tap: a
button, a rock, the disc on a ring. When it lies off the screen the ring waits at that edge. The map moves once with each step, so your ship and
the goal are both to be seen. **Skip** on the card makes everything work at once, without the gift.

**One fleet.** Phex: "why do we have suddenly 5 ships and then again 1. should be 1 all the time". While she is a wreck you have your first fleet: in the
list, on the map, in hand and in the rules (`fleetsNow`; `g.send` moves no other). The others, and Together, Speed, Home and All, come when she flies again.

**The camera shows where to build.** Phex: "we need a camera move (also in the scene editor) which points the player to a place to build". When the ore is there the
map flies to the free spot by your ship, a ring with the array's icon marks it for two seconds, and it flies back so that ship and spot are both to be seen. With rocks all round the ship it takes the
nearest free spot off the screen. A finger on the map ends it. The move is `src/engine/point-out.js`, the same as in the [scene editor](../story-scene.md#the-camera-points-at-a-place).

## Who gets it

- A device that has seen neither this (`lms.repair`) nor the old opening scene (`lms.opening`), and a ship without points. Everybody who has
  played before goes on as before. It takes the place of the 46 s [opening scene](opening.md), which stays under Replay.
- Who leaves in the middle comes back to the same step: the server keeps `fix` with the bank (`carryOf`, `cleanCarry`).
- Without the galaxy the bridge is the last step. Test pages: `?test&galaxy&repair`.

## The start again

Phex: "i cant test it as i would need a clean account. so i need a start button". **Play the start again** stands under How to play, on the start
screen and in the menu of a running game. `games/lms/practice.js`:

- It opens the same page with `?practice=repair` (the link works too): a panel says that your own game stays as it is, **Start** begins. The tap
  is needed for sound and full screen.
- There you are new: offline, a ship without points. What the page keeps goes only into memory, your faction, ships, name and settings are read as
  they are. So your points, your place in the galaxy and "seen it" are untouched. Online your ship stays where it is, as when you close the page.
- **Skip** and **Close** bring the page back as it was; the last card waits for that.
- Choice, for Phex to confirm: everybody has the key, not only testers.

## Rules (choices made while building, for Phex to confirm)

- Your ship starts by an ore rock with a straight way to it and no monster close by, always the first such spot, without chance.
- The home system is shared and a team keeps only three structures there. So the first array counts against no limit, its convoy comes from your
  own ship, and it goes when you jump or leave. It costs 30 ore, one load of the lightest fleet, and **no ice** (the picture said ice): ice would be a long flight.
- The raiders stay 640 from your ship, outside its guns, shoot at nothing and never run: the step can not be lost. They bring their 30 ore each.
- A wreck neither teleports nor jumps; the jump of step 5 costs nothing. The gift lifts the points to ship level 2 ([inside.md](inside.md)).
- The sleeping buttons are the page's work, not a rule. The one fleet is a rule (version 42).
- The ring marks the nearest ore rock with a straight way to it: the belt drifts, and another rock in between can make the flight four times as long. On 1 of 40
  maps tried a Lance or Ward fleet still needed over two minutes for its first load, else 14 to 50 s.
- Offline the phone keeps only your points, so closing the page in the middle ends the repair there.
- If the server answers while you repair offline, the repair starts again in the online world.

Tests: `tests/test-lms-repair.html` (rules on ten maps, all steps with touches, the start again), `server/test/galaxy.test.js`.
