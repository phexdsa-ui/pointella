# Brawl: the fighting game

A 3D arcade fighter for the phone, played with taps and swipes alone. Phex: "plan a fighting game for mobile controls
based on taps and swipes. directions mapping to move relativ from where they are entered. highly dynamic but still
somewhat fluent change of animation", "classic arcade with hypers (you can utilize ships for those)", "can be 3D".

Built so far is **step 1, the feel test** (`games/brawl.html`): Spike against Bärchen, who only stands there, is hit,
falls and gets up. It is for tuning the controls and the change of moves on a phone, and for measuring the frame time.

| Step | What | |
| --- | --- | --- |
| 1 | Feel test: gestures, the tap chain, four swipes, moving, changing moves | built |
| 2 | A real fight: blocking, health, rounds, a computer rival | next |
| 3 | Two specials for each fighter | |
| 4 | Hypers: "a multi charge bar", "simple hyper uses one charge. ultra hyper all 3" (Phex): darts for one, the mothership for three | built |
| 5 | The arcade: picking a fighter, a ladder, a boss, a practice room, music | |
| 6 | Online for two, if wanted | |

## Files

| File in `games/brawl/` | What |
| --- | --- |
| `gestures.js` | reads fingers: what is a tap, a swipe, a turn, a resting finger; `FEEL` has every number |
| `rules.js` | who stands where, which move runs, what lands: 60 ticks a second, no picture, no chance; `MOVES` and `RULE` have the numbers |
| `fleet.js` | the eleven fleets and their colors |
| `gear-fx.js` | the jetpack's fire, the blade's light |
| `hyper.js` | the ships of a hyper and those in the background, their shots, the rings while it is called; follows the rules' ticks |
| `motion.js` | one move into the next |
| `body.js` | the rules' fighter on a character's body: which clip (`LOOKS`), the feet, where a fist aims |

The page adds the camera, the sparks (the staged fight's arena) and the bar at the top.

## Controls

The spot a finger lands on is the centre of what it draws (read from "relativ from where they are entered"; for Phex to
confirm). There are no buttons, no fixed stick and no zones: one thumb can do everything, a second one speaks the same language.

| Gesture | Means |
| --- | --- |
| Tap | jab, then cross, then hook |
| Swipe to the rival / down / away | kick / sweep / throw |
| Swipe up | jump; slanted, it jumps that way |
| ... then in the air: tap, tap | air punch, air hook |
| ... to the rival / up / down | air kick / rising kick, which lifts the rival / dive kick, which takes both down |
| Down, then up | launcher; a swipe up after it jumps after the rival |
| Rest | block |
| Rest, then slide | walk, duck (up still jumps, too); a tap in a duck is a low punch |
| Rest, then a short nudge up or down | sidestep |
| Any other swipe with a turn (down, then forward) | special: a flying kick for now, whichever way it turns |
| Stay at the end of that | hyper; stay on with a full bar: ultra hyper |

- Forward is to the rival as seen on the screen. It is asked when the finger lands, so a swipe keeps its meaning.
- Each turn of a swipe starts anew, measured from the corner; drawn round counts too. The strike that began with the
  first leg becomes the special.
- **The jump** is one swipe up (Phex: "hold and up is annoying to jump. just up. follow up moves from there"). The finger may go on
  without lifting: up, then to the rival is a jump and an air kick. A jump also comes out of a blow that landed.
- After a launched rival the jump goes as far as he flies (`follow`), and each air hit keeps the two at the same height for the next.
- A resting finger drags its centre along (`leash`), so turning back answers at once.
- A swipe is known after 24 pixels, before the lift. A move that comes up to 9 ticks (0.15 s) too early waits.
- On a stuttering phone the clock can run ahead of what the finger did; an event from before takes the wrong reading back (`early`).

## Hypers

Phex: "hypers need a multi charge bar. you know simple hyper uses one charge. ultra hyper all 3".

- The bar under the health has three charges of six dots. Hits fill it, a full charge turns gold, and it stays until it is spent. A hyper itself
  fills nothing. For trying it out a fight starts with one charge (`CHARGE.start`).
- **Simple** (`HYPERS[1]`): stay at the end of a special for 0.25 s, then lift. The Dart, the Burster and the Shifter fly over and fire two salvos of three. The fighter
  moves again before the second, so a combo can go on under them.
- **Ultra** (`HYPERS[3]`): stay on for 0.6 s more with a full bar. The rings turn gold, the sky goes dark, the camera makes room, and the mothership's beam
  holds the rival up for ten hits; the last one throws it away. Its Destroyer and Cruiser teleport in at both sides.
- A hyper comes out of the special once that has landed or missed. While it is called the rival hangs where it is.
- Choices made while building, for Phex to confirm: the holding times, the damage, no destroyer for two charges (it was in the plan).

## Ships

Phex: "make sure all ships, especially Orb are in (must be a default). Some moves just causing them to bypass in the background or
teleporting them in", "colors".

- `fleet.js`: all eleven fleets, nine ships each, picked with the **Looks** key; Orb until another one is picked. It is kept on the phone (`brawl.ships`);
  `?fleet=<id>&color=<own|mint|rose|amber|lilac>` goes before that.
- They are the light models of Last Man Standing's map (`src/ships/game/`, 1.5 to 4 MB a fleet) with dots along their edges. They load after the
  fighters; a hyper before that works without them.
- **In the background** (`PASSES` in `hyper.js`), when a move lands, one at a time:

| Move | Ship | How |
| --- | --- | --- |
| Hook / kick / sweep / air kick | Bulwark / Cruiser / Piercer / Burster | flies by |
| Launcher / throw / flying kick / rising kick / dive | Shifter / Jammer / Destroyer / Piercer / Bulwark | teleports in, hangs there, jumps away |

- **Colors**: each fleet has its own light (`OWN`); a team color can be picked instead. It is on the ships' lights, shots, beam and rings, and on your
  fighter's highlights, name and health. The rival is amber, or blue when you are amber.
- Choices made while building, for Phex to confirm: which ship comes with which move, each fleet's light, the rival's color.
- **In the end** (Phex): "seperate mode page and put it in the game in the aerie". Not built yet.

## Gear

Phex: "gear? would make sense too or?" The pieces, suits and glows of [gear.md](gear.md), for both fighters: the **Looks** key has a tab for the
ships and one for each fighter. Looks only, as there: no piece changes a rule.

- What a character wears is the same here and on the Characters page (`pointella-outfits`); `?gear=0` starts without.
- In the moves (`gear-fx.js`): the jetpack burns while its wearer rises, the light blade leaves its light in the air on a blow with that hand.
- An outfit's own glow is on the highlights; without one they have the ships' color.
- Choices made while building, for Phex to confirm: everything is open to wear here; in the Aerie it is to be your commander with what they own.

## Animation

- **The new move takes over at once.** Nothing is faded: each bone's distance from the new move and its speed are kept
  and run down like a damped spring in about 0.1 s, so an arm swings through.
- **It starts where the body is closest to it** (`span`), and its speed is set so that the blow is at its end in the
  tick in which the rules let it land (`meet`).
- **Feet stand still** until the body has gone too far from them; then one steps.
- **Fist and boot go to the real spot** on the rival's body, and both hold still for 4 to 10 ticks at a hit.
- The recorded strikes land after 0.2 to 1.3 s; in the game after 0.1 to 0.37 s (`hit` in `MOVES`).
- Rodin's move called Uppercut shows someone being hit by one: it is what a launched rival does. The launcher and the rising kick are Martelo, the dive is the flying kick.
- The throw is made of our moves: a reach, then the hook's swing, while the rival is carried round. The two do not really hold each other.

## The page

- At the top: names and health, then Again, Slow, Highlights, Sound, Full screen; under them on the left the frames a second, a
  small touch field (`ui/fps.js`) that opens to the slowest frame and how long the code takes. On Phex's phone (2026-12-23): 120 fps,
  code 5.4 ms, slowest 8 ms, so there is room for ships and effects and no lighter fighters are needed. At the bottom: the last move, how fast the gesture was read and when it lands.
- `?a=<id>&b=<id>` other fighters, `?glow=0` without the highlight dots, `?px=1` fewer pixels, `?slow=1`, `?voice=0`.
- The camera stands side-on to the two and stays on its side when they change places.
- It is on the site only: the models are not in the Pointella app.
- Choices made while building, for Phex to confirm: the name Brawl, all numbers, which move sits on which swipe (the launcher moved from up to down, then up).
- Tests: `tests/test-brawl.html`. How it feels and how fast it is, only a phone can say.
