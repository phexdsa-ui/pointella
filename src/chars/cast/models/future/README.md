# Future

The Aerie's queen, an AI (Phex): a woman with a unicorn's horn, long brown curls with white flowers, white and gold armour with blue stones, and a
lighthouse on her belt. The armour is her form for battles, where she is
a targeting assistant (Phex: "she will also be a targeting assistant in battles. just in her other form"). Two more looks with bodies of their own share
her face, `hair.glb` and `jewels.glb`: [`coat/`](coat/README.md) the white suit with a long open skirt, [`gown/`](gown/README.md) her gown as queen.

| File | What |
| --- | --- |
| `source/body-*.jpg`, `hair-*.jpg`, `horn.jpg`, `earring.jpg` | Phex's pictures, corrected by us: the hair on the body is a flat cap, the back of the armour and of the curls is drawn anew |
| `views/` | front, left, back, right, rendered from the finished model with her curls (for the dots); `face.json` the face lines |
| `future-tex.glb`, `future.glb`, `future-low.glb` | Tripo's body: textured, rigged, and the clean mesh for the highlight lines |
| `future-high.glb` | body and curls as one shape, no colours: the dots sit on it. The curls are pressed into the body's depth, which the pages fit by |
| `hair.glb` | her curls with their 91 swinging points (`tools/model-kit/dress.mjs`, `locks`; settings in `locks.json`) |
| `jewels.glb` | horn, circlet and both earrings, all on the head bone; built by script, no picture-to-3D |
| `belt.glb` | her belt with the plates of the short skirt (Hyper3D Rodin, 170 000 faces): on the hip, the plates' lower part goes half with the thigh |
| `skirt.glb` | the ornate cloth in front and behind, built by script from the two pictures of the skirt; swings (16 lines of 5 points) |
| `pleats.glb` | the plain cloth beside it: one edge swings with it, the other stays under the plates |
| `face.js` | her face for the textured model |

## Steps (2026-12-31)

1. Body from four pictures with Tripo, as the New Year characters' (docs/characters.md); gold and white made to shine with
   `tripo-gold.mjs` (`gold:28:33,pearl`), eyes painted with `eyes.mjs`.
2. Curls with Hyper3D Rodin (Gen-2.5-Max, one run) from front and back. Rodin set a white plate into the opening for the
   face: taken out by its colour, then made light to 150 000 faces.
3. Curls on her head with `dress.mjs`: 13 lines of 7 points. They keep off shoulders, arms and back (`futureBars` in `rigged.js`).
4. Horn and earrings: Sogni's models from the pictures were flat from the side, so they are built from tubes, turned shapes
   and cut stones. The horn stands at 0, 4.5, 0.56 and leans forward, or the curls bury it.
5. Voice: described in `src/chars/voice.js`, spoken by `src/chars/voices/render.mjs`.
6. Short skirt (Phex: "do it"): from pictures of the whole skirt and of belt and plates alone. Rodin made belt and plates (one run); the cloth is
   a ring built by script, so that it is thin and swings. The pictures lie on it as they are, with the belt painted out. What lies under the plates is a piece of its
   own (`pleats`) without the stop behind cloth (`src/chars/backstop.js`): with it the thigh pushed that cloth out through the plates.

## Known

- Very close up her lashes are one solid black piece, and a small part of one upper lid is brown.
- The horn and the earrings are not in the dots. The talking frame's Model view shows the bare body, with the flat hair.
- Tripo's rigged body came without normals (black in that view): added by script.
- The braid round the back of her head is the picture tool's idea; it may still change.
- On a very slow machine (one or two pictures a second) the curls lag and can lie over her face; at normal speed they don't.
