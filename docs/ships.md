# Ships

The ships page (`games/ships.html`, a card on the start page) shows ships made
from Phex's pictures as textured 3D models, drawn as they are, with only
Pointella's glowing dot highlights on top. Phex: "a ships model page for
starters. can we render them with texture and then add our dot style on top
(just the highlights)".

## How a ship is made

1. **Views from the sheet.** Phex's six-view reference sheet already has the
   views Tripo needs: front (nose on), back, and both sides, cut out onto
   white (`src/ships/views/<id>/`). Tripo is made for things that stand
   upright, so the ship goes in as if it stood with its length towards the
   camera: front = nose on, back = tail on, left = the side view with the nose
   to the right (Tripo's "left" faces screen-right), right = the other side.
   All four views are cut at one common scale, so the ship's length and span
   keep their proportions (the frigate's views were each fitted on their own).
2. **Textured model** with Tripo (HD v3.5, detailed shape, about 300 000
   faces, 2K texture): `src/ships/models/<id>.glb`, drawn as it is.
3. **Clean low poly** (Tripo's smart low poly, about 10 000 quads):
   `<id>-low.glb`. The highlights come from its sharp edges (a detailed model
   has creases everywhere), as glowing dots added up, with a slow light
   running along them.
4. **One entry** in `src/ships/ships.js`; the page and its test pick it up.

## The page

Pills for the ships (one row, it scrolls sideways when the fleet is wider than the screen, and the chosen one is scrolled into view), Highlights and Turn at the bottom, drag to turn, the
wheel zooms; it turns slowly by itself. Loading shows the row of progress
dots, as on the rigged characters page. Choices made while building: the
ship scaled to fit the narrower side of the screen, a key light, a blue rim
light and a soft sky light; the highlights in the face's blue, only the edges
(the model's own glowing rings stay in its texture).

## Team colours

Phex: "colors of the team shall be on the ships yes. maybe a ships own color +
a team color part". A ship keeps its own hull colour; its glowing parts (the
bright, bluish spots of its texture: rings, engines, lights) and the dot
highlights take the team colour. The teams are Last Man Standing's (Mint,
Rose, Amber, Lilac, `SHIP_TEAMS` in `src/ships/ships.js`, kept equal to
`games/lms/rules.js` by the test), as pills with their mood dot above
Highlights and Turn; `?team=<id>` picks one. Choice made while building: the
glow is found in the shader by brightness and a blue lean, so any ship whose
lights are drawn bright and cool takes the team colour with no extra file.

Next (planned with Phex, not built): engine trails, weapons by Last Man
Standing's fleet types (frigate: Darts' missiles, destroyer: Lances' beam,
cruiser: Ward's hex shield; the 2D versions are in `games/lms/battle-fx.js`),
hits and bursting into dots, and a Battle button.

## The fleet

| Ship | Made from | Files |
| --- | --- | --- |
| Destroyer (Lances) | Phex's four pictures: front, back and two sides with the nose to the left (one mirrored for the other side); all four cut at one scale, as drawn | `destroyer.glb` (textured, about 300 000 faces), `destroyer-low.glb`, `views/destroyer/` |
| Cruiser (Ward) | Phex's five pictures: front, two sides with the nose to the left (one mirrored); no back view among them, so Tripo guessed the tail; a top view and a three-quarter view not used. Their shaded backgrounds were taken off with rembg | `cruiser.glb` (textured, about 300 000 faces), `cruiser-low.glb`, `views/cruiser/` |
| Frigate | Phex's sheet "curvilinear / gravitational frigate", variant C | `frigate.glb` (textured, about 300 000 faces), `frigate-low.glb`, `views/frigate/` |

## Tests

`tests/test-ships.html` (Resources group), with simulated touches, for every
ship in the list: it loads with its texture and its highlights, is drawn
frame after frame, turns by itself, Turn stops and starts that, a drag turns
it, Highlights hides and shows the dots.
