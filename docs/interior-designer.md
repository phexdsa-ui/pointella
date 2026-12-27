# The Interior designer

`games/interior-designer.html`, on the start page under Resources. A tool to furnish a player's station from inside: five rooms round a
corridor, in solid 3D with the dots on them. It changes no rule of a game, and the game does not show an interior yet.

**Phex** (2026-12-27), on a refined copy of our first mock-up drawn only in dots: "fix the chairs and actually make the interior tool - the core
design stays but I think we need a real 3D model for interior design. about same shapes with dot effects". So the rooms, their places, colours
and the way you fly between them are the mock-up's; walls, floors and furniture are solid now. What is not in quotes is a **choice** made while building.

It is the first of the three [studio](studio.md) tools and saves in their file. It is a workshop ([ui-patterns.md](ui-patterns.md)): no rows of buttons.

## What is there

| View | What you do |
| --- | --- |
| The whole ship | Tap a room or its name to fly in. The small deck plan at the top right does the same from anywhere; its middle is the whole ship |
| A room | Drag to turn, pinch to zoom, two fingers to move. Tap the floor twice for the whole ship. The rest of the ship fades to faint dots, and a wall between you and the room lets go |
| The ring | Tap a thing: **Turn**, **Size**, **Colour**, **From level**, **One more**, **Take out**. Drag the thing itself over the floor; it stops at the walls and glows red where it stands in something |
| The shelf (Add a thing) | 23 things in five kinds: Seats, Desks, Dock, Machines, Extras. Tap one, it finds a free place; or drag it into the room |
| The plan (Things) | The room from above with a card for each thing |
| Paint | Floor, walls, trim and lights of a room; of the corridor and hull when the whole ship is shown |
| Levels | The station as it is at ship level 1 to 14, and what is new there. In the tool, what opens later stands there in dots only |
| Check | What stands in something else, in a door or through a wall (wrong), and what nobody can walk to, a tank with no smelter, a ring round nothing, no captain at the start (to look at). Tap one to go there |
| Menu | Three interiors to start from: Home, Lived in, Empty. Save, Open, Copy, Reset |

## The chairs

In the refined mock-up level 14 had five captains over four chairs, at other angles. Here a captain is never placed on its own: **every captain's
chair that is open has one sitting in it**. Home has five on one arc round the table, all looking at it. The middle one is there from the start,
the others open beside it at levels 3, 6, 9 and 14, so the row stays even.

## How it is made

| File | |
| --- | --- |
| `src/station/solids.js` | Solid shapes by code: boxes with bevels, turned outlines, rings. No three.js |
| `src/station/parts.js` | The things: shape, the floor each takes, what moves on it. A new thing is one entry here |
| `src/station/rooms.js` | The rooms and the rules: `tidyInterior`, `checkInterior`, `findPlace`, who can walk where |
| `src/station/interiors.js` | The interiors to start from |
| `src/station/view.js` | `createStation`: draws an interior, for this page and for the game later |

- **The dots**: along the edges of every solid, on the floors, as the bridge's window, the hangar's force field and the dome; the galaxy over its
  table, the melting ore, the reactor's glow; the captains' and the crew's heads. A light runs up through a room now and then.
- A thing looks along its +x. A room's door is at -x, its middle is 0, 0. Pipes from tanks to the nearest smelter come by themselves.
- At most 30 things a room. A thing is half to twice its size.

## For an AI that makes one

```
node tools/station/check.mjs --things      what there is, the floor each takes, how large the rooms are
node tools/station/check.mjs --home        a whole file to start from
node tools/station/check.mjs <file>        what is wrong with one, the same as Check on the page
```

Mark what you put in with `"by": "ai"`; what a person changes on the page becomes `"by": "person"`. Then open the file on the page and look at it.
