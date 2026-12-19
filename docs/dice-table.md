# Dice table

`games/dice.html`: real 3D dice (three.js 0.170 + cannon-es 0.20) on a
night table, with Pointella looks. It also ships as its own apps (Pointella
Dice, Pointella Tower; `android/dice/`).

## What it is for

**A helper for real, physical games**, not a game of its own (Phex,
2026-12-13). Judge every feature by that: dice for a board or card game on
the table. "Free tables" give rule helpers (aside tray, turns, score pad,
rounds, turn timer), not rules. Many games must fit: sum of D20 with special
1 and 20, many D6 counting 5+ or 6+, skull/shield/blank dice read
differently by attacker and defender.

## Rules Phex set

- **Never change another die's result.** A fix, a reroll, adding or
  removing a die moves only that die; the others stay locked. Changes that
  could touch other dice: tell before acting.
- **No turning or moving dice after a roll** ("disturbing and creates
  errors"): no square-up, no lay-flat teleport. A die that leans gets a few
  small knocks and falls by itself; if it stays cocked it is marked ↻ and
  only it can be rerolled.
- **A tap on a leaning die never rerolls it** (it goes aside / is picked).
- **Every reroll is a full throw** (from the tower mouth or the far side),
  onto a free spot.
- **Nothing below or outside the table.** No text or buttons bloating the
  screen: controls are overlays on the table (rail top right, dock, 📜
  info). The whole game fits one screen.
- **Camera straight down**; dice should read like flat squares from above.
- **Crosses & pips (s1) is "just the rolls, no animations"**: no combos,
  no history, no game effects there.
- How-to text ("useless info") hides behind a ? disc.

## Looks

- Themes per die: classics, Pointella, jade, marble, wood, gold, galaxy,
  own picture; **Pointella Dots** (dice drawn by the dot engine: bright dots
  on edges and prints, dark body); 15 moving dot themes (lightning, lava,
  frost, Milky Way, fireflies, code rain, aurora, ember, heart, glitch,
  bubbles, plasma, neon rim, scanner, prism); 13 **living dice**
  (`games/dice-fx.js`: poison cloud, swarm, sand, slime, black hole,
  watching eyes, bloom, magnet fluid, ghost, ink, clockwork, mimic,
  popcorn). No brand names in theme names.
- Living dice stay readable (Phex 2026-12-17, four of them "too hard to
  read" on the tower table: Magnet fluid's spikes, Swarm's buzz, Ghost's
  dim blue see-through numbers, Watching eyes' blue pupils): about 2 s
  after a die lands its prints (numbers, pips) are plain again: still,
  upright, in the look's light colour, never seen through from behind
  (`FX_REST` in `games/dice-fx.js`). The look plays in full while the die
  flies and lands, and goes on in the body and edges at rest. Ghost and
  Swarm print in white now. *Choice made while building: the rule holds
  for all 13 living dice, so Black hole's spinning numbers and
  Clockwork's gear numbers also stop at rest.*
- A result is a slow dotted ring round the top face's number; selected dice
  get a combo ring; marker colour = die body (blue for white/black dice).
- The playfield ground reacts to every throw; crit and fumble shake the
  whole board for 3 s with their own sounds ([playfield.md](playfield.md)).

![Dot themes](mocks/dice/dot-themes.jpg)

## The tower head

Dice fall into a Pointella head (eyes = dice sockets) and come out of its
mouth. The head is baked from the real face (`games/dice-head.js`), mouth
in the Surprise pose. Hold the head for its ring: **Shape** (Pointella,
cat, dog, dragon, bear, owl, frog, horned wyrm, frilled drake;
`games/head-shapes.js`) and **Look** (Pointella, Lava, Frost, Milky Way).
With ↔ the head walks while spitting and turns round before the edge.

**Landscape** (Phex, 2026-12-17, a wide phone with the head squeezed at the
top: "guess we need another arrangement in landscape"): when the table is
wider than tall (over 1.15:1), a tower game turns its view a quarter. The
head lies on the left beside the dice sets and the size bar, its mouth
towards the middle, and spits the dice to the right, along the long side;
with ↔ it walks up and down. Only the camera turns: the table's world is the
same, so the throws, the walk and the reading stay as they were. Choices
made while building, for Phex to confirm: the head is sized to fit the
table's height, the game's "place" is held back to a little (so the head
is not pushed under the left controls), and the dice keep clear of the
buttons down the right side. A game without the tower is not turned.

**Sets sideways** (Phex, 2026-12-18: "i meant the collision of the interface
items ... dice sets maye should be sideways?"): on any wide table the dice
sets run in a row along the top, right of the size bar, and the size bar
has the left side to itself, centred below the row. Dice keep out from
under the row, and a set's Save / 🎨 / 🗑 pop opens under its disc. On a
turned tower table the dice are laid out beside the head at the start,
never under it. Upright, the sets are a column down the left as before.

![Tower heads](mocks/dice/animal-heads.jpg)

## The apps' icons

Pointella Dice: a cross die and a pip die in a ring of the face's blue dots
(`android/tools/dice-icon.py`, in `android/dice/src/main/res`).

Pointella Tower has its own (Phex, 2026-12-17: "tower needs its own icon"):
an ember dragon in profile with antlers and whiskers, jaws open, a white D6
leaving its mouth and a blue dotted D20 dropped below the jaw. Phex's picks:
"2 interesting dices coming out of a dragons mouth", ember, "dont overlap the
dices", head D · Antlers
([dragons](mocks/dice/tower-icon-dragons.jpg), [heads](mocks/dice/tower-icon-heads.jpg)).
Its skin is a fine grid of ember dots with a glowing dotted rim (Phex: "the
dragon head is too less dots", picked D · Fine grid, glowing rim from
[these](mocks/dice/tower-icon-dots.jpg)). Drawn by `android/tools/tower-icon/dragon.js`, rendered with
`node android/tools/tower-icon/render.js` into `android/dice/src/tower/res`
and `media/icons/pointella-tower.png`.

The pages use the same picture (Phex: "can we use that for the pages?"): on
the tower table (`?game=tw1`) it takes the mood face's place in the header and
is the tab icon; any other game shows the mood face again, and so does the
update scan, which runs on the face. The start page's Tower card shows it on
its picture (`icon` in `home.js`). `tests/check-lists.mjs` fails when a dice
app after the first has no icon of its own.

## Rings on the table

See [rings.md](rings.md). Workshop (🛠): groups inside, choices outside;
tap the die = next choice, hold = next group. 🎲 ring adds and removes
dice; a new die starts as the last shape used. Hold a die: 🗑, +1,
colours, ✎. Dice sets per game are discs top left (hold to save or delete).
Up to 8 sets show in one column; the die-size bar (+, track, −) sits in
the middle of the left side and steps down under the sets when they need
the room (Phex 2026-12-17: "left side sets run into a problem"). On a short
table its track shrinks first, then the sets list scrolls, cut between
discs, never through one. *Choice made while building:* the bar keeps a
58 px foot free at the bottom left.

The right column (📜, 🎲, ▦, ↔ and the game's own buttons) shows a switched
on button as a blue disc with a dark glyph. Both columns leave room round
their discs so a glow is not clipped square.

## Keeping it working

- New imports in `dice.html` must be in `android/dice/build.gradle.kts`'s
  include list (`tests/check-lists.mjs` checks it).
- The artifact copy is built from the repo file (games scripts inlined each
  in its own scope, the Android-only update bubble stubbed).
