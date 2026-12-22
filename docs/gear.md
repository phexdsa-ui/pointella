# Gear and colours for the characters

What the characters ([characters.md](characters.md)) can wear: pieces that hang on them, and colour schemes.
Looks only, never a rule of a game. Code: `src/chars/gear/`. Test: `tests/test-gear.html`.

**Phex** (2026-12-22): "i assume an outfitting system for our charcters would be too hard?", then "colors and
attachables yes. plan some gear", and on the plan: "all fine as planned". Whole new outfits and clothes to mix
are not part of it. What is not in quotes is a **choice** made while planning or building.

## The plan

Five slots: head, shoulders, back, hand, and a drone beside you. One piece a slot.

- **No closed helmets**: they would hide the talking mouth and cut through Spike's mohawk, Nova's curls and
  Vesper's ponytail.
- **Ivan** has the head and the drone only: his hands, shoulders and back are full.
- **Bärchen** wears one shoulder pad, on the side without the mechanical arm.

![The ten signature pieces](mocks/gear/signature.jpg)

| Signature piece (that character only) | Who | Slot | State |
| --- | --- | --- | --- |
| Loudmouth, a guitar amp | Spike | back | built |
| Big Torque, a wrench as tall as she is | Nova | hand | |
| Admiral's boards, gold epaulettes | Marek | shoulders | |
| Farsight, a lens over one eye | Rook | head | |
| Keep Away, long chrome spikes | Nyx | shoulders | |
| Last Word, a long duelling gun | Vesper | hand | |
| Honigfass, a honey barrel with a tap | Bärchen | back | |
| Mindcrown, crystals floating round her head | Delinda | head | |
| Sunburst, a halo of golden dots | Ivan | head | |
| Failsafe cell, a cracked teleporter battery | Jade | back | |

![The twelve shared pieces](mocks/gear/shared.jpg)

| Shared piece | Slot | Rarity | From | State |
| --- | --- | --- | --- | --- |
| Dot visor | head | common | any treasure | built |
| Crystal crown | head | epic | crystal spider | |
| Steel pads | shoulders | common | any treasure | |
| Scale pads | shoulders | rare | star wyrm | |
| Jaw pads | shoulders | rare | void maw | |
| Jetpack | back | rare | any treasure | built |
| Kraken arms | back | legend | kraken | |
| Wing banner, with the Wing's crest | back | none | being in a Wing | |
| Light blade | hand | epic | any treasure | |
| Lantern | hand | common | any treasure | |
| Watcher's eye | beside you | epic | watcher | |
| Hive drone | beside you | rare | hive queen | |

**Getting it.** You pick one of the ten as your **commander**. A Commander tab in the Hangar
([lms/wings.md](lms/wings.md)) dresses them; others see them as your profile picture if you want. Shared pieces
come out of treasures as the ship looks do (copies are dust, 10 dust buy one); a signature piece comes from
winning one monster fight with that character as your commander. Schemes are free. No money, no fighting bonus.

**Steps.** 1 the trial on the Characters page (**built**: three pieces, six schemes, on Spike, Nova and
Bärchen). 2 the other 19 pieces, and colour maps for the others. 3 the commander and the Hangar tab. 4 earning
online.

## On the Characters page

`games/rigged.html`: an **Outfit** key for the characters that have a colour map, in the textured look. Its
keys (pieces, schemes, glow) take the moves' place while it is on, so the picture keeps its room. Everything is
unlocked there. What each one wears is kept on the device (`localStorage` `pointella-outfits`).
`?outfit=1` opens the keys, `?who=punk-man&gear=visor,amp&scheme=ember&glow=sky` dresses one from a link.

## How it works

| File | What |
| --- | --- |
| `gear.js` | the pieces, the schemes, the glows, nudges for one character (`FIT`); what may be worn (`cleanOutfit`, `toggleGear`) |
| `wear.js` | `createOutfit(c, who)`: puts them on what `buildTextured` made |
| `paint.js`, `models/<id>/paint.png` | the colour maps, made by `bake-paint.mjs`, never edited |
| `models/` | the pieces' models, 1 wide, the flat side to +z; `source/` the pictures they were made from |

- **A piece is stiff and hangs on one bone** (`Head`, `Spine02`), so it follows every move. Its place and size are
  measured on the body at rest: the face's width and front at the eyes, how far the back reaches (also over a
  pack that is there already), the distance between the shoulders. Only Bärchen needed a nudge.
- **The visor** has no file: a band of dark glass and three rows of dots, the eyes still showing through.
- **The colours**: the map says which spots of the texture are **suit** (red) and which **trim** (green); the
  shader gives them the new colour and keeps each spot's own light and dark, so folds and wear stay. Skin, hair,
  faces, fur and badges are in neither. Colour alone cannot tell them apart (a first try painted lips and
  hands), so `bake-paint.mjs` also knows which bone each spot belongs to.
- **The glow**: the highlight dots, the visor's dots and the lights on a piece take the scheme's glow, or the
  one picked on its own.

![Schemes tried on pictures, before building](mocks/gear/colours.jpg)

## Making a piece

1. A picture: one object, three-quarter view, plain light ground, no person, no flames, no text (Sogni, Z-Image
   Turbo). Keep it in `models/source/`.
2. A model from that one picture (Sogni, Pixal3D, 60 000 faces, a 2K texture; 2 to 3 minutes).
3. `bake-piece.mjs` stands it upright and shrinks it to about 20 000 faces and 0.5 MB (usage at its top). Used:
   jetpack `{"up":"min","flipZ":1,"gain":1.05,"cut":0.44}` (the cut drops two hooks), amp `{"flipZ":1,"gain":1.3}`.
4. An entry in `GEAR` and an icon ([icons.md](icons.md)). Look at it on every character from behind and the side.

A new character's colours: a rule in `bake-paint.mjs`, then
`node src/chars/gear/bake-paint.mjs --three <node_modules/three> <id>`.
