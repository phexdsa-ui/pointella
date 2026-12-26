# Monsters and space whales

Phex (2026-12-23): "monsters and spacewhales next. high quality ones". Six
monsters and three whales as textured 3D models, made with Sogni
([model-kit.md](model-kit.md)), that move.

- **Page**: `games/beasts.html`. One key each, Move, Highlights, Turn (or drag; two fingers zoom),
  Play all. `?beast=<id>`, `?tour=1`.
- **List**: `src/beasts/beasts.js` (`BEASTS`). A new one is its folder
  `src/beasts/models/<id>/` (README.md with its steps, `source/picture.jpg`,
  `<id>.glb`, `<id>-low.glb`) plus an entry; the page and its test read the list.
- **Quality**: about 300,000 faces and a 2048 px texture with fine relief and
  shine (5 to 10 MB each) on the page. The map's light versions have about
  20,000 to 38,000, 6,000 and 1,500 faces, 1024 px and the relief: 0.7 to
  1.4 MB each, all nine about 11 MB, downloaded once.

| Who | Look | How it moves |
| --- | --- | --- |
| Kraken | horned shell, eight clawed arms | arms sway |
| Void maw | spiked body round one wide mouth | breathes |
| Star wyrm | scaled dragon, curled round its treasure | sways |
| Hive queen | a hill of flesh and glowing eggs, horned head, scythe claws | breathes |
| Crystal spider | body and legs of crystal | legs stir |
| Watcher | one great eye, small ones on stalks | stalks sway |
| Whale calf | round, spots of light | tail and fins beat |
| Space whale | dark, long fins, lights along its side | tail and fins beat |
| Elder whale | crystals growing on its back | tail and fins beat, slowly |

They have no bones: `movedGLSL` bends the mesh in the vertex shader, the same
code on the page and on the map.

## Effects

Phex: "well guess the monsters will need real effects", then "they look a bit
lost in space ... like the spider should have her feet on glowing rifts in the
space". Drawn per pixel on the GPU (`games/lms/fx-gl.js`), one rectangle an
effect, laid in its place among the map's dots and ships (`gl-dots.js`,
`glFx`); put together a monster at a time in `games/lms/monster-fx.js`. No game
state: everything runs off the clock, so no rule or message changed.

| Monster | Where it lives | While nobody fights it | Its attack |
| --- | --- | --- | --- |
| Crystal spider | eight glowing rifts, one under each foot, a web between | taps a foot, light runs out | a web flies out and tightens, venom rains and smokes |
| Kraken | a torn hole in space with a glowing lip | arms sway over the edge; now and then it sinks into the hole and rises again | an armoured arm rises, slams down, a shockwave |
| Void maw | turning dust and broken rock | breathes; a rock comes loose, drifts in and is swallowed with a flash | a whirl drags light and wreckage in, then it swallows |
| Star wyrm | a nest of glowing dust round its treasure | breathes smoke, lifts its head and looks round | a stream of flame sweeps over the fleet |
| Hive queen | living flesh creeping over the ground: roots with light running through them, egg pods between (Phex: "more like a biomass") | wasps circle her | wasps dive and burst where they sting |
| Watcher | a ring of broken stones | a searching light, its eyes blink one by one | lightning gathers, then a beam cuts across |

- **All of them**: sparks where a fleet's shots land, more from more ships; ragged
  fire round it in its rage; its family as small models of itself; it cracks,
  burns and bursts when beaten; a cloud opens when it is back.
- **Calm ones look towards you**, a little to one side, instead of turning round
  and round.
- Sinking and lifting the head stop as soon as a fleet attacks (`calm`, 0 to 1, in
  `view.js`); the watcher's eyes (`EYES` in `beasts.js`) are measured on its model
  like the spider's feet.
- The spider's feet (`FEET` in `beasts.js`, measured on her model) stay put while
  her body bobs. A new model of her needs them measured again.
- Without WebGL2, with `?gl=0` or `?ships=0`: the attacks in dots as before
  (`battle-fx.js`), no places.

Choices made while building: every look and colour, the timings, the sizes.
Checked by `tests/test-monster-fx.html`.

## On Last Man Standing's map

- `drawMonster` (`games/lms/monsters.js`) draws the model once it is loaded, else
  the dots as before (also with `?ships=0`). A monster turns smoothly towards
  the fleet it fights. Its health ring, treasure, name and attack are as before.
- **Whales** (`games/lms/whales.js`) swim round the sun in every Chill system: a
  mother with her calf, and in about one system in three an elder, further out.
  Where they are comes from the system and the game's clock alone, so every
  player sees them in the same place and nothing is saved or sent. Rings of dots
  in front of them are their song.
- Whales are to look at: no rule knows them. Feeding them for treasure stands in
  the galaxy plan ([lms/galaxy.md](lms/galaxy.md)) and is a later step.

Choices made while building, for Phex to confirm: every look, the sizes, the
curled wyrm, whales in every system and how many.

Checked by `tests/test-beasts.html`.
