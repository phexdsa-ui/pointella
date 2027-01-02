# Last Man Standing: inside your mothership

**Phex** (2026-12-28), about the [Interior designer](../interior-designer.md)'s rooms: "oh yes i want them ingame".

- **Inside** is the Station key in the lower right corner, while your mothership is in the middle of the screen ([hud.md](hud.md#every-side-has-its-job)). Phex,
  2026-12-29: "the inside could be simply a toggle when the mothership is focused and centered". (It was under your own frame
  first. **Phex**, 2026-12-29: "an inside button behind the own frame is dumb. it belongs to the the bottom or the left side panel".) Only in Chill: a battle has no
  levels (choice). On the galaxy map Home stands in its place. It opens your mothership full screen over
  the game: the whole ship from above, the five rooms, your crew walking about. ✕ at the top goes back to the game.
- It is the Interior designer's own page (`games/interior-designer.html?in=lms`) in a frame, opened by `games/lms/inside-door.js`
  the way the Aerie opens Brawl. The game goes on and you stay online; its map is not drawn meanwhile. A new thing or
  a new look in the designer is in the game by itself.
- **You furnish it here**: everything the designer can do, without another page. What you change is kept on this device
  (`lms.inside`), apart from what you try out in the designer, and so is which interior you started from (`lms.inside.from`).
  A file saved in the designer comes in through the menu's **Open**.
- It is looks only: nothing in a room changes the rules yet.
- Once a day one of the crew wants to talk to you ([crew.md](crew.md)): a bubble of three dots over their head, a tap on it starts the talk.
- In the app the crew (8 MB of small models) downloads once, when the rooms are first opened. The app has no downloads
  folder for pages, so its menu has Copy but not Save.

In the rooms the Compass stays where it was ([hud.md](hud.md#the-compass)): **Galaxy** goes straight to the galaxy map, **Outside** back to the map, as ✕ does. It lies over the page's frame, so the page
tells the game when a shelf is open (`{ inside: 'busy' }`), and full screen takes the whole game, not only the frame (`fullscreen.js`).

The disc, its word, that it sits under Station and that both furnishings are kept apart are choices, for Phex to confirm.

## Ship levels

**Phex**: "a slow paced upgrade plan taking a week to level 15", and on 2026-12-28, picked from three ways: "Earn them, levels first".
So the rooms, the captains' chairs and the docked ships open with your ship's level, which grows with what you do in Chill.

- **The number** stands on the top right corner of your frame, in a ring of dots that fills up to the next level. A word tells when
  you rise, and which room opens. A battle or a Rift has no level of its own.
- **What brings points** (`XP` in `games/lms/levels.js`; all choices): a unit of ore 0.1, energy 0.06, ice 0.12, gas 0.15, crystal 0.4,
  antimatter 0.8, when a fleet brings it home; a fifth of the cost of what you build or raise; a ruin repaired 150; a monster beaten 120
  for everyone who fought it, a Warden 400; a pirate 5; a ship of another team 1, a mothership 60; a system new to your team 60.
  Drones and a ship left alone bring none.
- **The way**: Phex, 2027-01-02, on that week: "that game shall last some time", then "3 sounds fine" for three months. 60 points to
  level 2, 2,800 to 4 (the refinery), 22,000 to 8 (the engine room), 55,000 to 11 (the observatory), 135,000 to 15. A busy hour brings about
  1,000 (a guess for a person; a computer player that only mines and builds gets 740 to 1,160). The steps between are a choice. More levels
  come after the alpha (Phex).
- **It is yours**: the points are in the rules (`p.xp`), go along like your bank (`carryOf`), and are never lost, also when you change
  your faction. The server keeps them; without a server the phone does (`lms.ship`), and the two stay apart. A phone can't give itself points online.
- The key **Levels** in the rooms looks ahead at what a level brings and falls back to your own.
- Everybody starts at level 1, also who played before (choice).

Not built from Phex's galaxy plan: ship types, structures and flagships that open with a level, rooms with effects, captains to mount.
Today everything there is open for all; taking it away from players needs Phex's word.

Tests: `tests/test-lms-ship-level.html` (the rules), `tests/test-lms-inside.html` (with touches), `server/test/galaxy.test.js` (kept by the server); the disc's place in `tests/test-lms-hud.html`; the app's files in `tests/check-lists.mjs`.
