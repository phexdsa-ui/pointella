# Last Man Standing: battles

**Phex** (2026-12-25): "i want battles to be formed. fleets fighting need a clear battle center indicator which can be
selected and shows as option join / speed join / cancel ... and view. yes i want to enter a 3D view of the fight".

The rules ([rules.md](rules.md)) already form battles: enemy fleets that meet stop and fight round one centre. This is how
you see that centre, get in and look at it. It changes no rule and sends only orders that were there before.

| Part | File |
| --- | --- |
| Which fights there are, who is in them, whom a fleet shoots at | `games/lms/fights.js` (no page needed) |
| The marker | `drawFightMarks` in `games/lms/view.js` |
| Its ring, and the 3D page's controls | `games/lms/fight-page.js`, `fullscreen.js`, `#bfring` and `#fight` in `hud.css` |
| The fight in 3D | `games/lms/fight-3d.js`, on the engine ([../engine.md](../engine.md)); loaded the first time someone looks |
| Drawing many ships of each model at once | `games/lms/ship-models.js` (the system in 3D uses it too, [system-3d.md](system-3d.md)) |
| A light ship model as three.js geometry | `src/ships/light-mesh.js` (Brawl's ships use it too) |
| What a fleet does, in a word and an icon | `games/lms/fleet-state.js` |
| The battle simulator | `games/battle-sim.html`, `games/sim/` ([below](#the-battle-simulator)); from the Aerie: `games/lms/sim-door.js` |
| Tests | `tests/test-lms-battles.html`, `tests/test-battle-sim.html` |

## The marker

Crossed blades in a thin ring of dots. The ring is split like the fight: each team's part is its share of the ships, a
monster's part is its health. All of this is a choice:

- Battles in the open have it on their centre. A siege has it above the mothership, a fight with a monster above the monster.
- Far out only your own fights have one. Of two that would touch, yours stays, then the one nearer to your mothership.
- A tap within 24 px of it is the marker's, also where a fleet lies under it.

## What a tap offers

A ring like a fleet's ([../ui-patterns.md](../ui-patterns.md)), with the ships of both sides under it. What the words mean is a
choice, for Phex to confirm:

| Disc | What it does |
| --- | --- |
| Join | Sends your group there. With no group picked: every free fleet. A second tap on the marker does the same. |
| Speed join | The same, and each fleet uses its speed-up as soon as it flies. It also speeds up those already on their way. |
| View | The fight in 3D |
| Retreat | Your fleets leave it, by the usual rule (a tenth of the ships stays behind). Added: Phex's "..." left room for more. |
| Cancel | Your fleets on their way there turn back home. With none on the way it only closes the ring. Fleets in the fight stay. |

A tap anywhere else closes the ring and does its own job.

## The fight in 3D

The real fight, live, not a scene made up for it:

- Every fleet in it and every one flying up to it, with as many ships as it has now, in the ships its player picked
  ([model-ships.md](model-ships.md)), where it is round the centre.
- They shoot at whom the rules let them shoot at (`shotAt`; in a big fight at the group before them, below), when their effect says so: Darts launch missiles,
  Lances load and fire beams, Wards raise their shield. A ship the game takes away blows up here.
- A besieged mothership fires back and burns as its hull goes down. A monster moves, goes for the biggest fleet, and has its kin round it.
- The system's sun stands where it is, seen from the fight.

Choices: the camera flies in from above. On its side the screen shows your fleets on the left and the enemy on the right; upright
it looks over your fleets at the enemy. What it does then: "The camera", below. Join, Speed join and Retreat are there too. When it is over the camera goes along with who is left until you go back to the map.

### Camera samples

**Phex** (2026-12-27): "i still think that the camera angles are often strange. i guess we need an editor to make camera samples". In the simulator's fight the
camera's key has **Samples** in its list (`games/sim/shot-editor.js`). The battle stands still and only the camera moves, as in Locked.

1. Choose when the shot fits: Attack, Losses, Powers, Group or Overview. A fleet it fits is chosen, with its target; a tap takes another one.
2. Fly to where the shot starts, **Start**. Fly to where it ends, **End**. The slider sets the seconds from one to the other (3 to 20).
3. **Try** lets the battle go on and flies it, with nothing else on the screen. **Other fleet** shows the same shot on another one.
4. **Save.** The arrows go through the saved ones; Delete, New. It says when other ships are in the way with some of the fleets it could show now.
5. **Undo**, at the top, takes back every step, also Save, Delete and Paste (40 of them).

A sample (`games/lms/shots.js`) is kept as seen from the fleet, along the line from it to the one it shoots at, so it fits any fleet, upright and on its side; an
Overview as seen from the middle, in parts of the battle's size. From then on Cinematic shows it for its kind, one after the other when there are more, also
mirrored when fewer fleets are in the way there. A kind without samples is worked out as before, and a flagship going down always is. Saved ones are kept
on the device. **Files** gives all of them as text (Copy) or as a studio file ([../studio.md](../studio.md), kind `pointella-shots`, `games/sim/shots-file.js`) and
takes them back in (Paste, Open) beside those that are there, none twice; the app has no files, only Copy and Paste. `node tools/shots-put.mjs <file>` puts them
into `SAVED`, and there they are for everybody, in the game too. All of this but the wish itself is a choice.

### Full screen and Hide

**Phex** (2026-12-26): "lacking a full screen and i would also add an option to totally hide the UI inside (idea to leave it while being able
to zoom, select, ...)", then "but how to see the HUD again?".

- **Full screen**: a key in the fight's top bar and in the simulator's setup, lit while it is on (`ui/fullscreen.js`, the HUD's own key too).
  Not in the apps, which are full screen already, nor where the browser has none.
- **Hide**, over the camera's key at the left (beside it on a low screen): names, score, keys, fleets and frame rate go, only the battle stays. Fingers do what they did: move, zoom,
  turn, tilt, follow a fleet by a tap, two taps fly there. The key itself stays in its place as a faint eye and brings all of it back; a line
  says so once. (Choices from here on:) the controls come back by themselves when the battle ends or your fleets are gone, since then there is
  something to read or to order, and each fight starts with them. Over the result there is no Hide. A followed fleet has no card meanwhile.

### Extra effects

**Phex**, 2026-12-26, on a list of seven ideas: "add them all with an effects button popping up a menu and to enable them each and a slider: none,
medium, max". `games/lms/fight-extra.js`, `games/lms/fight-sound.js`. In the simulator's fight the key **Effects** opens the menu: a round switch
for each, and one slider for how strong all of them are. Kept on the device. Looks and sound only, the game's rules know nothing of them.

| Switch | What it does |
| --- | --- |
| Powers | What a flagship can do is seen: a Bulwark has a dome over its fleet, a Jammer sends rings and the lights of who is jammed go low and swell, a Burster's hit jumps on to a second fleet as lightning, a Piercer's beam goes through its target, violet lights run round a Shifter's fleet |
| Wrecks | The flagship of a beaten fleet stays behind: fires, it breaks in two, a flash, a shock wave |
| Shields | A ripple where a shot lands |
| Jump in | At the start the fleets drop in out of streaks of light, a mothership last |
| Debris | Wreckage and glowing dust stay for up to a minute where ships were lost |
| Space | A sun with glare, and a planet, a belt of rocks or both, each fight another |
| Sound | Lasers, charge-ups, beams, zaps, explosions, engines ("The sounds" below): louder near the camera, from the side they are on, a crowd not louder than a few |

Choices, not confirmed by Phex: all on and Medium to begin with; only the simulator has them, the game's own View not yet; the effects from
before (engine flames, streaks, smoke) stay also at None. A beaten fleet has no ship left (until rules 34 it went home at half),
so its flagship blows up by the rules too. The lightning of a Burster goes to the nearest other enemy, so it is seen; the rules
hit the biggest one.

**A beaten fleet blows up** (Phex, 2026-12-26: "sometimes the fleet where to focus is on follow gets vaporized and just disappears. that must
explode!"): its ships go one after the other within 1.7 s, from the back to the front, the last one the biggest, with None too and in the game's own
View. One that was called back still leaves in a streak. The camera, following it or on a shot of its own, stays 3.4 s to watch, then goes on.

**The sounds** (Phex, 2026-12-26, on the first ones, made on the spot: "sounds are horrible", "we need lasers, phasers, zaps, ... gimme some good
sci fi sounds. synts would fit", "also charge ups"): synths, written by `media/sounds/make.py` (it makes three styles of each: a synthwave, b heavy,
c clean; the ones used are the mp3 files beside it, about 0.5 MB in all, in the apps too). A Lance's charge-up ends where its beams begin. Each has
enough of itself above 300 Hz for a phone's speaker. Which style of each is a choice until Phex has picked on the sound board: a for the weapons,
b for cannon, explosions, jump and engines.

**Near the camera they are full** (2026-12-26): from 160 ships on effects are toned down, from 900 on they are at their weakest, or their light would
hide the ships. In a big battle that holds for what is far away; within 45 of the camera only the ships near it count (`crowdAt` in `fight-3d.js`), and
the nearest fleets get domes and shells first. At 4 x 300 fleets it costs about 1 ms of code a frame on a computer. The distances are choices.

In a crowd there are fewer ripples and waves, at most 120 domes (Medium 84) and 12 flagships going down at once (Medium 8). With 4 x 300 fleets the
code of a frame took as long with Max as with None here; what the graphics card needs for it only a phone can show.

### Huge battles

**Phex** (2026-12-26): "think > 30 fps are more than sufficiant"; 4 x 300 fleets ran at 25 fps, 18 with Flat. So what nobody can see is left out
(`FAR` in `fight-3d.js`, sizes are a choice): a fleet whose ships are under 15 px moves as one piece, under 4.5 px each ship is a few triangles in
its side's colour, from far Flat shows only the arrows, and fleets beside the picture are not drawn. On a computer that takes the 3D code from
about 28 to 10 ms a frame and the triangles from 6 to 0.5 million. Near ships fly as before.

### The camera

**Phex** (2026-12-26): "following a fleet needs to be fine tuned", "repositioning camera needs to be cinematic while not folllowing",
"when the player decides to interact the zoom needs to be better. also flat surface view". `games/lms/fight-camera.js`:

- **You steer**, as on a map (**Phex**, 2026-12-26, when one finger still looked round: "i still got problems with simply adjusting the
  view, it rotates most of the time. dunno is there no better solution for rotation and moving camera?"). One finger moves the picture.
  Two fingers zoom to the spot between them, which stays under them; turned they turn it, but only past 9 degrees, so a pinch never does;
  both up or down tilt it. Two taps fly to that spot. Mouse: the wheel zooms to the pointer, the right button or Shift turns and tilts.
  A line says so once. In to one ship, out until every fleet is in the picture ("maximum zoom doesnt show all").
- **Who moves it** (**Phex**, 2026-12-27: "flat + focused shouldnt be possible. we got flat, cinematic, focused, free with timer to cinematic or on
  event (end), total free (only end takes over)"). One key at the left says it and opens the choice:

  | Mode | What it does |
  | --- | --- |
  | Cinematic | Shots, one after the other, from now on. A finger makes it Free. |
  | Free | Yours. 8 s after the last touch Cinematic takes over; the last 5 s are counted on the key (choice). |
  | Locked | Yours, for as long as you like. |
  | Flat | Straight from above, like the map. It starts with all of the battle in the picture; nothing tilts, and each fleet has an arrow in its side's colour the way it flies; close up the arrow fades for the ships. No shots there. |
  | Focused | Not in the list: a tap on a fleet starts it. Let go, it is the mode from before again (choice). |

  The end takes the camera in every mode; from Flat it stays flat.
- **Focused.** A tap on a fleet, in the picture or at the side, follows it until you tap beside the fleets. From Flat it leaves Flat for as long.
  The camera is behind and above it, turns softly into its curves and looks a little ahead, to whom it flies at. "when a player interacts after a
  manual focus action I guess they should be able to adjust the angle": one finger turns and tilts round the fleet, two fingers zoom too, and
  that angle stays; a tap on the same fleet goes behind it again (choice). A card says what it is, how many ships it has left and what it does.
  Is the fleet beaten, the nearest of its group is next, else of its side (choice).
- **The one it shoots at is in the picture too** (Phex, 2026-12-26: "the camera should also show the target of the fleet. it looks strange
  when it takes a fleet in focus or enters there cinematic and watches something else"). The camera stands behind the fleet on the line through
  both, a little aside, when you follow one and in every shot of a fleet or a group (there: the fleet that leads it). A followed fleet's target
  has its name in a red ring (choice). The rules change targets often: the camera stays with one until it is gone.
  When the target goes round the fleet faster than the camera turns, the camera looks less far ahead, so the fleet you follow never slips out at the side.
- **Calm shots** (**Phex**, 2026-12-27: "the camera angles are often strange", "how long it focus needs a bit time"). A shot is 9 to 10 s long,
  counted from when the camera has arrived, and keeps the target it began with to its end: with each new one the picture swung round. When fleet and target
  pass each other the camera steps back while it turns slowly. Before a shot starts it looks from which side, and how high, the fewest other fleets
  are in the way. All of it, along a group, close behind one that attacks, where the most ships blow up (a flagship's fleet first), a flagship at
  work (dome, lightning, beams), one that goes down, the monster or mothership from below. All of it comes back after every fifth. Between two shots
  it flies, it never cuts.
- **Camera samples** made by hand take the place of these shots, kind by kind ([Camera samples](#camera-samples)).
- **Where the shots go** (**Phex**, 2026-12-26, on giant battles at Max: "i dont see all those effects in the sim happening", "that means the cinematic
  view needs to pick better targets"). Every fleet is weighed (`action()`): an enemy close by counts most, then ships being lost, a dome or lightning,
  beams, a mothership, and how many others fight round it; one shown just now counts little, a near one more than a far one. When a flagship
  goes down near by the camera leaves a shot that has been there for 5 s for it. The shots are closer than before, upright too. With 4 x 100 fleets the
  one shown has its nearest enemy about 30 away (98 before) and two or more enemy fleets round it (none before). The weights are choices.
- Shots never start by themselves with "reduced motion" set on the phone.

**Phex** (2026-12-25), after a first look: "a) sidebar showing own fleet state. also those flying (docked, joining, flying home,
idle icon) b) the buttons are ugly c) more action - fleets engaging each other". So:

- **Your fleets at the side**, all of them, also those not in the fight: type, ships, and an icon: Docked, Idle,
  Flying, Joining, Flying home, Fighting, Retreating, Mining, No ships. The words are gone (Phex, 2026-12-29: "the fleet state text can be removed"), the seconds to its arrival stand on the state icon as a hologram, in the flagship icon's place while it flies (Phex: "the state icon could get a topper? but maybe visually more appealing. a holo?", picked from three; [mock](../mocks/lms/fleet-holo.jpg)); from 100 s on in minutes. The same icons sit on the fleet discs of the map's HUD
  ([hud.md](hud.md)). A tap (choice): a free fleet joins, one on its way in turns back, for one in the fight the camera follows it.
- **Items** (**Phex**, 2026-12-26: "item activation like fortify has to be available"): Fortify at the left edge, with how many you have,
  golden while it runs, and then a golden shell round your fleets; Double where there are points. The same two as in the map's HUD.
- **Speed buttons** (**Phex**, 2026-12-26: "speed buttons to the fleets"): each fleet at the side that can use its speed-up has one. One that
  flies goes faster; a free one is sent into the fight and goes faster (choice). It counts down until it is ready again. On one that fights the same button is **Retreat**, for that fleet alone ([hud.md](hud.md#every-side-has-its-job), "The fleet slot").
- **It goes on without you** (**Phex**, 2026-12-26: "dont end the battle just cause the fleets are all gone, the player may want to
  reengage"): while the monster, the enemy's station or their fleets are still there, the page stays, says so, and Join and Speed join send
  new fleets (not the beaten ones on their way home). Once they meet it goes on on the same page. It is over when you win, or when the enemy
  has left too (`stillThere`, `nextAt` in `games/lms/fights.js`). In the simulator a fight ends when it is decided.
- **The end** (**Phex**, 2026-12-26, on "It is beaten": "what a bad win line", "win is the treasure or? so present it"): in Chill the
  monster's treasure is the prize, drawn big in a wreath of dots, with how many you have. Else Victory!, Defeat, The siege is broken!, The
  station falls!, or what became of the monster (`down` in `games/lms/battle-fx.js`) and who gets what. The words are a choice.
- **Round keys** like the HUD's discs, with their word under them; Join is the bright one. The ring on the map has the same words.
- **Groups** (`games/lms/fight-groups.js`; **Phex**, 2026-12-26, after a battle of 4 x 300 fleets: "make formations but seriously dont cluster
  them all so dense. groups who move together or alike"). With more than eight fleets in a fight each side flies in groups of one type, two
  to eight fleets each, more the bigger the side. Each group has a shape: Darts a wedge, steps or a claw; Lances a line in two storeys, a
  column or a bow; Wards a ring, an upright gate or a shield. Each keeps room round it, also above and below, on its side's part of the
  space, so a big battle is wide and not dense. This is only how it looks: the game's map holds fighting fleets close together. In a
  smaller fight each fleet flies for itself, where it is on the map. All sizes and shapes are choices.
- **Moving formations** (**Phex**, 2026-12-26: "the battle is actually too busy now. something like moving formations. sure action needa
  fleets engaging too. but at the moment they all fly zig zag"). A side's groups all look the same way, and the whole battle turns slowly
  round its middle; the camera turns along, so the sides stay where they are on the screen and the sky goes by. Now and then a group
  leaves for a pass: one wide even curve to its enemy group, by it, and back to its own place, Darts deepest, Wards least, about a quarter
  of a side at a time, of its Darts nearly half; often that group comes to meet it. The fleets of a group keep their places in it all the way (choices). In a crowd
  there are fewer shots, and only Darts on a pass draw streaks.
- **Each type flies in its own way** (**Phex**, 2026-12-26: "fast fleets should show some fast action (obviously formation got to be smart
  enough)"; `PASS` in `fight-3d.js`, the numbers are choices). Darts dash: engines full, in half the time of before, fastest between the turns, leaning
  into them, the group closed up to two thirds of its width and still in its shape, and soon off again. Lances come on evenly, Wards slow
  and heavy, hardly leaning. Still one even curve a pass, no zig zag. The rules' speeds and who is hit are not touched.
- **Who shoots at whom** (choice): in a fight with groups each shoots at the group it flies against, so there are fights all over. The
  game lets all fleets of one side and type shoot at one enemy, and who is hit and how many ships fall stays the game's.
- **Places stay** (**Phex**, 2026-12-26: "each time a fleet dies places jump ... please keep them stable"): a fleet keeps its place in its
  group, and a group its place and its enemy until that one is gone; when any fleet falls, no other one moves for it. One that joins later
  takes a free place of its type or starts a new group, and flies there.
- **Effects** (`games/lms/fight-fx.js`; **Phex**, 2026-12-25: "more effects (movement engines, thrusters, ...)"; which ones and how strong are choices):
  engine flames, longer the faster a ship goes, one or two as its tail is built; short white side jets when it turns hard; light
  streaks behind Darts and flagships, short ones behind the others; a flash and a ring when a fleet starts a pass (not in a big fight), with its
  engines full for a moment; the ship that is hit next smokes and sparks; a lost one leaves glowing plates and smoke. Over 160 ships the light
  gets weaker, at 900 a third to a half less, so the ships stay to be seen, and only Darts and flagships draw streaks. Each kind is one draw for
  the whole fight and the graphics card moves it: with 1,200 ships 0.8 ms more code a frame here (1.3 to 2.1).
- **The rings at the top** ([mock](../mocks/lms/fight-rings.jpg), **Phex** picked B2, 2026-12-27; "replacing that one would be interesting. and it would work
  ingame and in sim", "more info like wards/lances/darts left"; `games/lms/fight-rings.js`). One for each side, yours first, with a ship of its
  faction in it. The ring: bright the ships that fight, dim those that got away (Retreat), empty the lost ones. The number on it:
  ships still fighting; under it how many of them are Darts, Lances and Wards (1.8k from a thousand on), a type that is gone faded. It was fleets at
  first (**Phex**, 2026-12-27, with 4 x 300: "the counters seem to update strange"): fleets all come level, so the
  numbers stood at 300 while the rings went down, then fell all at once. Its title still says how many fleets. A monster has its health as its
  ring, a besieged side its station's hull (choices). A side with no fleet left fades.
  Who joins the running fight shows as **+ships** under the ring of the side, fading after two seconds (**Phex**, 2026-12-28, on the simulator's
  line for it: "the join text is annoying", then "joins could be simple fading +numbers beneath the top signs"). Several at once are one number; it
  is so in the game too (choice).

Large fights use lighter copies of the ships (over 70 ships, over 160), and the engine takes pixels away on a slow phone. When the fight is
over they come back: who is left is drawn sharp again.

**Nothing flickers** (**Phex**, 2026-12-28, on 4 x 300 fleets: "something is flickering especially at battle start"). There were three causes. All
lights (sparks, explosions, rings, debris) lie in lists with a fixed room, and a big battle made about 160,000 sparks a second for 9,000 places:
each was overwritten after three frames. Now one that still shines keeps its place (`freePlace` in `fight-fx.js`), and far away in the crowd an
explosion is a flash, a glow and four sparks, about a tenth of the lights. Beams and Ward shells have room for a few fleets only: who has one keeps
it until it is over, before the nearest got them anew each frame. And the engine's step to fewer pixels showed an empty frame
([engine.md](../engine.md), "Speed control"). A new effect in a list asks `next()` for its place and is left out at -1.
The match goes on while you look.

## The freeze on View

**Phex** (2026-12-30, in the app, Rift Breach): View froze the app until Android offered to close it. Android's record ([app-updates.md](../app-updates.md#when-an-app-stops)):
the thread that puts the app's picture on the screen waited inside the phone's web view (159.0.8154.107), while the web view's graphics
threads had nothing to do. So it looks like the web view's own hand-over of pictures, not the rules and not too much work. It did not happen
in about 180 fights here. What we changed is a guess at what sets it off: the map's two pictures under the fight are put away, and the
fight's comes on the screen after its third frame. If it freezes again, the report says at which step.

## The battle film

Fights filmed at Max, frame by frame, with their own sound: `tools/battle-film/film.mjs` records a shot of `shots.mjs` (its fleets, when it begins, its camera), `cut.py`
puts the shots, our rift loop and the logo together. A shot looks the same each time. The film of 2026-12-26 on Phex's channel was made with them.

## The battle simulator

**Phex** (2026-12-25): "and i need a battle simulator in the aerie. duel to massbattle".

A row on the Aerie's board ([wings.md](wings.md)) opens it full screen over the game; you stay online meanwhile, and it gives and
costs nothing. It is a page of its own too: `games/battle-sim.html`.

- **Setting up** ([mock](../mocks/lms/battle-setup.jpg), Phex: "looks good"; before it, on the screen of 2026-12-25: "thats too overloaded"):
  - Four **slots**. "number is simply defined by filling the slot": + adds a side in a colour nobody flies yet, x takes a rival out, two always
    stay. In each a slim slider for that side alone ("how about showing the same slider per faction?").
  - **One slider for all sides**, with -10 / -1 / +1 / +10, and the sizes as fixed points on it ("there you can also place the others as fix
    numbers"): 1 Duel, 3 Skirmish, 10 Battle, 30 Mass, 100 Huge, 300 Giant fleets a side (the last two are choices). It goes evenly for twice as
    many (`games/sim/slider.js`), +10 goes on past 300. When the sides differ it shows from where to where; +10 then gives each side ten more,
    and moving it makes them the same again (choice).
  - A tap on a slot opens **that side's page** ("setting up the fleet in detail can be a separate page"): the factions as square tiles in a strip
    to scroll, the same slider for this side, what flies ("mixed by default": as many Darts, Lances and Wards; or all of one type) and one flagship
    for all or all five, as round buttons with the word beneath ("like the lms buttons. icon + text beneath"). A faction in another side's
    colour: that side gets yours in exchange (choice).
  - **Options**: hit points and finer ships, as sliders too, and **Maths**: today's rules, or the pools, a test for large battles
    ([pooled-battles.md](pooled-battles.md)). The result says so, and the details behind the frame rate what a step of them takes. **Random**: other rivals, as many fleets as set.
  - Its look: a soft light in the side's colour behind the ship that fades out to the edges, quiet borders, the slider's card blue with a
    filling ("focus on the fleet. fill till to the edges. but less intense and decreasing to the edges", "blue was fine. just needed a filling").
- **Setups** (**Phex**, 2026-12-27, on fitting the older tools to the studio's ideas: "yes"; how it does so are choices): the key **Setups** keeps this
  setup on the device (Keep, up to 20; a tap takes one, x forgets it), and saves, opens and copies it as a studio file
  ([../studio.md](../studio.md), kind `pointella-battle`, `games/sim/sim-file.js`): sides, hit points, maths, ships in a fleet, who joins late. Finer ships and
  effects are the device's and not in it. The apps have no Save and Open (no downloads there), only Keep and Copy.
  In the [studio](../studio.md#a-battle-in-it) a setup has a name and a story too, and every change can be taken back.
- **Many fights** (same): the key **Many** fights the setup 20, 100 or up to 1,000 times without pictures (`games/sim/many.js`), each with another seed, and
  shows for each side how often it won, how far that can be off (19 times out of 20), and how many of its ships are left. It says "even" only from
  50 fights on, and "not even" when a side's share lies outside what luck allows. A hundred skirmishes take a few seconds; a tap elsewhere or Stop
  ends it. Without a page: `node tools/battle-many.mjs <file> [fights]`.
- **Joining late** (**Phex**, 2026-12-27: "Would it make sense having a simulation for a real player joining?", then "Battle Simulator first"): the
  fight's key **Join** opens a menu (`games/sim/late.js`, `battle.js`). What it does in detail are choices, for Phex to confirm:
  - **You**: Leave takes your five fleets out, after three seconds and with a tenth of the ships lost, as Retreat in the game. Join brings those of
    yours that are not in it back in full, as often as you like while the fight runs. They jump in from behind your side.
  - **Others join late**: None (to begin with), Some (about one player for every three a side has, at least one) or Many (as many again). Each has
    five fleets of what its side flies. They come one side after the other over the first three quarters of the time such a fight takes, four in ten
    leave again early, and nobody joins a side that is out. When and who is drawn by the fight's seed. Their number has an end, so a fight has one too.
  - **Account bonus**: None to 50%, on attack and hit points alike, for whoever joins from then on. There are no account bonuses in the game yet; it
    is kept as `{ attack: { level }, hull: { level } }`, the form the pools take ([pooled-battles.md](pooled-battles.md)), also for the gap simulator to come.
  - Who comes shows as +ships under the ring of its side. The rings, your fleets at the side (Away) and the result count everybody who came. Both rules under Maths have it. For today's rules it needs
    `g.latecomer` and `g.testHull` in `rules.js`, which the game never uses.
- **Two, three or four sides** (**Phex**, 2026-12-25: "can we rander 4 factions", then "go"): each its own team colour, so everybody
  fights everybody, as the game's rules have it. They stand round the middle, and over the fight each has its ring. A fleet shoots at the biggest
  one, among equals at the first in the game's list; with three sides that would let the same one win every time, so the order is drawn anew
  for each fight.
- **No limit** (**Phex**, 2026-12-26: "simply dont limit it"): up to 3,000 fleets a side, where setting up takes seconds. Over six players a
  side stands in stacks of five over each other, the camera starts further away, and from 1,200 ships on far flagships are light too. How fast
  it is, is up to the phone (**Phex**: "> 30 fps are more than sufficiant"): 38 fps with 4 x 100 fleets; 4 x 300 was at 6 fps before the
  rules got faster ([performance.md](performance.md), "Huge battles").
- **Hit points** 1x to 30x, 3x at first (**Phex**: "battle itself needs to last longer. can we have hitpoint multipliers set to 10x?"; 30x is a
  choice): with 10x a duel lasted about 45 s, a skirmish 80 s, a battle 2 minutes. Since fleets fight to the last ship (2026-12-27,
  [rules.md](rules.md)) equal sides take 3 to 18 minutes at 10x, so it starts at 3x now (a choice, it was 10x): mostly one to
  three minutes, up to six with ten fleets a side. Whoever has moved the slider keeps their own. Everybody hits that much softer (`g.testDmg`), so the
  rules are untouched and Darts still beat Lances and so on; the luck of when an effect falls counts less in a longer fight. The game
  itself keeps its own hit points. Kept on the device. From the game your side starts with your colour and ships.
- **Ships in a fleet** (**Phex**, 2026-12-26: "can we have an option to use more models? (like all of an faction)", "all factions means i.e. Orb +
  Reef + Gravity"): a switch in each side's slot ("add a whole faction switch to the first side in each selection", read as: on the first page, one
  for each side), and for all sides at once behind the fight's key Details. Off, **One kind**, as in the game: a fleet's ships are all of its
  type, behind its flagship. On, **All factions**: the side flies the three factions of its colour together, and its slot names them. The fleets
  take turns whose twelve ships and whose flagship they fly, the picked faction first; the other two send eight escorts of other kinds, among them
  four small flagships, so even one fleet shows all three. The first fleet of each side flies the picked faction's mothership in place of its
  flagship. In the result such a side goes by its colour. Such fleets fly a little wider. Looks only: the rules still count only ships of the
  fleet's type. Choices: One kind to begin with, only in the simulator, how many of each.
- **Finer ships** (**Phex**: "add an option for higher quality models?", "can i simply get an control to adjust the details", "why is it
  limited to 800? if anything suggest a useful number (like all big) or up to all"): a slider in Options and behind the fight's key Details.
  None: the light ships as on the map. Up to **All big**, where it starts, more and more of the flagships ("the big ones are worth more
  details"); from there on the others too, **Half** and **All**. It counts among the ships long enough on the screen to show it (24 pixels), those
  near the middle first, with no number to stop at (`HIGH` and `rank` in `games/lms/fight-3d.js`). Finer ones have six times the
  triangles and four times the texture's width (a flagship twice both). They are in `src/ships/game-high/` (53 MB, about 0.5 MB a ship) and come
  only for the factions in the fight, about 5 MB each, once; the fight goes on with the light ones until they are there. The game's own
  View (fights on the map) keeps the light ones. Kept on the device.
- **The fight** is a match of the game's own rules (`rules.js`) with nothing in it but these fleets (`games/sim/battle.js`), shown by
  the same 3D page. So what wins here wins there (not with Maths on Pools). All fleets are in one battle from the start.
- **Its own app**, Pointella Battle (**Phex**, 2026-12-25: "pack the simulator in a standalonr apk"): `android/sim`, on the same shell as the
  dice apps, release `battle-sim` from `main`. Pages and scripts are in the APK; the ships of all twelve factions (27 MB) come once, at the
  first start, then it plays offline ([../resources.md](../resources.md)). It updates itself like the others
  ([../app-updates.md](../app-updates.md)). It needs no release of the game.
- Each fight has another seed, which shifts when each flagship's effect comes, so equal sides win about equally often.
- **Your fleets at the side** (**Phex**, 2026-12-27: "I'm missing the ability to select my own fleet and see if it got destroyed, or focus on my
  fleet"): the first five of your side, the ones named You in the picture, with type and ships left. A tap follows one, another stops that. A beaten one turns dotted and says Beaten;
  a tap on it says so in words. No orders and no Docked there, since nobody comes back (**Phex**, the same day: "in game players could
  rejoin, in the sim not. so thats confusing in the sim only"). Which five, and hiding them behind the result, are choices.
- **Fleets by size** (**Phex**, 2026-12-27, on Wards, Lances and Darts: "one [Ward] is way larger, so you got technically less, basically setting the numbers of the
  darts higher and reducing the hit points based on it"): Options > Fleets, By size (as in the game since rules 38, [rules.md](rules.md), and to begin with) or Even, 20 of each: 40 Darts with half the hit points
  and half the attack of a Lance's place, 20 Lances, 10 Wards with double. A full fleet is worth what it was. Points a ship go the same way. Wards are drawn 1.5 times as long, Darts 0.66 (their number to the power of -0.6, a choice). In code: `CREWS` in `games/sim/battle.js`, `g.size` in
  `games/lms/rules.js`, from `RULES.size`; Even sets all to 1. Measured before the game had it: 60 battles by chance (still with home at half), 50 clear ones: by today's rules the same winner in 43 (another seed alone changes
  6 of the 60), about 9 points of the ships apart, points and time as before; by the pools the same winner in all 60. An even mix has 17% more ships to draw.
- Keys: Setup, Slow (half speed), Details, Effects ([Extra effects](#extra-effects)), Again. Top left how fast it runs (**Phex**, 2026-12-25: "fps would help"): `ui/fps.js` as in
  Brawl; a tap opens the details, with ms a frame for the rules and the 3D view, the ships, the triangles, the maths
  (pool handled and single handled, [pooled-battles.md](pooled-battles.md)) and the build (in the app its own number).
- **The result** (**Phex**, 2026-12-26: "boring result. survivors, retreated, losses"): who won, and for every side its ships in three numbers
  and as a bar: survivors (still in the fight at the end), retreated (left by Leave, or early as a latecomer), losses; the winner first, under it how
  long it took (`games/sim/result.js`). It never lies on the ships (**Phex**, 2026-12-26: "landscape win screen is colliding with the ships"): on its
  side it has the right half, upright the lower one, and the picture moves into the rest (`beside()` in `fight-page.js`, `f3.within`). A touch steers as ever.
- **The win screen** (**Phex**, 2026-12-28: "the ships in the win screen look boring. need some pep up"; of three mocks,
  [win-screen.jpg](../mocks/lms/win-screen.jpg): "I would like a with A ending in C"): the last explosions burn out (1.7 s), then the winners fly at you out of the sun with
  light trails (5 s) and the camera swings beside the hero, the flagship that beat the most ships (3.4 s). It stays there and moves a little by itself; fingers turn and zoom.
  `games/lms/fight-victory.js`; `f3.end(..., best)` starts it, `calm()` puts the light back. Who asked their device for less motion sees the hero at once.
  - **MVP** (**Phex**, the same day: "maybe we will adding a MVP (most valueable player badge) to the most heroic ships owner"): over the result, as the camera arrives: whose flagship it is,
    which one, and how many ships it beat (`best()` in `games/sim/battle.js`, `mvpBadge` in `result.js`). By today's rules every hit is counted (`g.onKill`, only the simulator sets it); by the pools it is the fleet's share of what its pool shot down.
  - Choices, for Phex to confirm: only fleets that are still in it can be the MVP; the hero's own ships, up to six more flagships and 13 groups of nine fly along, not everybody; a mothership only with All factions; simulator only, Last Man Standing's
    fights end as before. With nobody left the camera goes round the empty place as before.

Choices, for Phex to confirm: no monsters, no motherships in the rules, no levels or
upgrades in it.
