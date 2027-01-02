# The films on one shelf

Phex, 2026-12-31: "we got an apk to play the films only?", then: "i want it as tool in the studio, as APK. and the APK should make them selectable. the dancing control
should also be in". So there are three ways to the same films: the page, the app and the studio. *Everything else on this page is a choice made while building.*

## The page and the app

`games/films.html` is a shelf with six cards: the New Year film, **Dance as Ivan**, the [New Year's concert](concert-film.md), Last Man Standing's opening, the first battle and the pirates. Each says how long it is and what it
downloads the first time. One tap and it plays, no second question. At its end, with Skip or with the phone's back key the shelf is there again.

- **Dance as Ivan** goes straight to the end of the New Year film, where the player dances ([new-year-film.md](new-year-film.md#your-turn)). There Ivan is in your hands at once: the stick,
  four dances, the beat. It loads the same files as the film, but gets only that scene ready.
- **Lighter characters** is one switch for all of them. It is on at first on a touch screen, off with a mouse, and kept.
- **Too much for the device**: Max detail of the New Year film is about 1.7 GB on the graphics card, and a phone's browser throws the page away in the middle and loads it
  again. It began by itself again, for ever (Phex, 2027-01-02: "it loaded. shortly showed the start buttons. and loaded again. in an infinite loop"). Now `src/story/heavy.js` remembers that Max detail was tried until the page
  is left the usual way; a page that comes back without that waits for a tap, offers the lighter characters first and says why, and the shelf turns its switch to them. A start without a tap (`play=1`) counts once.
- **Max detail** is the same switch in the film itself, on the card while it loads and beside the keys a tap shows (Phex, 2027-01-02, on the iPad, whose start page skips the shelf: "i miss at the films
  the high res button"). It says what it downloads. The film loads again and goes on from the same second. Only the films that have two sets of characters have it: New Year, the dance, the concert. On a phone or tablet the New Year
  film and the dance have "More detail" in its place (`moreMb`; [new-year-film.md](new-year-film.md), "Three sizes").
- A film plays in a frame of `games/film.html?in=films` (its parameters are written at the top of its script). The shelf shows what `games/films.json` says.
- **A new film**: its entry in `FILMS`, its line in `games/films.json` (`node tests/check-lists.mjs` prints the line that is missing), its picture `thumbs/films/<id>.webp` (960 x 480, taken from the film).

**Pointella Films** (`pointella-films.apk`, release `films`) is that page as an app, built like the other tools ([game-apps.md](game-apps.md)). What it does that a web page can't: while a film
runs it turns the phone sideways (either way up), keeps the screen on and asks for the fastest picture rate the screen has at this size (`FastScreen` in `android/shell`; `Tool.watching`). Files come one
at a time as a film asks for them, then it plays offline. `src/story/film-needs.js` names them, from the same lists the films use, so a new character or a new line comes along by itself.

## The list on the site

Phex, 2026-12-31: "can the film app simply read a list to extend easy? hosted on the server". The list is `games/films.json`; its order is the shelf's. It is in the app, and the app also reads the
site's copy at each start (and when it comes back to the front after ten minutes). `src/story/film-list.js` puts the two together. *The rest of this section is a choice made while building.*

- A film the app does not have yet stands on the shelf with a dotted rim, as **New**. One tap gets it: the app takes its own signed update ([resources.md](resources.md#pages-and-scripts)), which carries
  the film's code, voices and picture, loads again, and the film starts by itself. No new APK, unless the Android part changed since.
- Merged a few minutes ago, the site can be ahead of the app's build: the card then says that it comes in a few minutes.
- Only plain words and numbers are taken from the list, never an address or code. No net, or nonsense: the shelf stays as it is. In a browser nothing is asked, the page is the newest there anyway.

## A film from a branch

Phex, 2026-12-31: "could code run from a branch?" Yes, from the branch's signed preview build, never from raw files: the app runs only what our key signed. *How is a choice made while building.*

1. Run the Android APK workflow by hand on the branch. Its release is `preview-<branch without claude/>`. The branch needs the same Android part as the app, so merge main first.
2. On main, give the film a line in `games/films.json` with `"branch": "preview-..."`. The films' app shows it as **To try**. On the branch itself the line has no `branch`.
   To try it on one phone without telling every app: put the line on another branch instead and install that branch's preview APK; then the picture goes in there too.
3. A tap takes that build's pages (`Tool.branch`, `SelfUpdate.runBranch`), and the film starts. While a branch is on, **Back to the regular films** stands first on the shelf (`Tool.leave`).
4. Merged: take `branch` out of the line. `tests/check-lists.mjs` fails until it is.

A branch may be older than the pages the app has, not older than its APK. When main has a newer build, its update is offered as always and ends the try.

## In the studio

The Films tool: [studio.md](studio.md#a-film-in-it).

## Tests

`tests/test-films.html` (the shelf, a film, the back key, the dance, with touches, and that the app packs what the films ask for; `test-film.html` checks that for the others),
`tests/test-studio-film.html`, `tests/test-tool-apps.html`, `WebSetTest` (a branch tried and left again), and `FastScreenTest` for the choice of the picture rate.
