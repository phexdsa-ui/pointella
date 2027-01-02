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
- **Ivan** has no shoulder pieces: his own gold plates are there. (Hands and back are free since his new
  model, 2026-12-23; before, he had the head and the drone only.) His colours: the dark leather is the suit, the gold of guards and boots the trim (a choice).
- **Doge** (Phex, 2026-12-24: "add him to brawl and get gear") wears all twelve shared pieces and his own chart. His colours: the navy of blazer and trousers is
  the suit, the yellow hoodie and the green of his shoes the trim. That he is a commander in Last Man Standing too (a character's own piece is
  earned there), the piece and the colours are choices.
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
| To the Moon, a rising chart of light with a golden moon | Doge | back | built |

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

**The Christmas set** (Phex, 2026-12-24: "i need christmas gear"): a piece for every slot and a red and white scheme, "Christmas".
What the pieces are, that everyone has them from the start and that they stay all year are choices. All are drawn in code (`christmas.js`), so they load at once.

![The Christmas set](mocks/gear/christmas.jpg)

| Piece | Slot |
| --- | --- |
| Santa hat | head |
| Fir pads, twigs with snow, baubles and small lights | shoulders (not Ivan) |
| Sack of presents | back |
| Candy cane, held like a walking cane | hand |
| Little reindeer with a shining nose | beside you |

A piece marked `gift` in `GEAR` is everyone's: in no treasure, without a price (`ownsGear`).

**Getting it.** You pick one of the characters as your **commander**. A Commander tab in the Hangar
([lms/wings.md](lms/wings.md)) dresses them; others see them as your profile picture if you want. Shared pieces
come out of treasures as the ship looks do (copies are dust, 10 dust buy one); a signature piece comes from
winning one monster fight with that character as your commander. Schemes are free. No money, no fighting bonus.

**Steps.** 1 the trial on the Characters page (**built**: three pieces, six schemes, on Spike, Nova and
Bärchen). 2 the other 19 pieces, and colours for all ten (**built**; Phex: "do them"). 3 the commander and the
Hangar tab (**built**; Phex: "go"). 4 earning online, and others seeing your commander (**built**; Phex: "last step").

## On the Characters page

`games/rigged.html`: an **Outfit** key for all characters, in the textured look (Jade, who has none, in
dots). Its keys take the moves' place while it is on, so the picture keeps its room: a tab for each slot (a
small amber dot: something is worn there) with that slot's pieces, and a tab with the schemes and the glow. Everything is unlocked
there. What each one wears there is kept on the device (`localStorage` `pointella-outfits`). `?outfit=1` opens the
keys. A hat or a crown gets its room: the camera goes back by what stands over the head (`outfit.over`). `?who=punk-man&gear=visor,amp&scheme=ember&glow=sky` dresses one from a link (the pieces' ids: `GEAR`).

## Your commander in the Hangar

The last tab of the Hangar in Last Man Standing ([lms/wings.md](lms/wings.md)). A shirt disc under your frame opens
it straight away, in every mode; so does `lms.html?hangar=commander`.

- **Who you are**: eleven names; a tap makes that one your commander, drawn large at the left (upright: on top). A drag
  turns them. Below the names a tab for each slot and one for the colours, as on the Characters page.
- **Without gear and colours** Vesper, Nyx and Ivan stand there in their new outfits ([characters.md](characters.md#who-wears-what-where)). The first piece brings the body it was made for, and the coat is back
  when the last one comes off.
- **In my frame** (key under the character): their head and shoulders become the picture in your frame, and a new
  one is made with every change. Tapped again, your own photo is back; a new photo or "No picture" also takes them
  out. While it is on, others in the galaxy see your commander (below); a photo of your own stays on the phone.
- **A piece that is not yours** is dim. A tap tries it on and says how to get it; nothing of that is kept, sent or put
  in your frame (**choice**). A shared one shows its price: a second tap buys it when you have the 10 dust.
- **The banner** is yours while you are in a Wing, with its crest.
- **Kept on the phone**, in the game's own `lms.commander`, apart from what the Characters page keeps: there everything
  stays open for trying on. Online the one you are is on the server too, so a new phone gets them back (**choice**:
  only the one you are, not the outfits of the others).
- three.js and a character (about 5 MB) load only when the tab is opened, and are freed when it is left.

Code: `games/lms/commander.js` (what is kept), `games/lms/commander-view.js` (the tab),
`src/chars/gear/stage.js` (one dressed character on a picture of its own, and the portrait). Test:
`tests/test-lms-commander.html`. The app downloads characters and gear one by one, when they are looked at
(bundle `commander`, [resources.md](resources.md)).

## Earning gear

Only in the galaxy online, as treasures are ([lms/wings.md](lms/wings.md)). `games/lms/treasure.js`:

- **The eleven shared pieces** are loot like the ship looks (`gear-<piece>`, slot `gear`): their rarity and their
  monster's lean as in the plan, a copy is dust, 10 dust buy one.
- **A character's own piece** (`OWN`) is in no treasure and has no price. Everyone who fought a monster that goes down
  gets the piece of the commander they are, once; a merc's fight counts for its renter, as treasures do.
- **The server decides**: it draws the loot, sees the won fights and keeps what you own.

## Others see your commander

Only while "In my frame" is on (**choice**: one key for both).

- **On the map**: a small round picture under your name, ringed in dots of your colours, when someone is close enough in
  (a mothership 20 px or more, **choice**). Not under your own.
- **In the Wing page**: before a member's name.
- **A tap on either** shows them large, dressed, with the person's name and what they wear (`commander-card.js`). While
  you are sending something somewhere (a mode is on) the tap on the map stays that.
- The small pictures are ready ones, bare (**choice**): dressing one means loading a character of about 5 MB, so that
  waits for the tap. `src/chars/gear/portraits/`, made by `portraits.mjs`; make them again when a character changes.
- **Only names of pieces travel**, never a picture: nobody can send others an image. The server takes off what is not
  theirs before anyone sees it.

Messages: `commander` (who you are, `show`), `cmd` in the seat news and the Wing page, `cmds` and `commander` in a start,
`won` in `looks`. `VERSION` .24, the rules unchanged. Tests: `tests/test-lms-commander-online.html` (the page with the
real server code), `server/test/wings.test.js`.

## How it works

| File | What |
| --- | --- |
| `gear.js` | the pieces, the schemes, the glows, nudges for one character (`FIT`); what may be worn (`cleanOutfit`, `toggleGear`) |
| `pieces.js` | measures a body, makes each piece in its size and puts it where it sits (`PLACE`); the pieces with no file (`DRAWN`) |
| `christmas.js` | the Christmas set, drawn; many small shapes of one colour are one mesh (`heap`), so a piece stays a few draws |
| `wear.js` | `createOutfit(c, who)`: hangs them on what `buildTextured` made, and the colours |
| `clear.js` | keeps what the hand holds out of the body, after every pose (below) |
| `dots.js` | the same for a character in dots: the pieces turned into dots on the same bones, the colours laid on his dots |
| `paint.js`, `models/<id>/paint.png` | the colour maps, made by `bake-paint.mjs`, never edited |
| `models/` | the pieces' models, 1 wide and the flat side or the front to +z (a pad: its outer side to +x; a thing for the hand: 1 tall); `source/` the pictures they were made from |

- **A piece is stiff and hangs on one bone** (`Head`, `Spine02`, `R_Hand`), so it follows every move. Its place and
  size are measured on the body at rest: the face's width and front at the eyes, how far the back reaches (also over
  a pack that is there already), the top of each shoulder, the closed fist. Nudges for one character: `FIT`.
  A long muzzle's eyes lie far behind its nose, so its `depth` (`face.js`) says how far back the face is measured.
- **Shoulder pads** are one model, mirrored. They hang on the collarbones and turn half as far as the arm does, so a
  raised arm does not go through them.
- **In the hand**: the right hand's fingers close round it (`actor.grip`). A blade or a wrench points down and
  forwards from the fist; the lantern hangs upright in every move.
- **Never through the head**: see below.
- **Beside you**: the drone and the eye fly beside the left ear, bob, and follow the chest.
- **Drawn, with no file**: the visor (a band of dark glass, three rows of dots, the eyes showing through), the
  light blade, the banner (its cloth waves; the crest is the Wing's, `createOutfit(c, who, { crest })`, until then a
  sample), Mindcrown's crystals, Sunburst's rings of dots, Doge's chart (its candles breathe, the moon turns).
- **Jade in dots**: his dots are never swapped, only recoloured (trousers suit; boots, gloves and harness trim), and
  a piece adds its own after them. What hangs or flies stays still on him.
- **The colours**: the map says which spots of the texture are **suit** (red) and which **trim** (green); the
  shader gives them the new colour and keeps each spot's own light and dark, so folds and wear stay. Skin, hair,
  faces, fur and badges are in neither. Colour alone cannot tell them apart (a first try painted lips and
  hands), so `bake-paint.mjs` also knows which bone each spot belongs to.
- **The glow**: the highlight dots, the visor's dots and the blue lights on a piece take the scheme's glow, or the
  one picked on its own. A lamp with a colour of its own (honey, the lantern, the red eye) keeps it (`lamp`).

![Schemes tried on pictures, before building](mocks/gear/colours.jpg)

## Never through the head

Phex (2026-12-26): "could we also solve the issues with weapons going through heads". The moves were recorded with
empty hands and a piece hangs stiffly on the hand, so a fist beside the chin put the blade through the skull (the
blade in about 7 of 100 pictures over all moves). `clear.js` mends it after every pose, on every character and in every move, also
new ones: `outfit.tick` does it, so whoever draws a dressed character has it.

- **The body** is a few simple solids, measured once on the figure at rest: how far the head and each part of the
  trunk reach in every direction, round bars for the arms and legs, and the ground.
- **The wrist turns** just far enough for the piece to pass with a little air, at most 70 degrees. It stays on the side
  it is on and glides there, faster while the piece is in the body. Where the move is fine nothing changes.
- **The arm swings out** a little too (at most 34 degrees) where the wrist is not enough: Doge's and Bärchen's big
  heads, and the lantern, which hangs upright whatever the wrist does.
- **What stays**: single pictures in very quick moves, and moves that press the hand to the body (sit ups, a roll, golf).
  The lantern, which cannot be turned, touches a leg now and then.
- `ground` in `createOutfit`: Brawl's floor, since a ducking body sinks against it.
- It costs about 0.1 to 0.4 ms a character on a computer; a phone is not measured yet.
- Tests: `tests/test-gear-clear.html` (every character and piece), `tests/test-gear-clear-play.html` (the pages, Brawl). `outfit.clear.off = true` shows a move as it was recorded, `clear.measure()` says how deep the piece is.

Choices made while building: the air it keeps, how far wrist and arm may go, and that only the piece in the hand is
cleared (not wings or a cape against the arms). The Character designer ([designer.md](designer.md)) finds those too, and sets by hand how a
piece sits or is held (`fits.js`).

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
