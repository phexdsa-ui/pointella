# Last Man Standing: The Aerie Guard

Each faction's own army in Chill, flown by the game. Phex (2026-12-30): "i want a default Bot Wing - [TAG] The Aerie Guard", there for "(a)
something to see and (b) it will be the NPC army responsible for why the safe era is safe"; "each faction will have their own TAG".
Everything below that is not in quotes is a **choice** for Phex to change; the numbers stand together in `GUARD` in `games/lms/guard.js`.

![The Guard on patrol](../mocks/lms/aerie-guard.jpg)

## Where it flies

| Systems of a faction | Patrols in each |
| --- | --- |
| Home, and the Aerie | 2 |
| The rest of its home side (zone `rim`, without the Wing halls) | 1 |
| Everywhere else | none |

That makes 33 a faction (`guardCount`), the number in the list of Wings. A patrol is a mothership with five fleets round it. It passes the
people of its team who are there, then a spot elsewhere, by turns; at the Aerie it goes round the station. It keeps out of the belt.

## What it does

- A lair's monster goes for miners of its team: the nearest patrol flies there (faster than on patrol), says so in the chat and shoots until it
  is over. Alone it would beat such a monster in 75 s. One patrol a monster.
- **No help for hunters**: who attacks a monster is on their own. After helping, a patrol only patrols for 10 minutes, so nobody has it hunt
  for them.
- It takes no loot and no points. The treasure is still the miners' who fought.
- It cannot be hit, picked or sent. It is in nobody's seat, so a full system stays as full as it was. A tap on it says who it is.
- It does nothing about players: no other faction gets into the home side.

## How it looks

White and gold in every faction: the Regal ships ([ships.md](../ships.md)), a gold ring round the mothership, its faction's
colour in the ring inside, its name in gold: `[M·TAG] Aerie Guard 1`. Far out it is a gold dot, on the minimap as well. The system in 3D ([system-3d.md](system-3d.md)) shows it too, its five fleets when you are near.

## How it is built

- `games/lms/guard.js`: the rules, on the server and on every phone alike: no `g.rand`, its state in `g.save` / `g.load`. `rules.js` marks a
  miner a monster went for (`f.lair`) and adds the Guard's hits to that monster's.
- `games/lms/guard-view.js` draws it; `ui.js` slides it between the rules' steps like the fleets.
- Its row in the list of Wings, and the Fledglings': [wings.md](wings.md#the-games-own-two-wings).
- Tests: `server/test/guard.test.js` (rules), `tests/test-lms-guard.html` (map, tap, chat), `tests/test-lms-wings.html` (the list).
