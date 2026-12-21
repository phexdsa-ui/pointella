# Warrior

The blond warrior with cape, cross and gun. First character made with the
high poly and retopology workflow (docs/characters.md, "Models made with Tripo").

| File | What |
| --- | --- |
| `source/picture.png` | Phex's picture (2026-12-20) |
| `views/` | front, left, back, right made by Tripo from the picture (`left` faces screen-right); `face.json` the face lines (nose depth `null`: found by a ray) |
| `warrior-high.glb` | high poly, about 1 million faces, no texture: the dots sit on it |
| `warrior-low.glb` | Tripo's smart low poly, about 10 000 quads: the highlight lines come from it |
| `warrior.glb` | the low poly rigged, 78 bones |
| `warrior-tex.glb` | the high poly textured by Phex on the Tripo website (2026-12-21), shrunk for the site: 4K JPEG texture, about 340 000 triangles, compressed (5.5 MB; the website's file was 85 MB) |

## Steps (Tripo connector, 2026-12-20)

1. Four views from the picture (multiview image generation).
2. Model from the four views: HD v3.5, geometry detailed, no texture, face limit 1 000 000.
3. Smart low poly, quads, 10 000 faces, no bake (40 credits).
4. Rig, biped (Tripo's skeleton).
5. Face lines measured on a front render of the high poly's head.

About 95 to 105 credits in all (the views step not priced).

The pose: he holds a cross and a gun and wears a cape, so the rig is stiff there.
