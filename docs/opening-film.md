# The films: opening, pirates, first fight

Three films played live by our engine, on one page: `games/film.html?film=opening|pirates|battle`. They share their scenes, their
people and their way of telling.

| Film | Length | When it plays | First load |
| --- | --- | --- | --- |
| `opening` | 3:07 | Last Man Standing's start screen offers it at the first visit; again from How to play, "Watch the opening film" | 55 MB |
| `battle` | 0:51 | before the first match against other players (Battle or Rift Breach, online) | 4 MB |
| `pirates` | 1:18 | nowhere yet: kept to be called when somebody first meets pirates | 34 MB |

Phex, 2026-12-28: "you can make it one nice long intro sequence. just in a serious quality style. not so busy in calm scenes. the whales at start and
end are key features of the game. the scenes arent bad but maybe need to be extended to tell some story. the ground battle should be crew vs pirates".
And: "the pirates short one we can store as scene-asset for later. to pop up when pirates are met the first time. the other one you just made can be a
short intro for first time PvP".

## The story of the opening

Whales pass a quiet station; the fleets are out, a guard walks the corridor. The enemy fleet jumps in and Marek holds the line. In the middle of it a
call for help: a kraken has the explorers' cruiser. Marek sends the support wing; it comes too late, the kraken rips the cruiser in two. Raiders land on
the deck. While everybody looks outside, the pirates cut through the wall: breach alert. Crew and pirates fight inside while fleets and monsters fight outside. The core is taken, the
mothership goes; the explorers never got through. The crew gets up between failing lamps and sparks. Outside the enemy fleet turns away and jumps,
from 217 ships to none. One small ship is left among the wrecks, until the whales come back
through them and it flies with them. Then the game's name.

## How our films tell

- **The station tells it.** A small display in the corner says how things stand, the breach alert is the station's own, in dots. No text cards, no black
  pauses: an early cut had them and was too close to another trailer (Phex: "you copied the style a bit too much. give it some breach alert").
- **Calm scenes are calm**: one thing in the picture, ten beats and more. Shots get shorter towards the middle, down to one beat, and long again.
- **After a raid, not a horror film** (Phex: "lights flickering and failing. sparks"): the lamps fail, cables spit, smoke hangs, the crew stands up.
- **Everything has a reason** (Phex on the first cut: the kraken "needs a reason to be shown ... a distress call for support, explorers being delayed by
  monsters"; "please no unmotivated moving characters who look like they are on a sunday walk"): who is in a picture wants something there. What far away
  people say comes over the radio, with their name before it. Lines only the films have are in `src/story/film-lines.js`.
- **The mothership as a hologram** (Phex: "can we use the mothership design as holo signs"): its real hull in dots, twelve sections; red ones are lost,
  white dots are the intruders, the light in the middle is the core (`signs.plan`).
- **Numbers, not words, for the battle**: how many ships are left on each side, 301 against 423 down to 1 against 217.

Choices made while building, for Phex to confirm: the story between the scenes, the one ship we stay with, that the crew loses, the lines (the call, Marek's answer, Bärchen's shout), the
lengths, that the opening asks before it loads, that Rift Breach counts as a first fight against players too.

## How it is made

- **The shot lists** are `src/story/shots.js`, in beats of 90 a minute; its head says what a shot can have. `FILMS` names the films, their sets and sizes.
- **The scenes**: the station's halls and people in `src/story/intro/` ([intro.md](intro.md)), fleets in `src/story/battle/armada.js`, whales, the Orb
  planet, bridge, deck and monsters in `src/story/battle/scenes.js`. `src/story/film.js` puts together what a film needs.
- **Everything follows from the time**: `window.__cut.paint(t, dt)` draws second `t`, whatever was drawn before. `?still=1` loads and waits (recording, tests).
- **The sound is one file a film**, `media/films/<name>.mp3`: voices, blows, alarms, whales and music, made by a script for exactly this cut. The film
  follows the sound's clock, so they stay together on a slow phone. **A changed shot list needs its sound made again** (`tests/test-film.html` sees a changed length only).
- **Mouths** follow the lines' own voice files (`readVoice` in `src/chars/voice.js`).
- **Over the game**: `games/lms/story-door.js`. `first('battle', then)` opens a film once on a device and runs `then` after it, watched, skipped or not wanted.
  To play the pirates' film: `storyDoor.first('pirates', then)`.
- **The app** downloads what only the films show when one is watched (bundle `films`, [resources.md](resources.md)).

## Another film

1. The story in one sentence, then its shots in beats. 2. Scenes that are there already first. 3. Its entry in `FILMS`. 4. Stills of every shot, looked at.
5. The sound. 6. `tests/test-film.html` goes over it by itself; who must be seen is in its `SEEN` list.
