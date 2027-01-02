# Story scene (draft)

A first draft of the scene generator for the story mode (`games/scene.html`,
a card on the start page). Phex: "a small draft for a scene generator which
will be for the story mode. bottom left a frame and a person. same on the
right. inbetween the text they talk. and several of the ships we just render
flying on screen."

## What is on screen

Phex, after the first version: "make it wide screen (landscape) and the
inbetween needs to be scrollable text. bubbles aint suited for this. more
like the chat interface".

- **The stage** is 16:9, as big as the screen allows, everything inside it
  sized from its height. On an upright phone it stays a wide strip across the
  screen with a pill under it: "Turn the phone for the wide scene".
- **Bottom left and bottom right**: a frame each (3 wide by 4 high, 40% of
  the stage's height), with a rigged character from
  `src/chars/cast/rigged.js`, head and shoulders, turned a little towards the
  middle. Their name sits in a small pill at the bottom of the frame. Phex:
  "can we use the two with texture in the scene?": the scene takes its two
  from the textured characters (the warrior and the mechanic), drawn as on
  the characters page, textured with only the highlight dots on top
  (`buildTextured`, [characters.md](characters.md), "Textured"), on a second
  canvas in the frame with three.js. Talking, their chin and lower lip drop
  as the dots' do (the same weights and drop, on the graphics chip).
  `?look=dots` draws everyone in dots (all three characters), and a character
  with no texture is always in dots.
- **Between them**: a chat log, a bit less high than the frames (80%) and
  level with their bottom, built like the game's chat panel
  (`games/lms/hud.css` `#chat`): a night panel, a line per thing said, the
  newest at the bottom and brighter. Phex: "no dots. just colorize the
  backgound in the speakers color. same do with their frame. text shall not
  have an intendation". Each line's background is tinted in the speaker's
  colour (left sky, right amber: a choice), their name in that colour, then
  the words, which wrap under the name with no indent. The frames are tinted
  in the same colours. The words come letter by letter with a blinking dot;
  the log follows the newest line and can be scrolled back (it stays where it
  was scrolled to). The one talking gets a glow in their colour round their
  frame, nods a little and talks: the mouth takes the shape of each letter,
  and the face shows the line's mood (guessed from its words, or given by
  the line as `mood`); the one listening shows a little of it and keeps the
  mouth shut ([characters.md](characters.md), "The talking frame (faces that talk)").
  Each line is said aloud in the speaker's own voice, the words typed as it
  is said; the **Voice** disc (three growing dots) mutes it, `?voice=0` starts muted ([voices.md](voices.md)).
- **Behind**: ships from `src/ships/ships.js` (now the frigate, the destroyer
  and the cruiser, textured with their glowing dot highlights; a new ship in
  the list joins the scenes by itself) flying across the sky between the top
  bar and the frames, both ways, at different depths, heights and speeds,
  banking a little; far stars.
- **Full screen**: Phex, "add a fullscreen button (default launch) to the
  scenes". The first touch on the page goes full screen (a browser lets a
  page do it only on a touch, so it cannot be at load), turned to landscape
  where the phone lets a page lock it. A disc at the end of the top bar, four
  corner dots, goes in and out, lit while in. `?fs=0` starts without it.
- **Top** (keys with icons; on a narrow stage the icon alone): New scene (another seed) and Auto (the next line comes by itself
  1.8 s after a line is done; on by default). A tap on the log, a frame or
  the sky finishes the line or gives the next one. After the last line the
  log empties and it starts again.

## A boss fight

Phex: "make a scene with an ingame boss model and the ships together", once
the ships' battle effects (docs/ships.md, "Battle") were done. The Boss fight
pill (or `?mode=boss&boss=<monster>`) plays a scene where one of Last Man
Standing's space monsters (`games/lms/monsters.js`: kraken, void maw, star
wyrm, hive queen, crystal spider, watcher) hangs in the middle of the sky,
drawn as in the game on a canvas in the 3D scene, its eyes and arms going
for the nearest ship. 3 or 4 ships circle it, nose on it, each in a battle
with it from `src/ships/battle.js` (`createBattle`, its weapon by its fleet
type); the boss answers each with its own attack (darts for the kraken, hive
and spider, a lance for the maw, wyrm and watcher: a **choice**). The ships'
effects are in the first team's colour (Mint), the boss's in its monster
colour. Its bar sits under the top pills: its name in Bungee and 20 dots lit
by health. It takes six ships' worth of hits (`BOSS_TOUGH`, a **choice**),
never comes apart inside a battle; at zero it fades out and comes back whole
4.5 s later. A ship that is beaten comes apart and back as on the ships page.
The talk is its own six turns (`TALK_BOSS`), naming the boss. `?speed=<k>`
runs the battles faster (the test uses 3).

Choices made while building, for Phex to confirm: the boss as the game's 2D
drawing on a canvas (not a 3D model; there is none in the game yet), its size
(30 units wide at 70 deep), the ships at 0.7 of their size round it, the
numbers above.

## A core boss: two fleets turn on the vault

Phex: "now another one with some core boss", "utilize the latest battle
effects and team color changes. i want two teams approaching in the scene and
then turning on the boss", "use several ships per side ... i would say 1 ward,
2 lances, 5 darts (frigates) per side". The Core boss pill (or `?mode=core`)
plays it:

- **Two fleets**: two different teams (from `SHIP_TEAMS`), each 1 cruiser
  (ward), 2 destroyers (lances) and 5 frigates (darts), 16 ships. Each ship
  wears its team colour on its lights (`teamShip` from
  `src/ships/load-ship.js`, as on the ships page).
- **Coming in** (6 s): in front of the vault and lower, the left team flies in
  from the left edge, the right team from the right, noses on each other.
- **The vault wakes**: the core boss (`src/story/vault.js`, `createVault`) is
  a D20 of 20 dot plates round a white core, a gold D12 and a rose D8 turning
  inside, two dashed orbit rings. Once its textured model has come
  (`src/builds/models/vault/`, [blender.md](blender.md)) it wears that: plates, cage and crystal are solid, the core and the rings stay dots.
  In the seams lights run live (`src/story/vault-lights.js`; Phex: "can the vaults edges be running lights rendered in game? those gold
  ones with the purple"): gold ones, every third rose, faster when it is open, brighter on a plate that was hit (speeds are choices).
  Light beams shoot out of its gaps (`src/story/vault-beams.js`; Phex: "it needs more effects though. light beams enmasse"): eleven out of every
  gap and three long ones out of every corner, 366 in one draw call, gold, rose and cream, swaying, a faint glow while it sleeps, flaring round a
  plate that is hit (numbers and colours are choices). Its plates swing open as the fleets arrive.
- **They turn on it** (2.4 s): every ship climbs to its place round the vault
  (ward nearest, lances beside it, frigates out wide, each team on its own
  side) and turns its nose on it.
- **The fight**: a battle a ship (`createBattle`) with the ship's own weapon,
  in its team colour; the vault answers in gold, lances and darts in turn. A
  hit flashes one of its plates. It takes 16 ships' worth of hits
  (`CORE.tough`), then fades and comes back whole.
- The talk is its own six turns (`TALK_CORE`), naming the vault.

Choices made while building, for Phex to confirm: the vault as the core boss
(dice shapes, as the dice table's), its size and place, the formation, the
ships at 0.62 of their size, the timings and toughness above.

## A story: the fleets, the vault, and a retreat

Phex: "first coming in, facing each other, boss appearing. turning on the
boss. fighting it. running away", "a bit of a talking inbetween", "some ships
getting blasted". The Story pill (or `?mode=story`) plays the core scene's
fleets and vault on a clock, `STORY_BEATS` in `src/story/scene.js`
(seconds): coming in, noses on each other (0), facing off, holding (6), the
vault appears, growing out of nothing with its bar, its plates opening (10),
they turn on it (13), the fight (15.4), they run, tails on it, each fleet
out past its own edge, faster and faster (35), gone, the battles over (42),
and after 46 s it plays again (when Auto is on).

- **The talk comes at its moments**: twelve lines (`TALK_STORY`, each with
  its `at`), the two sides in turn, some in every part. A tap finishes the
  line being typed; the next waits for its moment.
- **Ships blasted**: Phex, "blast a few more ships": six, picked from the
  seed (`story.blasts`), two frigates and a destroyer a side, between 18 and
  31 s, never a ward. The one who then says "we lost one" is on the side that
  just lost it (the left frame speaks for the fleet from the left). The vault fires at the doomed ship at
  once; it comes apart (the battle's burst) and stays gone. The others never
  go down; the vault never falls (its health stops at 0.3).
- **Shots in bursts** (Phex: "the battle effects, especially the shots need to
  be in bursts and cant last when the ships turn away"): see
  [ships.md](ships.md), "Battle". Running, every ship stops firing at once
  (`cease`): no lance left on, no new shots; the vault keeps firing after
  them (it fires all round, `omni`).
- `?speed=<k>` runs the whole clock faster (the test uses 3).
- `?parade=<ship>,<ship>` (promo, [promo.md](promo.md)): in the fly-by, exactly those
  ships in a row, one behind the other, low to high, all the same way.

Choices made while building, for Phex to confirm: the words, the timings,
which ships are blasted and when, the vault winning, the replay.

## Full models

Phex: "didnt we do that all to havr nice scenes and videos?" The ships fly in their
full models ([ships.md](ships.md), "Light copies and full models") where they have
one, else in their light copy (most Tripo ships have only that, so the two fleets of
Core boss and Story look as before). Each takes well over 100 MB of graphics memory, so:

- only the six nearest different ships of a scene (`FULL_MAX`, `nearestFull()`), the
  rest in light copies;
- none on a phone (a touch screen as the main pointer);
- the full models of the scene before are given back before the next one loads;
- one that does not load is replaced by its light copy.

`?full=1` takes every full model there is (recordings do, [promo.md](promo.md)), `?full=0`
none. Metal hulls mirror their surroundings now, as on the ships page. Choices made
while building: six, what counts as a phone, the mirroring.

## The generator

`src/story/scene.js`, data only: `makeScene({ seed, cast, ships, left,
right, count })` gives the two people, the flights (ship, direction, and
depth, height, speed, start and bank from 0 to 1) and the lines, from a seed
(same seed, same scene). The talk is six turns (`TALK`), each one line picked
from a few; `{n}` is the number of ships. The page turns the numbers into
places on its screen. `games/scene.html?seed=&left=&right=&ships=` fixes any
of them.

Shared with the other pages: the character is built by
`src/chars/cast/build-rigged.js` (also the rigged characters page), with
`jaw: true` putting the engine's face rig on it (`src/chars/face-rig.js`:
jaw, mouth and brow shapes); what moves while talking (sounds, moods, a small
nod) is `src/chars/talk.js`, shown on its own on the talking frame page
(`games/talk.html`, [characters.md](characters.md), "The talking frame (faces that talk)"); a ship by `src/ships/load-ship.js` (also the ships page), loaded
once and cloned for every flight.

Choices made while building, for Phex to confirm: 3 to 6 ships; the talk's
words (a crew seeing unknown warships arrive); frames 40% of the stage's
height; the side colours in the log; Auto on; the jaw as the only mouth
move (no lip shapes yet).

## The editor

`games/scene-editor.html`. The generator only made scenes to look at; here people write them (Phex, 2026-12-27, "yes" to: "it would become
a real editor for people, lines, moods and ships, which is where your story writing comes in"). What is not in quotes is a **choice**.

It is a workshop ([ui-patterns.md](ui-patterns.md)) with two things on the screen: the scene as it plays, and its **script**. On a PC or a
tablet they stand side by side, on a phone one above the other. In the [studio](studio.md#a-scene-in-it) the studio's toolbars do the work of its keys (`?in=studio`, `games/studio/scene.js`).

| Where | What you do |
| --- | --- |
| The script | A line for each thing said, in its speaker's colour. Tap the words and write; Enter starts the next line, Backspace in an empty one takes it out |
| The face of a line | Its ring: **Play here**, **Mood**, **Point at** (below), **Other one** (who says it), **Earlier**, **Later**, **Take out**. In a battle story a dial of dots sets the second it comes |
| The mood at its end | The shelf of moods, as faces of dots. Pick one and the line is said in it. A line without its own mood has the one its words give |
| Scene | Flyby, Boss fight (which monster), Core boss, Battle story (the two fleets' colours). People and words stay |
| People | Who sits left and right. Tapping a person in the picture does the same |
| Ships | The ships in the scene, and a shelf of all fleets. Tap one to add it. With one in hand another takes its place, and in a flyby its height, distance and speed change in the picture at once |
| Story | The chapters of the two, to take into the script, and what this scene shows ([below](#chapters-in-a-scene)) |
| Play | From the first line to the last, then it stops |
| Menu | Its name, what happens (the story), Save, Open, Copy for AI, Paste, New (another scene from the generator) |

- **The check** runs after every change, and the line at the bottom and the lines themselves say what it finds: no words, longer than 120 letters,
  somebody who never talks, the same person twice, in a battle a line that comes before the last one is said, and lines with **no voice
  yet**. Voices are recorded once a line ([voices.md](voices.md)), so new words are typed without sound until then.
- **AI makes, people check**: **Copy for AI** copies the scene with who the two are, how they sound, our rules for a line and, in a battle, its
  clock. No AI is called from the page. **Paste** takes the answer, also with words round it. Its lines are marked **AI**; their ring has
  **Keep** and **Not this** (the old words again, or the line goes). A line a person writes on is a person's.
- The file is the studio's ([studio.md](studio.md)): `pointella-scene`, with the generator's `seed` in `base` and the whole scene under `scene`.
  A battle story's clock and who is blasted are in it, but cannot be changed on the page yet.
- `src/story/script.js`: what a scene may hold (`tidyScene`), the check, the file and the text for an AI. The scene is played by
  `games/scene.html?edit=1` in a frame, so it looks as it will. The ships' pictures are drawn from their small copies for the battle map.

### Chapters in a scene

Phex, 2027-01-02, asked for a story tab here and in the Character designer and picked "Write with the character, use in scenes": a story is written once,
with its character ([designer.md](designer.md#the-story)), and a scene takes lines from it. How it works is a choice.

- **Story** lists the chapters of the person at the left or the right, as they stand in the designer on this device, else as in the game. **Use as lines** puts a
  chapter's lines at the end of the script with their moods; a tap on the chapter shows its lines, to take one alone. In the studio the shelf has **Chapters**.
- Such a line stays linked: it says which chapter it is from. When the chapter gets other words, the line says "new words": **New words** on its ring, or on the
  chapter, takes them over. Nothing changes by itself. A line written on here, or given to the other person, is the scene's own.
- **This scene**: what happens, and the chapter it shows. The designer names the scene under that chapter.
- In the file: `from: { who, chapter, line, text }` on a line, `shows: { who, chapter }` beside the scene. Code: `src/story/borrow.js`.
- The two tools as Android apps of their own do not share what they keep: there the scene editor has the game's stories.

### The camera points at a place

Phex, 2026-12-29: "we need a camera move (also in the scene editor) which points the player to a place to build (energy collector i.e.)". **Point at** on a line's ring opens
a shelf: It stays, A place (a ring alone), or a building. While the line is said the camera flies to the place, a ring of dots turns round it, the building stands in it as a
plan of dots, and after the line it flies back. A tap in the picture sets the place, **How near** how close it goes. In the studio the same is in the line's values,
and with Move a tap in the picture sets the place.

- In the file: `show: { x, y, near, what? }` on the line (`tidyShow`, `PLACES` in `src/story/script.js`). An AI may write it too; its rules say when.
- The move is `src/engine/point-out.js`, timing only: the same in Last Man Standing ([the start](lms/repair-start.md)). Here the camera's picture is cut closer
  (`setViewOffset`), so the two people keep their places. With less motion asked for by the device it jumps there and back.
- Choices: ten buildings, their outlines instead of the whole model (10 to 110 KB each), never lower than the people's frames.

Not in it yet: a scene kept in the repo and played by its name, its new lines recorded then; the battle's own clock; more than two people.

## A shot like the film's

`games/pirates.html` (`src/story/pirates.js`), a first try. Phex, 2026-12-28, with a picture of the pirates' storyboard made in Blender: "i dont want the whole story
yet. but how close can we get with rendering scenes like this in real?" Read as: live, in the browser and on the phone. The goal is
[mocks/story/grimm-blender.jpg](mocks/story/grimm-blender.jpg); the key **Blender** lays it over the live picture.

- **Who**: Grimm whole (340000 triangles, his face moves), Echo and Viktor as small models ([characters.md](characters.md), "Small models"), since they are out of
  focus. They stand on the shared idle, no two in step.
- **Light**: a warm one from the front right with shadows, a red one from the left that swells like an alarm, a little blue, orange from behind, and a small painted room
  for the metal to mirror. His eyes shine by the painted picture they came with.
- **The corridor** is boxes. One shader works out the light of all six lamps on them, so more lamps cost next to nothing. One lamp is loose. Haze drifts, dust floats.
- **The film look** is the engine's ([engine.md](engine.md), "The film look"). The key takes it off, to see what it does.
- **Talk**: "Nothing personal. We just want your core.", in his own voice (`src/story/pirate-lines.js`; the storyboard's words, a draft).
- **The camera** is held by hand and goes slowly in and out; a finger leans it to the side. On an upright phone it stands further back and the two look over his shoulders.
- The line under the picture says how many pictures a second the phone draws. `?t=<seconds>` stands still there, `?film=0`, `?px=<n>`.

What the Blender picture still has over it: light that bounces from thing to thing, light that goes a little way into the skin, softer shadows, and the exact poses.
On Phex's phone: "60 fps all smooth" (2026-12-28). The whole story told this way is the intro: [intro.md](intro.md).

Checked by `tests/test-pirates.html`.

## Tests

`tests/test-scene-editor.html`: the editor and `src/story/script.js`; its layout: `tests/test-viewers.html`.


`tests/test-scene.html` (Games group): the generator on its own (same seed,
two different people, ship counts and numbers, turns taking sides, fixed
people and count), then the page with simulated touches: the frames bottom
left and right of a 16:9 stage with the chat log between (lower than the
frames, lines and frames tinted by speaker, no dots, no indent), both people drawn
with a jaw, the line typed into the log with the speaker lit and talking, the
ships flying above the frames, tap to finish and to go on, the log scrolling
and scrolled back, Auto off and on, upright (the stage stays wide, the hint
to turn), the boss fight (the monster named on its bar, a battle per ship,
the ships circling, hits both ways, its health and bar going down, it sits
in the sky; off again), New scene.

## Next (not built)

A scene list for the story itself (who, where, which ships, what is said),
lip shapes from the words, moods, backgrounds other than space, a 3D boss
(the vault of the core boss mock-ups), a jump.

### Lines waiting for a scene

Story bits Phex gave for a later scene (Phex: "put his lines in the queue. no need to add him to the
intro. maybe some other scene"). Not voiced yet: when a scene uses one, add it to that scene's lines and
render its voices ([voices.md](voices.md)).

- **Jade** (green-man), why he is only dots (Phex): "Teleporter ran out of energy when materializing him.
  He is in a permanent state of failsafe recovery." A line for him to say, a draft (choice): "Teleporter
  glitch. Still in failsafe."
