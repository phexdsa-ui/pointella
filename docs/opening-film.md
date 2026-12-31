# The films: opening, pirates, first fight

Three films played live by our engine, on one page: `games/film.html?film=opening|pirates|battle`. They share their scenes, their
people and their way of telling.

| Film | Length | When it plays | First load |
| --- | --- | --- | --- |
| `opening` | 3:08 | by itself at every start of Last Man Standing, after the Pre-Alpha notice, until it is switched off; again from How to play, "Watch the opening film" | 55 MB |
| `battle` | 0:51 | before the first match against other players (Battle or Rift Breach, online) | 4 MB |
| `pirates` | 1:18 | nowhere yet: kept to be called when somebody first meets pirates | 34 MB |
| `newyear` | 1:56 | nowhere by itself: a page and a video, [new-year-film.md](new-year-film.md) | 60 MB |
| `concert` | 2:46 | nowhere by itself: a page and a video, [concert-film.md](concert-film.md) | 113 MB |

Phex, 2026-12-28: "you can make it one nice long intro sequence. just in a serious quality style. not so busy in calm scenes. the whales at start and
end are key features of the game. the scenes arent bad but maybe need to be extended to tell some story. the ground battle should be crew vs pirates".
And: "the pirates short one we can store as scene-asset for later. to pop up when pirates are met the first time. the other one you just made can be a
short intro for first time PvP".

## The story of the opening

Whales pass a quiet station; the fleets are out, a guard walks the corridor. The enemy fleet jumps in and Marek holds the line. The station
calls its explorers home (Marek). They answer (Rook, over the radio) and turn round, but a kraken rips their cruiser in two, and later more monsters hold
them up: no help comes. Raiders land on the deck. While everybody looks outside, the pirates cut through the wall: breach alert. Crew and pirates fight inside while fleets and monsters fight outside. The core is taken, the
mothership goes. The crew gets up between failing lamps and sparks. Outside the enemy fleet turns away and jumps,
from 217 ships to none. One small ship is left among the wrecks, until the whales come back
through them and it flies with them. Then the game's name.

## How our films tell

- **The station tells it.** A small display in the corner says how things stand, the breach alert is the station's own, in dots. No text cards, no black
  pauses: an early cut had them and was too close to another trailer (Phex: "you copied the style a bit too much. give it some breach alert").
- **Calm scenes are calm**: one thing in the picture, ten beats and more. Shots get shorter towards the middle, down to one beat, and long again.
- **After a raid, not a horror film** (Phex: "lights flickering and failing. sparks"): the lamps fail, cables spit, smoke hangs, the crew stands up.
- **Everything has a reason** (Phex on the first cut: the kraken "needs a reason to be shown ... a distress call for support, explorers being delayed by
  monsters"; "please no unmotivated moving characters who look like they are on a sunday walk"): who is in a picture wants something there. No ship flies
  into a monster (Phex: "one of the ships is sinking in a monster in the more monsters scene"): the cruiser turns away in front of the maw. What far away
  people say comes over the radio, with their name before it. The call goes from the station to the explorers, not the other way round (Phex on the second cut:
  "i think you misstook what i meant with the explorers", and yes to the story above). Lines only the films have are in `src/story/film-lines.js`.
- **Who goes down stays down** (Phex: "can we fix the situation where Nyx and Spike lie and knock them off in the later two shots, without messing up the music?"): the films cut the
  corridor's fight up and jump about in its time. So it is told twice (`tell` in `src/story/intro/hall.js`), with the same blows at the same seconds: in `bout` Nyx and Spike take the last one
  standing, in `fight` it knocks them down. Shots before a knock-out use `bout`; Spike goes down, then Nyx (`out(n)` in `shots.js`; `nyx` is the camera on that pair), then Ivan. The cuts and
  the moments of the blows are as before, so the sound file is too.
- **The mothership as a hologram** (Phex: "can we use the mothership design as holo signs"; then, with a picture of the [Interior designer's](interior-designer.md)
  whole ship under its shield: "this mothership view from the interior designer. you can color it blue/red but seriously nicer"): that very model, `src/station/`,
  with its rooms, their names and the honeycomb shield, coloured anew in `src/story/holo.js`. Red is lost, the shield is torn where they came in (the hangar),
  white dots are the raiders on their way to the lift, where the core is. Full in the picture it is drawn live; the small one in the corner is a picture made once a state.
  It is drawn in the film's own canvas before the film's picture, and never changes that canvas' size or pixels: a phone showed only half of it once.
- **Numbers, not words, for the battle**: how many ships are left on each side, 301 against 423 down to 1 against 217.

Choices made while building, for Phex to confirm: the story between the scenes, the one ship we stay with, that the crew loses, the lines (Marek's call, Rook's answers, Bärchen's shout), the
lengths, that Rift Breach counts as a first fight against players too.

## At every start

Phex (2026-12-28): "you could make the intro start each time but make it skipable / turn off. but all who got already an account shall see it".
The opening comes by itself on the plain start screen, for new and old players. It loads at once, with **Skip** and the switch **Play at every start** on the
card; both stand beside the keys for its first eight seconds, and again after a tap. The switch is under How to play too. The logo's own film stays away
when the opening comes, because that ends with the name.

Choices made while building, for Phex to confirm:

- Once a visit: loading the page again within half an hour is the same visit.
- Not for somebody who follows a link into a match, a room or the galaxy, and not over the News tab.
- A browser that allows no sound before a touch plays it silent, with "Tap for sound". Our app has sound at once.
- It asks first (Watch or Skip) where data is saved, less motion is wanted, or the start screen's loading was not waited for.
- When it cannot be loaded, it goes away by itself after a moment.

Kept on the device: `lms.film.always` ('0' is off); for the visit `lms.film.visit`. Code: `start`, `comes`, `setAlways` in `games/lms/story-door.js`.

## Look around

Phex (2026-12-28): "so people see it's in game ... can we let them take control over the camera a bit?" While a film plays, a drag turns the shot's camera,
two fingers (or the wheel) bring it closer, the arrow keys work too. The film goes on; 1.4 seconds after the last finger the camera glides back to where the
director had it. On pause it stays as long as the finger wants. How far: a good way round in space, less in the halls, on the deck and the bridge, so nobody
looks through a wall or the floor. The big hologram turns too. "Drag to look around" stands in the first calm scene, for six seconds, until somebody does.
A tap still shows the keys. `src/story/look.js`; the lengths and limits are choices. A shot can have a `turn` of its own there (sideways, up or down, nearer), set by eye in the studio's Films tool ([studio.md](studio.md#a-film-in-it)).

In the concert film it goes further once: [your note](concert-film.md#your-note).

## How it is made

- **The shot lists** are `src/story/shots.js`, in beats of 90 a minute; its head says what a shot can have. `FILMS` names the films, their sets and sizes.
- **The scenes**: the station's halls and people in `src/story/intro/` ([intro.md](intro.md)), fleets in `src/story/battle/armada.js`, whales, the Orb
  planet, bridge, deck and monsters in `src/story/battle/scenes.js`. `src/story/film.js` puts together what a film needs.
- **Everything follows from the time**: `window.__cut.paint(t, dt)` draws second `t`, whatever was drawn before. `?still=1` loads and waits (recording, tests).
- **The sound is one file a film**, `media/films/<name>.mp3`: voices, blows, alarms, whales and music, made by a script for exactly this cut
  (`tools/film/film.mjs info`, then `tools/film/score.py`; how to call them stands at their top). Made again on 2026-12-29 all three came out as long as the ones here; battle the same,
  opening and pirates close to it, because a few shots changed since. The film
  follows the sound's clock, so they stay together on a slow phone. **A changed shot list needs its sound made again** (`tests/test-film.html` sees a changed length and a line that is not
  where the shot list has it, not a blow that moved).
- **The sound has one bit rate** (`-b:a 160k`, as `score.py` makes it), never a varying one. Phex (2026-12-29): "the voice of grimm in the intro is off. as is the next". The
  lines were in the right place, but the files had been made smaller with a varying bit rate, and in such an mp3 a browser only guesses where a second lies. After a tap for the
  sound, or on after a pause, everything was heard up to 0.7 seconds late.
- **Mouths** follow the lines' own voice files (`readVoice` in `src/chars/voice.js`).
- **The released game** has its own copy of the sound under `/lms/` (`server/live-site.sh`).
- **Over the game**: `games/lms/story-door.js`. `first('battle', then)` opens a film once on a device and runs `then` after it, watched, skipped or not wanted.
  To play the pirates' film: `storyDoor.first('pirates', then)`.
- **The app** downloads what only the films show when one is watched (bundle `films`, [resources.md](resources.md)).

## Another film

1. The story in one sentence, then its shots in beats. 2. Scenes that are there already first. 3. Its entry in `FILMS`. 4. Stills of every shot (`tools/film/film.mjs stills`), looked at.
5. The sound. As a video file, up to 4K: `tools/film/film.mjs video`. 6. `tests/test-film.html` goes over it by itself; who must be seen is in its `SEEN` list.
