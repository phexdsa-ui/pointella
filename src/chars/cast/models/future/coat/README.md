# Future's peace look: the white suit

Her suit without plates, with a long skirt open in front and behind (`games/rigged.html?who=future&coat=1`, key **Peace**). Phex: "do it".

- `body.glb`, `body-rigged.glb`, `body-low.glb`, `views/face.json`: Tripo's body from Phex's pictures, with the head of her armour body on it
  (`tools/model-kit/join-head.mjs`, cut .362), so that face, curls and jewels fit both. `body-rigged.glb` keeps its full numbers: packed positions
  move its size into the bones, and `outfit.mjs` then ties the cloth to the wrong ones.
- `skirt.glb`: Hyper3D Rodin (one run), its gold and white brought to hers, put on by `outfit.mjs peace.json`.
- Curls and jewels are the first look's (`../hair.glb`, `../jewels.glb` in `rigged.js`).
