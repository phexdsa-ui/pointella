# Brawl: the fighting game

A 3D arcade fighter for the phone, played with taps and swipes alone. Phex: "plan a fighting game for mobile controls
based on taps and swipes. directions mapping to move relativ from where they are entered. highly dynamic but still
somewhat fluent change of animation", "classic arcade with hypers (you can utilize ships for those)", "can be 3D".

Built so far is **step 1, the feel test** (`games/brawl.html`): Spike against Bärchen, who only stands there, is hit,
falls and gets up. It is for tuning the controls and the change of moves on a phone, and for measuring the frame time.

| Step | What | |
| --- | --- | --- |
| 1 | Feel test: gestures, the tap chain, four swipes, moving, changing moves | built |
| 2 | A real fight: blocking, health, rounds, a computer rival | next, after Phex tried step 1 |
| 3 | Two specials for each fighter | |
| 4 | Hypers: a meter of three bars calls a dart, a destroyer, the mothership | |
| 5 | The arcade: picking a fighter, a ladder, a boss, a practice room, music | |
| 6 | Online for two, if wanted | |

## Files

| File in `games/brawl/` | What |
| --- | --- |
| `gestures.js` | reads fingers: what is a tap, a swipe, a turn, a resting finger; `FEEL` has every number |
| `rules.js` | who stands where, which move runs, what lands: 60 ticks a second, no picture, no chance; `MOVES` and `RULE` have the numbers |
| `motion.js` | one move into the next |
| `body.js` | the rules' fighter on a character's body: which clip (`LOOKS`), the feet, where a fist aims |

The page adds the camera, the sparks (the staged fight's arena) and the bar at the top.

## Controls

The spot a finger lands on is the centre of what it draws (read from "relativ from where they are entered"; for Phex to
confirm). There are no buttons, no fixed stick and no zones: one thumb can do everything, a second one speaks the same language.

| Gesture | Means |
| --- | --- |
| Tap | jab, then cross, then hook |
| Swipe to the rival / up / down / away | kick / launcher / sweep / throw |
| Rest | block |
| Rest, then slide | walk, jump, duck; a tap there is an air or a low punch |
| Rest, then a short nudge up or down | sidestep |
| Swipe with a turn (down, then forward) | special: a flying kick for now, whichever way it turns |
| Stay at the end of that | the hyper (step 4); the page only says so |

- Forward is to the rival as seen on the screen. It is asked when the finger lands, so a swipe keeps its meaning.
- Each turn of a swipe starts anew, measured from the corner; drawn round counts too. The strike that began with the
  first leg becomes the special.
- A resting finger drags its centre along (`leash`), so turning back answers at once.
- A swipe is known after 24 pixels, before the lift. A move that comes up to 9 ticks (0.15 s) too early waits.
- On a stuttering phone the clock can run ahead of what the finger did; an event from before takes the wrong reading back (`early`).

## Animation

- **The new move takes over at once.** Nothing is faded: each bone's distance from the new move and its speed are kept
  and run down like a damped spring in about 0.1 s, so an arm swings through.
- **It starts where the body is closest to it** (`span`), and its speed is set so that the blow is at its end in the
  tick in which the rules let it land (`meet`).
- **Feet stand still** until the body has gone too far from them; then one steps.
- **Fist and boot go to the real spot** on the rival's body, and both hold still for 4 to 10 ticks at a hit.
- The recorded strikes land after 0.2 to 1.3 s; in the game after 0.1 to 0.37 s (`hit` in `MOVES`).
- Rodin's move called Uppercut shows someone being hit by one: it is what a launched rival does. The launcher is Martelo.
- The throw is made of our moves: a reach, then the hook's swing, while the rival is carried round. The two do not really hold each other.

## The page

- At the top: names and health, then Again, Slow, Highlights, Sound, Full screen; under them the frames a second, the slowest
  frame and how long the code takes. At the bottom: the last move, how fast the gesture was read and when it lands.
- `?a=<id>&b=<id>` other fighters, `?glow=0` without the highlight dots, `?px=1` fewer pixels, `?slow=1`, `?voice=0`.
- The camera stands side-on to the two and stays on its side when they change places.
- It is on the site only: the models are not in the Pointella app.
- Choices made while building, for Phex to confirm: the name Brawl, all numbers, which move sits on which swipe.
- Tests: `tests/test-brawl.html`. How it feels and how fast it is, only a phone can say.
