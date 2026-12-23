# Mechanic

A hangar mechanic in a blue and charcoal work suit.

| File | What |
| --- | --- |
| `source/first-picture.jpg` | Phex's first picture (kneeling at an engine, cut at the thighs) |
| `source/prompt.txt` | the prompt for Tripo's image generation, with the first picture as reference |
| `source/a-pose.png` | the full-body A-pose picture that came out of it (Phex, 2026-12-21) |
| `views/` | front, left, back, right made by Tripo from the A-pose picture; `face.json` the face lines |
| `mechanic-high.glb` | the shape for the dots, 1 million faces, no texture |
| `mechanic-low.glb` | 20 000 triangles, for the highlight lines |
| `mechanic.glb` | 40 000 triangles with the skeleton, 53 bones |
| `mechanic-tex.glb` | 340 000 triangles with the 4K colour (5 MB), all of them kept round the lips and the eyes |
| `media/` | renders for publishing: `turntable.mp4` (1080, 8 s) and front, three-quarter, side, back stills (1024 here; 2048 PNGs were sent to Phex), the textured model with the glowing highlights. Still the first model, made with Tripo |

## Steps

1. Tripo can't change a pose from a picture, and the first one had no legs: Phex
   made `a-pose.png` on the Tripo website with `prompt.txt`.
2. Her model comes from Hyper3D Rodin since 2026-12-23 (Phex: "yes try it"): `a-pose.png` alone, Gen-2.5 Max.
   Phex made the colour again on the website (its first eyes were grey smudges) and the skeleton there ("Human").
3. Rodin painted her eyes beside the lids of its own shape, so she stared. The irises and the whites were painted
   again into the colour, brown as in the picture and fitted to the lids.
4. `tools/model-kit/rodin-character.mjs` made the four files.
5. Face points in `face.js` and the dots' lines in `views/face.json` measured again. `jawWidth` keeps her earrings
   still while she talks.

Known marks: the lashes are solid strips, and there are small pits on her right cheek.
The model before this one was made with Tripo from the same picture (2026-12-21); it is in the git history.
