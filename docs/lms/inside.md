# Last Man Standing: inside your mothership

**Phex** (2026-12-28), about the [Interior designer](../interior-designer.md)'s rooms: "oh yes i want them ingame".

- **Inside** is one of your own discs under your frame (tap the frame), next to Outfit. It opens your mothership full screen over
  the game: the whole ship from above, the five rooms, your crew walking about. ✕ at the top goes back to the game.
- It is the Interior designer's own page (`games/interior-designer.html?in=lms`) in a frame, opened by `games/lms/inside-door.js`
  the way the Aerie opens Brawl. The game goes on and you stay online; its map is not drawn meanwhile. A new thing or
  a new look in the designer is in the game by itself.
- **You furnish it here**: everything the designer can do, without another page. What you change is kept on this device
  (`lms.inside`), apart from what you try out in the designer, and so is which interior you started from (`lms.inside.from`).
  A file saved in the designer comes in through the menu's **Open**.
- **Testers only for now** ([testers.md](testers.md)): Phex picked "Earn them, levels first", so players get the rooms together with the
  levels that open them. `showTester` in `ui.js` shows the disc.
- It is looks only: nothing in a room changes the rules yet.
- In the app the crew (8 MB of small models) downloads once, when the rooms are first opened. The app has no downloads
  folder for pages, so its menu has Copy but not Save.

The disc, its word, its place and that both furnishings are kept apart are choices, for Phex to confirm.

## Next: levels you earn

In Phex's plan for the galaxy, playing takes your ship from level 1 to 15 in about a week and opens its rooms, chairs and ship
types. The game has no such level yet, so the rooms are shown at level 15 and the key **Levels** only shows what each level brings.
Phex (2026-12-28) picked "Earn them, levels first". Levels change the rules, so they come in a step of their own: experience for what you do, kept with your seat on the
server, and the rooms opening with it.

Tests: `tests/test-lms-inside.html`; the disc's place in `tests/test-lms-hud.html`; the app's files in `tests/check-lists.mjs`.
