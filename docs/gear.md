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
| Big Torque, a wrench as tall as she is | Nova | hand | built |
| Admiral's boards, gold epaulettes | Marek | shoulders | built |
| Farsight, a lens over one eye | Rook | head | built |
| Keep Away, long chrome spikes | Nyx | shoulders | built |
| Last Word, a long duelling gun | Vesper | hand | built |
| Honigfass, a honey barrel with a tap | Bärchen | back | built |
| Mindcrown, crystals floating round her head | Delinda | head | built |
| Sunburst, a halo of golden dots | Ivan | head | built |
| Failsafe cell, a cracked teleporter battery | Jade | back | built |

![The twelve shared pieces](mocks/gear/shared.jpg)

| Shared piece | Slot | Rarity | From | State |
| --- | --- | --- | --- | --- |
| Dot visor | head | common | any treasure | built |
| Crystal crown | head | epic | crystal spider | built |
| Steel pads | shoulders | common | any treasure | built |
| Scale pads | shoulders | rare | star wyrm | built |
| Jaw pads | shoulders | rare | void maw | built |
| Jetpack | back | rare | any treasure | built |
| Kraken arms | back | legend | kraken | built |
| Wing banner, with the Wing's crest | back | none | being in a Wing | built |
| Light blade | hand | epic | any treasure | built |
| Lantern | hand | common | any treasure | built |
| Watcher's eye | beside you | epic | watcher | built |
| Hive drone | beside you | rare | hive queen | built |

**Getting it.** You pick one of the ten as your **commander**. A Commander tab in the Hangar
([lms/wings.md](lms/wings.md)) dresses them; others see them as your profile picture if you want. Shared pieces
come out of treasures as the ship looks do (copies are dust, 10 dust buy one); a signature piece comes from
winning one monster fight with that character as your commander. Schemes are free. No money, no fighting bonus.

**Steps.** 1 the trial on the Characters page (**built**: three pieces, six schemes, on Spike, Nova and
Bärchen). 2 the other 19 pieces, and colours for all ten (**built**; Phex: "do them"). 3 the commander and the
Hangar tab (**built**; Phex: "go"). 4 earning online.

## On the Characters page

`games/rigged.html`: an **Outfit** key for all ten characters, in the textured look (Jade, who has none, in
dots). Its keys take the moves' place while it is on, so the picture keeps its room: a tab for each slot (a
small amber dot: something is worn there) with that slot's pieces, and a tab with the schemes and the glow. Everything is unlocked
there. What each one wears there is kept on the device (`localStorage` `pointella-outfits`). `?outfit=1` opens the
keys, `?who=punk-man&gear=visor,amp&scheme=ember&glow=sky` dresses one from a link (the pieces' ids: `GEAR`).

## Your commander in the Hangar

The last tab of the Hangar in Last Man Standing ([lms/wings.md](lms/wings.md)). A shirt disc under your frame opens
it straight away, in every mode; so does `lms.html?hangar=commander`.

- **Who you are**: ten names; a tap makes that one your commander, drawn large at the left (upright: on top). A drag
  turns them. Below the names a tab for each slot and one for the colours, as on the Characters page.
- **In my frame** (key under the character): their head and shoulders become the picture in your frame, and a new
  one is made with every change. Tapped again, your own photo is back; a new photo or "No picture" also takes them
  out. Others do not see it yet, as with a photo.
- **Everything is open for now** (**choice**): locks come with earning (step 4), so nobody has to wait for them.
- **The banner** shows your own Wing's crest when you are in one.
- **Kept on the phone** (**choice**), in the game's own `lms.commander`, apart from what the Characters page keeps:
  there everything stays open for trying on.
- three.js and a character (about 5 MB) load only when the tab is opened, and are freed when it is left.

Code: `games/lms/commander.js` (what is kept), `games/lms/commander-view.js` (the tab),
`src/chars/gear/stage.js` (one dressed character on a picture of its own, and the portrait). Test:
`tests/test-lms-commander.html`. The app downloads characters and gear one by one, when they are looked at
(bundle `commander`, [resources.md](resources.md)).

## How it works

| File | What |
| --- | --- |
| `gear.js` | the pieces, the schemes, the glows, nudges for one character (`FIT`); what may be worn (`cleanOutfit`, `toggleGear`) |
| `pieces.js` | measures a body, makes each piece in its size and puts it where it sits (`PLACE`); the pieces with no file (`DRAWN`) |
| `wear.js` | `createOutfit(c, who)`: hangs them on what `buildTextured` made, and the colours |
| `dots.js` | the same for a character in dots: the pieces turned into dots on the same bones, the colours laid on his dots |
| `paint.js`, `models/<id>/paint.png` | the colour maps, made by `bake-paint.mjs`, never edited |
| `models/` | the pieces' models, 1 wide and the flat side or the front to +z (a pad: its outer side to +x; a thing for the hand: 1 tall); `source/` the pictures they were made from |

- **A piece is stiff and hangs on one bone** (`Head`, `Spine02`, `R_Hand`), so it follows every move. Its place and
  size are measured on the body at rest: the face's width and front at the eyes, how far the back reaches (also over
  a pack that is there already), the top of each shoulder, the closed fist. Nudges for one character: `FIT`.
- **Shoulder pads** are one model, mirrored. They hang on the collarbones and turn half as far as the arm does, so a
  raised arm does not go through them.
- **In the hand**: the right hand's fingers close round it (`actor.grip`). A blade or a wrench points down and
  forwards from the fist; the lantern hangs upright in every move.
- **Beside you**: the drone and the eye fly beside the left ear, bob, and follow the chest.
- **Drawn, with no file**: the visor (a band of dark glass, three rows of dots, the eyes showing through), the
  light blade, the banner (its cloth waves; the crest is the Wing's, `createOutfit(c, who, { crest })`, until then a
  sample), Mindcrown's crystals, Sunburst's rings of dots.
- **Jade in dots**: his dots are never swapped, only recoloured (trousers suit; boots, gloves and harness trim), and
  a piece adds its own after them. What hangs or flies stays still on him.
- **The colours**: the map says which spots of the texture are **suit** (red) and which **trim** (green); the
  shader gives them the new colour and keeps each spot's own light and dark, so folds and wear stay. Skin, hair,
  faces, fur and badges are in neither. Colour alone cannot tell them apart (a first try painted lips and
  hands), so `bake-paint.mjs` also knows which bone each spot belongs to.
- **The glow**: the highlight dots, the visor's dots and the blue lights on a piece take the scheme's glow, or the
  one picked on its own. A lamp with a colour of its own (honey, the lantern, the red eye) keeps it (`lamp`).

![Schemes tried on pictures, before building](mocks/gear/colours.jpg)

## Making a piece

1. A picture: one object, three-quarter view, plain light ground, no person, no flames, no text (Sogni, Z-Image
   Turbo). Keep it in `models/source/`.
2. A model from that one picture (Sogni, Pixal3D, 60 000 faces, a 2K texture; 2 to 3 minutes).
3. `bake-piece.mjs` stands it upright and shrinks it to about 20 000 faces and 0.5 MB (usage at its top). Used:
   jetpack `{"up":"min","flipZ":1,"gain":1.05,"cut":0.44}` (the cut drops two hooks), amp `{"flipZ":1,"gain":1.3}`.
   A thing with no flat side is turned by hand with `turn`, all of them with `"err":0.02`:

   | Piece | Settings |
   |---|---|
   | crown | `"turn":[0,16,0],"gain":1` |
   | bee | `"turn":[40,8,9],"gain":0.95` |
   | lantern | `"turn":[0,-3,0],"unit":"y","gain":1.2,"keepZ":[0.1,1]` (its loose handle goes, drawn in code) |
   | kraken | `"turn":[0,8,0],"gain":0.75,"cut":0.2` |
   | barrel | `"turn":[158,7,3],"gain":0.85,"keepZ":[0,0.935]` |
   | cell | `"turn":[180,3,0],"gain":1,"keepZ":[0,0.75]` |
   | farsight | `"turn":[30,8,0],"gain":1` |
   | scale | `"turn":[115,0,0],"gain":1` |
   | steel | `"turn":[115,0,0],"gain":1.8` |
   | spikes | `"turn":[90,0,0],"gain":1` |
   | torque | `"turn":[0,-11,0],"unit":"y","gain":1` |
   | lastword | `"turn":[174,-65,58],"unit":"y","gain":1` (barrel up, handle to +z) |

   What came out shredded (the Watcher's eye, Marek's epaulettes, the jaw pads) is drawn in `pieces.js` instead.
   Steel pads: words alone gave helmets, so their picture is an edit of the scale pad's.
4. An entry in `GEAR` and an icon ([icons.md](icons.md)). Look at it on every character from behind and the side.

A new character's colours: a rule in `bake-paint.mjs`, then
`node src/chars/gear/bake-paint.mjs --three <node_modules/three> <id>`.
