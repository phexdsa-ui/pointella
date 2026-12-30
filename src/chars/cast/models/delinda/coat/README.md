# Delinda's New Year look: the ball gown

Made 2026-12-30 for the New Year film (Phex: "a few more AAA characters, give them full details"; "triple for the characters, golden for the
outfits": bodies by Tripo, clothes and hair by Rodin). Page: `games/rigged.html?who=delinda&coat=1`.

- `source/`: the look and the pictures of the body (front, side, back) and of gown and hair, drawn with Sogni.
- `body.glb`, `body-rigged.glb`, `body-low.glb`, `face.js`, `views/face.json`: Tripo's H3.5 body (tools/model-kit/tripo-body.mjs).
- `skirt.glb`: Rodin's gown with its belt, put on by `outfit.mjs gown.json`. `single` draws the cloth from one side: its dark inside came
  through the folds. `bodice` keeps the blue top on her body when an arm goes up.
- `hair.glb`: Rodin's hair, by `dress.mjs locks.json`. `matt` takes off the shine Rodin gives hair.
- In `rigged.js`: `gownBars` (her buffers) and `soft`: the fine body takes a blend of the light body's weights. With the nearest one only,
  her bare upper arms had cracks when she raised them.

Left: with both arms straight up a little of the bodice's edge stands off below the armpit. Hanging hands can dip into the wide skirt.
