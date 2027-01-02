# The Interior designer

`games/interior-designer.html`, on the start page under Resources. A tool to furnish a player's station from inside: five rooms round a
corridor, in solid 3D with the dots on them. It changes no rule of a game, and the game does not show an interior yet.

**Phex** (2026-12-27), on a refined copy of our first mock-up drawn only in dots: "fix the chairs and actually make the interior tool - the core
design stays but I think we need a real 3D model for interior design. about same shapes with dot effects". So the rooms, their places, colours
and the way you fly between them are the mock-up's; walls, floors and furniture are solid now. What is not in quotes is a **choice** made while building.

Its state for testers is an entry in `server/discord/tools.js` ([discord-server.md](discord-server.md), "The test section"): change it with the tool.

It is the first of the three [studio](studio.md) tools and saves in their file. It is a workshop ([ui-patterns.md](ui-patterns.md)): no rows of buttons.

## The look

**Phex** (2026-12-28), after trying the first version: "fine draft but its not beautiful. and looks bad. lets do some mocks. i want serious
futuristic space design with our dots on top giving it Tron style". Three looks were drawn ([looks.jpg](mocks/station/looks.jpg)): A black
glass, B dark metal, C a hologram. Then: "the tanks look ugly. also the seats and terminals on the bridge. i like the style but more realistic,
still with the dots. and the tanks need to be more futuristic" (read as A with the dots of C). So: black glass floors that mirror the room
(`src/engine/mirror.js`), dark metal, thin lines of light on the edges, dots in the skin of walls, floors and machines, and a soft glow
(`src/engine/glow.js`). The tank, the captain's chair and the terminal were built anew. "the galaxy got to have the real shape": the table
shows the game's own galaxy, `buildGalaxy(1)` of `games/lms/galaxy.js`. The hangar's crane is steel: "what i dont like is the brown arm in the
hangar. guess some other metalic color would fit better".

## The rooms' names

**Phex** (2026-12-28) on the pills that floated over the rooms: "they dont fit the design and disturb the view. can we make them as dot text signs as
a transparent holo sign". From mock-ups ([room-names.jpg](mocks/station/room-names.jpg)): "B looks good. But i would also like the signs. But not
overlapping", then "curved. but the signs next to the room. the hallway got people moving and it would disturb the scene". So (`src/station/signs.js`):

- Each name is written in dots on the deck, bent round the front of its room as you look at it. Beside it stands its sign: dots on a pane of
  light, turned to the eye. The bridge has the galaxy, the hangar a ship, the refinery a drop, the engine room rings round a core, the
  observatory a star (the signs are a choice).
- As the ship turns they go along and look for a free place: not on a room, a lamp, the corridor or each other, and not behind a wall. The signs
  keep off the ways to the doors too. The corridor stays free for the crew.
- Tap a name or a sign to fly in. A sign turns amber or coral when Check has something to say about its room.
- However small they are drawn, a finger meets at least 36 px. The whole ship stands between the title and the hint: on a phone held sideways it is
  smaller and higher, so no name lies under the keys.
- To make room (a choice): the rooms stand 2.5 m further out on a wider deck, the corridor is open with a low railing, the lamps at the rim are
  thin, and the engine room's sign says only "Engine".

## What is there

| View | What you do |
| --- | --- |
| The whole ship | Tap a room, its name or its sign to fly in. The small deck plan at the top right does the same from anywhere; its middle is the whole ship |
| A room | Drag to turn, pinch to zoom, two fingers to move. The keys beneath it lead on ([From room to room](#from-room-to-room)); two taps on the floor go to the whole ship too. The rest of the ship goes, and a wall between you and the room lets go |
| The ring | Tap a thing: **Turn**, **Size**, **Colour**, **From level**, **One more**, **Take out**. Drag the thing itself over the floor; it stops at the walls and glows red where it stands in something |
| The shelf (Add a thing) | 23 things in five kinds: Seats, Desks, Dock, Machines, Extras. Tap one, it finds a free place; or drag it into the room |
| The plan (Things) | The room from above with a card for each thing |
| Paint | Floor, walls, trim and lights of a room; of the corridor and hull when the whole ship is shown |
| Levels | The station as it is at ship level 1 to 15, on a level track, and what is new there. What is not open yet is grey ([Fifteen levels](#fifteen-levels)) |
| Check | What stands in something else, in a door or through a wall (wrong), and what nobody can walk to, a tank with no smelter, a ring round nothing, no captain at the start (to look at). Tap one to go there |
| Menu | Three interiors to start from: Home, Lived in, Empty. Save, Open, Copy, Reset |

## From room to room

Phex 2026-12-28, on a picture of a room: "guess that needs a fancy left, right, leave holo button style beneath". Three keys of light stand
beneath a room (`src/station/holo-keys.js`): the next room to the left, Leave, the next room to the right, as seen from the lift. Each wears that
room's own sign and colour; rooms that are not open are passed over. They are drawn in the scene like the holo signs, so they glow with it;
real buttons lie over them. With a thing in hand, on the shelf, the plan and in Paint they are away. On a low screen (a phone on its side)
they stand beside the room. The key "Whole ship" in the row at the bottom went, Leave does the same (a choice).

## The chairs

In the refined mock-up level 14 had five captains over four chairs, at other angles. Here a captain is never placed on its own: **every captain's
chair that is open has one sitting in it**. Home has five on one arc round the table, all looking at it. The middle one is there from the start,
the others open beside it at levels 3, 6, 9 and 14, so the row stays even.

## The crew

**Phex** (2026-12-28): "the humans should be replaced with our characters. animated, moving around right". Ten of our own (`SMALL` in
`src/chars/cast/rigged.js`; [characters.md](characters.md), "Small models"). Marek, Nova, Rook, Vesper and Ivan take the captains' chairs, the
lowest level first; Delinda, Spike, Nyx, Bärchen and Doge walk about (who does what is a choice). More chairs than five: those who walk sit
down too. Jade is not there yet (he is dots, with no small model), and the space raiders are no crew.

- In the game, who wants to talk to you is loaded first and walks about even without a chair ([lms/crew.md](lms/crew.md)).
- They walk to things and look at them, stand at the far wall and look out, and rest on a sofa. Through the doors and round the corridor, on
  the right, from room to room, and round whatever stands in the way (`src/station/walks.js`).
- **Nobody walks through anybody**: a walk is planned whole, with its times, against everyone else's, and only taken if nobody is met on it.
- A thing put where someone stands: they step aside.
- Walking goes by the metres walked, so the feet do not slide. On a seat the hips lie on the cushion (`src/station/people.js`).
- They come one after the other once the rooms are there, about 13 MB the first time, each put together in pieces of 6 ms a frame so the
  picture keeps moving ([engine.md](engine.md), "Loading while it runs"). `?crew=0` in the address leaves them out.

It is also the station in the [studio](studio.md) (`?in=studio`), with the studio's toolbars in place of its own keys. There things and rooms have a `story` too.

## How it is made

| File | |
| --- | --- |
| `src/station/solids.js` | Solid shapes by code: boxes with bevels, turned outlines, rings. No three.js |
| `src/station/parts.js` | The things: shape, the floor each takes, what moves on it. A new thing is one entry here |
| `src/station/rooms.js` | The rooms and the rules: `tidyInterior`, `checkInterior`, `findPlace`, who can walk where |
| `src/station/interiors.js` | The interiors to start from |
| `src/station/view.js` | `createStation`: draws an interior |
| `games/lms/inside-door.js` | This page over the running game, as your own mothership (`?in=lms`, [lms/inside.md](lms/inside.md)) |
| `src/station/signs.js` | The rooms' names and signs on the whole ship, and where they go |
| `src/station/walks.js` | Who is where, and their ways. No three.js |
| `src/station/people.js` | The characters on those ways and on the chairs |

- **The dots**: in the skin of every solid, on the floors, as the bridge's window, the hangar's force field and the dome; the galaxy over its
  table, the melting ore, the reactor's glow, what the tanks hold. A light runs up through a room now and then.
- A thing looks along its +x. A room's door is at -x, its middle is 0, 0. Pipes from tanks to the nearest smelter come by themselves.
- At most 30 things a room. A thing is half to twice its size.

## Fifteen levels

Phex 2026-12-28: "i want every level to make it fancier. also some parts not accessible (maybe visualised in a deactivated color?)"; on the
picture of the plan ([levels.jpg](mocks/station/levels.jpg)): "looks good. do it". What the ship itself gains is one list, `UPGRADES` in
`src/station/upgrades.js`; rooms open by `opens` in `rooms.js`, things by their own `level`. Which room opens when, apart from the refinery,
and each look are choices. The levels are only in this tool: the game has no ship levels yet.

| Level | New on the ship | Opens |
|---|---|---|
| 1 | a bare grey hull, hardly any light | bridge, hangar, first captain |
| 2 | lights along the deck | |
| 3 | lit ways to the rooms | second captain |
| 4 | | refinery |
| 5 | the deck in full light | |
| 6 | a glowing corridor | third captain |
| 7 | armour round the hull | |
| 8 | a light from the lift | engine room |
| 9 | a power ring in the deck | fourth captain |
| 10 | a second ring round the ship | |
| 11 | a star over the dome | observatory |
| 12 | relic inlays: amber dots, a line round each room | |
| 13 | a shield that can be switched on ([below](#the-shield)) | |
| 14 | the crown deck on the lift (to look at, nothing can be put there) | fifth captain |
| 15 | gold, and ten towers | |

- **A room that is not open** is switched off: grey, its things in grey lines and dots, and its sign is a lock with the level's number. A tap
  says when it opens and stays out; the crew does not go in, and whoever is in a room that shuts is somewhere else. Check still leads
  into one (and raises the level to show it).
- What is new grows in, softly, and goes the same way. Nothing of it is made before its level is first looked at.
- The names must stay readable: lights on the deck keep away from the names' places, high things stand on the outer ring.
- With the bigger hull the picture goes a little further out (`reachAt`), so all of the ship is in it.

### The shield

Phex 2026-12-28: "not active all the time, but a fancy animation where it activates and you see it grow till done. Also maybe a bit different
looking. gimme ideas". Three were drawn ([shield.jpg](mocks/station/shield.jpg)): A honeycomb, B woven light, C poured from the top. Phex
picked **A**: cells snap in from the rim to the top, it closes with a flash, calms down so the rooms stay easy to see, and
after six seconds opens again. It comes up by itself when level 13 is reached, and by the key **Shield** in the whole ship view. `src/station/shield.js`.

## For an AI that makes one

```
node tools/station/check.mjs --things      what there is, the floor each takes, how large the rooms are
node tools/station/check.mjs --home        a whole file to start from
node tools/station/check.mjs <file>        what is wrong with one, the same as Check on the page
```

Mark what you put in with `"by": "ai"`; what a person changes on the page becomes `"by": "person"`. Then open the file on the page and look at it.
