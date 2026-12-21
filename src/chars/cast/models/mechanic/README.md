# Mechanic

A hangar mechanic in a blue and charcoal work suit.

| File | What |
| --- | --- |
| `source/first-picture.jpg` | Phex's first picture (kneeling at an engine, cut at the thighs) |
| `source/prompt.txt` | the prompt for Tripo's image generation, with the first picture as reference |
| `source/a-pose.png` | the full-body A-pose picture that came out of it (Phex, 2026-12-21) |
| `views/` | front, left, back, right made by Tripo from the A-pose picture; `face.json` the face lines |
| `mechanic-high.glb` | high poly, about 1 million faces, no texture |
| `mechanic-low.glb` | smart low poly, about 10 000 quads |
| `mechanic.glb` | the low poly rigged, 78 bones |
| `mechanic-tex.glb` | the high poly textured by Phex on the Tripo website (2026-12-21), shrunk for the site: 4K JPEG texture, about 340 000 triangles, compressed (4.2 MB; the website's file was 51 MB) |

| `media/` | renders for publishing: `turntable.mp4` (1080, 8 s) and front, three-quarter, side, back stills (1024 here; 2048 PNGs were sent to Phex), the textured model with the glowing highlights |

## Steps

1. Tripo can't change a pose from a picture, and the first one had no legs: Phex
   made `a-pose.png` on the Tripo website with `prompt.txt`.
2. Then the warrior's recipe through the connector: four views, HD v3.5 detailed
   without texture (1M faces), smart low poly (quads, 10 000), rig (biped).
3. Face lines measured on a front render of the high poly's head.

About 95 to 105 credits (2026-12-21).

Her lips are closed in the picture, so the talking jaw tears them a little.
New characters are made with the lips slightly parted
(`../new-character-prompt.txt`, docs/characters.md, step 0).
