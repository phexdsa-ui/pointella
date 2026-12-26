# The mini-games as apps

Phex, 2026-12-25: "can you make the mini games standalone APKs in that process?" Brawl, Gate Racer and Relic dealer are Android
apps of their own, each on its page (`games/<game>.html`), like the dice and the battle simulator. *Which three, their names and
icons are choices made while building.*

| App | Release, file | Downloaded once |
| --- | --- | --- |
| Pointella Brawl | `brawl`, `pointella-brawl.apk` | ten fighters, their gear, eleven fleets: 93 MB |
| Pointella Racer | `gate-racer`, `pointella-racer.apk` | the ships and what stands along the track, the music: 79 MB |
| Relic Dealer | `relic-dealer`, `pointella-relic.apk` | Ivan and his customers, the music: 58 MB |

The start page links each one at its game. They come from `main`, with every build, like the dice apps.

## How it works

- **One module, a flavour a game**: `android/games`. All three run the shell's full screen page (`DiceActivity`), so they update by
  themselves ([app-updates.md](app-updates.md)) and take new pages without a new APK ([resources.md](resources.md)).
- **The files are found, not listed.** `android/tools/game-apps.mjs` starts at the page and follows its imports, style sheets and
  fonts. Only what a page loads by a name built at run time (models, pictures, sounds) is named there, from the game's own lists where it
  can: a new fighter in `rigged.js` or a new fleet comes along by itself.
- **The big files** (its `bundles`) leave the APK. The first one a game asks for brings the rest along in the background, so after the first
  start with a connection it plays offline. A note says what comes and how big it is.
- **Several of them on one phone** share most of their files through Pointella Assets, when it is installed ([assets-app.md](assets-app.md)).
- **In the page**, `games/game-app.js` does what only the app needs: it says that the pages run, takes the full screen key away, and shows
  the update bubble on the start screen, never during a game. In a browser, and in Last Man Standing's frame round Brawl, it does nothing.
- **The camera hole**: the ground goes under it, controls keep clear of it with `--in-t`, `--in-r`, `--in-b`, `--in-l` (`ui/brand.css`).
- **Icons**: `python3 android/tools/game-icons.py android/games/src`, all in dots.

## A new one

1. Its entry in `GAME_APPS` (`android/tools/game-apps.mjs`).
2. `android/games/src/<id>/res/values/dice.xml`, a drawing in `game-icons.py`, its name in `android/games/build.gradle.kts`.
3. Its lines in `.github/workflows/android-overlay.yml` (search for `relic`) and its `apks` in `home.js`.
4. `gameApp({ busy })` in its page, and a row in `tests/test-game-apps.html`.

`node tests/check-lists.mjs` names what is missing.

## Tests

- `tests/test-game-apps.html`: the page's side, with a made-up `window.Android`.
- `tests/check-lists.mjs`: every file is there, the big ones leave the APK, names, icons and releases agree.
- The workflow checks the built app's pages again (`check-web.mjs`).
