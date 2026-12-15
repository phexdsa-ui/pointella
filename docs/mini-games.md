# Mini-games

Short original games the floating face plays over other apps, opened from
the floater's Games ring, and the same games as pages in the browser
(`games/index.html` hub, `games/<name>.html`).

| Game | File | Idea |
| --- | --- | --- |
| 🧠 Mood memory | `games/mood-memory.js` | Remember the face's moods; streak as coin heads (100 gold, 50 pink, 20 violet, 10 blue, 5 green, singles white); 10 s clock per tap |
| 🌠 Face catch | `games/face-catch.js` | Drag the face to catch blue dots, dodge red stars; flick up to kick; shield after landing |
| 🗿 Dot sculpt | `games/dot-sculpt.js` | Mould the face (Mood / Shape modes); ⭐ keeps it as your own mood or face |
| 🪞 Copy me | `games/copy-me.js` | Copy the face's expression with the camera |
| 🎶 Sing-off | `games/sing-off.js` | Sing the pitch the face sings |
| 🎱 Pool | `games/pool.js` | Two-player pool along the long side, drag anywhere to shoot |
| 🐄 Herd Guard | `packs/herd/` | Fling the face at lumberjacks to save the cows; stampede |

![Herd Guard start screen](mocks/games/start-screen.jpg)

## Shape of a game

`games/<name>.js` exports `createX({ host, face, events: { exit }, act, app })`.
`act` lets the game drive the face: `mood`, `kick`, `bump`, `pose`,
`track` (camera), `mic`. `games/kit.js` has the shared HUD bar, buttons,
full-screen start and game-over cards, best score and a top-10 board.

A new game is added to: `GAMES` and `RINGS.games` in `overlay.html`,
`games/list.js`, `games/<name>.html`, and the user site's games list.

## Rules Phex set

- **No tilt or gyro steering** ("seriously disturbing"). Drag only.
- **No power bars**: any-place drag sets the strength.
- Flicks must be forgiving (Catch: 32 px up in the last 200 ms of a stroke).
- Mood memory's streak uses plain white heads you can tap to peek; no
  coloured "too obvious" counters.
- Every game has a catchy start screen: an animated scene, a bobbing title
  and chips that say how to play.
- The playfield ground reacts in every game ([playfield.md](playfield.md)).

Tests: `tests/test-games.html`, `tests/test-catch-flick.html`,
`tests/test-pool.html`, `tests/test-sculpt.html`, plus one page per newer
feature.
