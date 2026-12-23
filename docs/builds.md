# Buildings

What a team builds in Last Man Standing, as textured 3D models with glowing dot
highlights, made with Sogni like the Rim ships ([ships.md](ships.md), "Made with
Sogni"). Phex picked "buildings" as the next set after the ships.

- **Page**: `games/builds.html`. One key per building, the team colours,
  Highlights, Turn (or drag), Play all. `?build=<id>`, `?team=<id>`, `?tour=1`.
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
| Wrecked ship | not one you build | our heavy cruiser, torn open, engines dead |

The first four follow the game's own designs (`games/lms/struct-art.js`), so they
read as the same buildings. The map draws light
versions of them ([lms/model-ships.md](lms/model-ships.md), "Buildings"). The full
ones are for close-ups (scenes, trailers, the page of a team's buildings); that is
a later step.

Choices made while building, for Phex to confirm: a page of their own next to
Ships, the wreck made from our own heavy cruiser, team colour on the lights only.

Tests: `tests/test-builds.html` (every building in the list, with touches) and
the buildings lines in `tests/test-viewers.html` (nothing overlaps).
