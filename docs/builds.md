# Buildings

What a team builds in Last Man Standing, as textured 3D models with glowing dot
highlights, made with Sogni like the Rim ships or built by code in Blender ([ships.md](ships.md), "Made with
Sogni"). Phex picked "buildings" as the next set after the ships.

- **Page**: `games/builds.html`. One key per building, the team colours,
  Highlights, Turn (or drag; two fingers zoom), Play all. `?build=<id>`, `?team=<id>`, `?tour=1`.
- **List**: `src/builds/builds.js` (`BUILDS`). A new building is its folder
  `src/builds/models/<id>/` (README.md with its steps, `source/picture.jpg`,
  `<id>.glb`, `<id>-low.glb`) plus an entry there; the page and its test read the list.
- **Loading**: `loadModel(entry, files, material)` in `src/ships/load-ship.js`,
  the same loader the ships use. `teamShip(..., { paint: false })` keeps a
  model's own glow colours in a team (the warp portal's swirl).

| Building | In the game | Look |
| --- | --- | --- |
| Station | the team's station | tower, wheel with six spokes, lights round the rim |
| Turret | the turret | twin barrels on an eight-sided plate |
| Warp portal | the warp portal | upright gate, lilac and blue swirl, open from behind |
| Drill | the drill | lattice tower on an asteroid with ore veins |
| Solar array | the solar array | mast with an amber lamp, two big panels |
| Gas reactor | the gas reactor | reactor ring round a chimney, four lilac gas spheres |
| Shipyard | the shipyard | open dock under three arches, a ship half built, a yellow crane |
| Veil anchor | the veil anchor | obelisk with a white orb, three floating blue rings |
| Suppression network | on a beaten planet | six pylons round a caged magenta sphere |
| Deep mining rig | planet upgrade | derrick over a glowing drill, a silo |
| Orbital dock | planet upgrade | landing ring on a column, two ships parked |
| Defence grid | planet upgrade | bunker with a gun dome and a blue shield ring |
| Ancient gate | core ruin | stone ring, magenta swirl, steps |
| Ancient forge | core ruin | stepped pyramid, a plasma sphere in claws |
| Ancient beacon | core ruin | stone tower with an amber crystal |
| Ancient bastion | core ruin | round stone fort, two bronze twin guns |
| Aerie | your team's harbour | ring on eight spokes round a spire, a pier with six berths, a gate; built in Blender ([blender.md](blender.md)) |
| Rift anchor | Rift Breach: hold it to push the front | a dark plate, three claws round a lilac crystal; here at level 3, with shield masts, gun, mending ring and crane; built in Blender |
| Headquarters | Rift Breach: take the other team's | stepped slate roofs, six towers, three triple guns, an amber dome under an aerial; built in Blender |
| The Vault | the core's boss | twenty plates in ivory, gold and black, a gold cage and a rose crystal inside, gold and rose lights running along its edges, light beams out of its gaps; built in Blender |
| Wrecked ship | not one you build | our heavy cruiser, torn open, engines dead |

Station, Turret, Warp portal, Drill, Solar array, Gas reactor, Shipyard, Suppression network, Orbital dock and Defence grid are built by code in Blender since 2026-12-29 (`tools/blender/builds.py`; Phex:
"buildings and dice ships"), after the same design pictures: dark worn steel, thin lines of light in the team's colour, warm windows. On the page the portal's swirl and the network's plasma turn.

A model whose file says what is metal (those built in Blender) mirrors a room on the page.

All but the wreck follow the game's own designs (`games/lms/struct-art.js`), so they
read as the same buildings. The map draws light
versions of them ([lms/model-ships.md](lms/model-ships.md), "Buildings"). The full
ones are for close-ups (scenes, trailers, the page of a team's buildings); that is
a later step.

Choices made while building, for Phex to confirm: a page of their own next to
Ships, the wreck made from our own heavy cruiser, team colour on the lights only, one
look for all four ancient ones (dark stone, bronze, magenta lines) so they stand
apart from what teams build.

Tests: `tests/test-builds.html` (every building in the list, with touches) and
the buildings lines in `tests/test-viewers.html` (nothing overlaps).
