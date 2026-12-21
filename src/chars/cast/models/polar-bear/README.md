# Bärchen

The polar bear man, a starship engineer with a third mechanical arm on his back
(Phex named him). Made with the face rules (docs/characters.md, step 0); the
third arm sits folded over his right shoulder so it rides on the spine and
shoulder bones of the biped rig.

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `views/` | front, left, back, right made by Tripo from the picture (`left` faces screen-right); `face.json` the face lines |
| `polar-bear-high.glb` | high poly, about 1 million faces, no texture: the dots sit on it |
| `polar-bear-low.glb` | Tripo's smart low poly, about 10 000 quads: the highlight lines come from it |
| `polar-bear.glb` | the low poly rigged, biped |
| `polar-bear-tex.glb` | the high poly textured by Tripo from the four views at 4K, shrunk |

## Steps (Tripo connector, 2026-12-21)

1. Four views from the picture (multiview image generation).
2. Model from the four views: HD v3.5, geometry detailed, no texture, face limit 1 000 000.
3. Smart low poly, quads, 10 000 faces, no bake.
4. Rig, biped (Tripo's skeleton).
5. Texture: Tripo's texture step on the high poly from the four views, 4K, lighting taken off.
6. Face lines measured on a front render of the head with a grid round the nose (the
   nostrils' height): his eyes sit 0.52 above it, the mouth 0.22 under it, the chin 0.44.

About 130 credits. He does not talk yet (`draftFace`): the face rig was made for human faces
(brows within half a unit of the nose, a short jaw); a muzzle needs its own reach.
