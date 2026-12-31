# The films on one shelf

Phex, 2026-12-31: "we got an apk to play the films only?", then: "i want it as tool in the studio, as APK. and the APK should make them selectable. the dancing control
should also be in". So there are three ways to the same films: the page, the app and the studio. *Everything else on this page is a choice made while building.*

## The page and the app

`games/films.html` is a shelf with six cards: the New Year film, **Dance as Ivan**, the [New Year's concert](concert-film.md), Last Man Standing's opening, the first battle and the pirates. Each says how long it is and what it
downloads the first time. One tap and it plays, no second question. At its end, with Skip or with the phone's back key the shelf is there again.

- **Dance as Ivan** goes straight to the end of the New Year film, where the player dances ([new-year-film.md](new-year-film.md#your-turn)). There Ivan is in your hands at once: the stick,
  four dances, the beat. It loads the same files as the film, but gets only that scene ready.
- **Lighter characters** is one switch for all of them. It is on at first on a touch screen, off with a mouse, and kept.
- A film plays in a frame of `games/film.html?in=films` (its parameters are written at the top of its script). The shelf knows nothing about a film but `src/story/shots.js`.
- **A new film**: its entry in `FILMS`, a line in `SHELF` in the page, its picture `thumbs/films/<id>.webp` (960 x 480, taken from the film).

**Pointella Films** (`pointella-films.apk`, release `films`) is that page as an app, built like the other tools ([game-apps.md](game-apps.md)). What it does that a web page can't: while a film
runs it turns the phone sideways (either way up), keeps the screen on and asks for the fastest picture rate the screen has at this size (`FastScreen` in `android/shell`; `Tool.watching`). Files come one
at a time as a film asks for them, then it plays offline. `src/story/film-needs.js` names them, from the same lists the films use, so a new character or a new line comes along by itself.

## In the studio

The Films tool: [studio.md](studio.md#a-film-in-it).

## Tests

`tests/test-films.html` (the shelf, a film, the back key, the dance, with touches, and that the app packs what the films ask for; `test-film.html` checks that for the others),
`tests/test-studio-film.html`, `tests/test-tool-apps.html`, and `FastScreenTest` for the choice of the picture rate.
