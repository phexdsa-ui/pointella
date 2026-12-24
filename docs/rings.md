# Ring menus

Pointella's menus are rings of discs round the face (or round a die, a
fleet, the tower head). They replace lists and toolbars everywhere. Look
first at [brand.md](brand.md) for the disc and halo styles.

![Center rings on the floater](mocks/rings/floater-mood-ring.jpg)

## The shape

- **Two rings.** The small **inner** ring holds the **modes** (groups:
  Mood, Faces, Music, Games, Settings...). The **outer** ring holds the
  **choices** of the open mode. Phex's rule, from the dice workshop:
  modes inside, choices outside.
- **A halo of drifting dots** behind the ring separates it from the app or
  game below (see the halo mocks in `mocks/rings/halo-games.jpg`).
- **Close** (✕) sits in the inner ring of every group, so it is always
  near the middle. A short press just closes the ring; held 1 s it quits
  (the floater or the singer). Hold discs take `tap` too.
- What is on is lit (the current mood, face, colour); everything else is a
  quiet disc.

## Steering from the middle (`ui/center-rings.js`)

Used by the floater, the singer's small face and the dice table (workshop,
🎲 add/remove ring, head ring). Phex chose it as "the reverse of
intuitive", and it is the same everywhere:

| Gesture | Does |
| --- | --- |
| **Tap** the middle (the face, the die) | Next **choice** in the open mode (outer ring). With nothing open: the first mode. |
| **Hold** the middle (0.45 s, then every 0.65 s) | Next **mode** (inner ring), repeating while held. |
| Tap a disc | Jump straight to it. |

- Only pick-one choices step with a tap (faces, moods, colours: items
  marked `pick: true`). Modes that *do* something (Action, Games, Settings,
  the singer's Modes switches) ignore a tap on the middle.
- A short two-line hint pill inside the small ring says what tap and hold do
  now (`createRingHint`).
- A tap within 14 px of a disc counts as the disc's, so a finger that lands
  beside a disc on the face does not open the first mode.
- `createCenterNav` and `watchPress` are the shared pieces; tests in
  `tests/test-center-rings.html`.

## Where rings are used

- **Floater** (`overlay.html`): hold the face to open. Groups for You
  (faces, moods), Music, Action, Games, Tools, Settings.
- **Singer over apps** (`ui/float-ring.js`): the small face is only
  movable or opens its ring; the ring has Full, Mood, Music, Modes, Mic,
  Small and a song card (back, play, next, seek). See
  `mocks/rings/combined.jpg` (direction A ring + B mini player, the one
  Phex chose).
  Its Library (Music) is the same as in the full screen singer:
  - The window takes the input focus only while the Library is open. Without
    it Android shows no keyboard for the search box; the rest of the time the
    app below keeps its own. Back closes the Library.
  - ⬇ keeps a song in the phone's own music library, `Music/Pointella`, so
    music apps and the Library's Phone tab have it (Phex: "it should be
    stored in the phones library and useable"). ✓ only shows once the phone
    kept the file. Songs saved here are listed under Phone even before the
    music permission is given (a choice made while building).
- **Dice table**: the die workshop (groups Shape, Faces, Fill, Colour,
  Print, Theme, Marker inside; choices outside), the 🎲 add/remove ring
  (kinds on the table inside, +1/−1/colours/shapes outside), holding a die
  (🗑, +1, colours, ✎), holding the tower head (Shape / Look). See
  [dice-table.md](dice-table.md).
- **Last Man Standing**: tapping a fleet opens a ring (✓ group, 🎯 send,
  ⌂ home, ⤺ retreat, ⚡ speed-up, type, ✕). Buttons are drawn as dots
  ("Constellation" look, `games/lms/icons.js`). In chill, 🛠 and a touch on the map
  open the build ring round that spot. Both are built with
  `games/lms/ring.js` (see [ui-patterns.md](ui-patterns.md), shape 3).

## Labels

Discs carry an emoji or a dot icon; their names curve round the outside of
the ring (`mocks/rings/label-mocks-curved.jpg`). Keep names to one or two
words.
