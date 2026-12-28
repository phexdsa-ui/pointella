# The start screen

Phex, 2026-12-23: "got to redesign LMS. chill (online) becoming the main page / faction selection and presented
fleets / other tabs for the other matches / offline becoming some nice to have bonus switch to be turned on for
all modes / how to play needs to be per game mode. chill needs a complex one. / in game obviously needs to be
adapted too."

![The start screen](../mocks/lms/start-screen.jpg)

Page: `games/lms.html` (`#start`), code: `games/lms/ui.js`, the books: `games/lms/how.js`.

The name at the top is the logo; a tap plays its film ([logo.md](logo.md)).

## Loading first

Phex, 2026-12-24, on the phone: "start screen stutters. needs a loading first". About 30 MB of ship models came down
while the logo's film played, with the map drawn behind it.

`#boot` stands in `lms.html` itself, so it shows before any code is there; `boot.js` runs it: the name, a row of dots lit
as things load, and how many are there. It waits for all ships, the fleet you picked, the factions' pictures and the
film's own pictures, then until the page behind it runs smoothly (or 2.5 s). Then the opening film (or, switched off, the name's film), then the start screen.

Choices made while building, for Phex to confirm: after 5 seconds a key goes on without the rest, after 30 it goes on by
itself; both without the film. It shows on every opening; when the browser still has the files it is short. Not in the
promo player, and on test pages only with `?boot`.

## The tabs

**Chill, Battle, Breach, How to play, News** ([news.md](news.md)). The game opens on Chill. A game's tab holds everything for it: your
faction, your five fleets, and for the matches their size, rooms and open matches. The tester tab joins with the
tester code. The menu keeps its place on every tab ([rules.md](rules.md), "Start screen").

- `?mode=battle` and `?mode=rift` open their tab; `?match=25` and `?rift=10` go straight into a match, `?chill`
  into the galaxy.
- In an online room only that game's tab stays, with **Who's in** beside it.

## Your faction

A faction is a ship fleet and the colour that flies it: twelve, three a colour (`fleets.js`,
[model-ships.md](model-ships.md)). A tap picks both. The stage shows its mothership with your five fleets flying
round it as you set them up; the fleet you touched last is ringed.

Choices made while building, for Phex to confirm:

- **The faction decides your colour**, so in Chill also your home island.
- **Until you pick, chance does** (offline and new phones), or the server's memory: someone who played before keeps
  the colour they had.
- **Each game keeps its own side.** Battle starts with Chill's; a pick in Battle does not move you in Chill. Breach
  has two sides, so it shows only Mint's and Rose's factions.
- **Changing your colour in Chill is a move.** The button says "Move to Rose" and a line says what happens: your
  bank, treasures and mercs come along, your buildings stay with the old team, you leave your Wing (a Wing is in one
  team). You land at the new island's home.
- **Your five fleets go with you into every game** (ship types and flagships). In Chill a flagship can be changed at
  home while you play (rules 34), since Chill has no setup phase.
- One line about each faction (`FLEET_ABOUT`) was written for this screen.

Kept on the device: `lms.faction` (side a game), `lms.ships` (fleet a colour), `lms.fleets`, `lms.offline`. Test
pages (`?test`) keep only `lms.ships`, unless they ask with `?keep`.

The pictures (`games/lms/factions/<colour>-<fleet>.webp`) are renders of the light ship models in their team's
light. A fleet that moves to another colour needs a new one.

## Play, and Offline

The start screen connects as it opens (before, only the Online tab did) and says how many people are in the galaxy
and on each island.

| | Online | Offline |
| --- | --- | --- |
| Chill | **Play**: the galaxy with everyone | **Start**: a galaxy of your own |
| Battle | **Quick match**, rooms by code, open matches; 4, 10, 25 or 50 a team | **Start**: against bots, 100 a team too |
| Breach | the same with 5, 10 or 25 a team | **Start**: against bots |

- **Offline** is a switch beside the button, for all three games, and stays as you leave it.
- A shared link (`?chill`, `?match`, `?rift`) goes online even when the switch is on, once, without changing it
  (**choice**).
- When the server doesn't answer yet, Play in Chill starts at once and joins by itself when it does.
- Play goes into the galaxy without loading the page again.

On the server: `galaxy { name, team }` asks for a team; a phone seen before gets `arm { team }` ahead of the lobby;
the lobby's `teams` counts the people on each island. `VERSION`'s second number is 26. Moving is `turn` in
`server/lms/galaxy.js`.

## The opening film

It plays by itself at every start, in the place of the title's film, with Skip and a switch that turns it off; the switch is also under How to play
([opening-film.md](../opening-film.md), "At every start"). A friend's match link goes straight to the match. Test pages play it with `?story`.

## How to play

A book for each game (`HOW` in `how.js`): chapters as keys, then pages with a live picture, a few words and steps.
‹ and › go on into the next chapter; the menu key shows all chapters. Chill has 16 chapters: first steps, fleets,
gather, energy, build, pirates, monsters, planets, the galaxy, battle zones, walls, ruins, Wings, Aerie and mercs,
flagships, people. The numbers in the texts come from the rules' own constants, so they stay true.

In a game, **?** opens the book of the game you are in (online on Who's in first). **Replay the opening** sits under
Chill's while you play it.

A new page: an item in its chapter with `name`, `about`, `steps` (`[icon, text]`) and `draw(g, w, h, t)`. Text can hold
`:key:` icons ([../icons.md](../icons.md)).

## Tests

`tests/test-lms-boot.html` (loading first), `tests/test-lms-start.html` (tabs, factions, what is kept, Offline, every page of the books, no overlaps and tap sizes
at six screen sizes), `tests/test-lms-online.html` (Play, picking and moving with the real server code),
`tests/test-lms-rift-online.html`, `tests/test-lms-menu.html`, `server/test/start.test.js`.
