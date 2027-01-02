# The mini-games and the tools as apps

Phex, 2026-12-25: "can you make the mini games standalone APKs in that process?" Brawl, Gate Racer and Relic dealer are Android
apps of their own, each on its page (`games/<game>.html`), like the dice and the battle simulator. All of them in one app: [Pointella Launcher](launcher.md). *Which three, their names and
icons are choices made while building.*

| App | Release, file | Downloaded once |
| --- | --- | --- |
| Pointella Brawl | `brawl`, `pointella-brawl.apk` | ten fighters, their gear, eleven fleets: 110 MB |
| Pointella Racer | `gate-racer`, `pointella-racer.apk` | the ships and what stands along the track, the music: 79 MB |
| Relic Dealer | `relic-dealer`, `pointella-relic.apk` | Ivan and his customers, the music: 58 MB |

The start page links each one at its game. They come from `main`, with every build, like the dice apps.

## The tools

Phex, 2026-12-28: "each serious tool needs an APK". *Which ones count as serious, their names and icons are choices made while building.*
The battle simulator has its own module (`android/sim`) and was an app before.

| App | Release, file | Downloaded once |
| --- | --- | --- |
| Ship Designer | `ship-designer`, `pointella-ship-designer.apk` | the parts' texture, 2 MB; a rival ship (about 6 MB) when you fight it |
| Character Designer | `character-designer`, `pointella-character-designer.apk` | the gear and moves, 9 MB, the voices of the stories; a character (about 6 MB) when you open it |
| Galaxy Designer | `galaxy-designer`, `pointella-galaxy-designer.apk` | nothing. The System designer is in it too: the key Inside opens it |
| System Designer | `system-designer`, `pointella-system-designer.apk` | nothing |
| Interior Designer | `interior-designer`, `pointella-interior-designer.apk` | the crew, 13 MB |
| Scene Editor | `scene-editor`, `pointella-scene-editor.apk` | small ship pictures, 27 MB, when Ships is opened; people and ships when a scene first has them |
| Face Tool | `face-tool`, `pointella-face-tool.apk` | a character when you open it |
| Lip Tool | `lip-tool`, `pointella-lip-tool.apk` | a character when you open it |
| Pointella Films ([films.md](films.md), 2026-12-31) | `films`, `pointella-films.apk` | a film when you watch it, 4 to 135 MB |

They are built like the games below, with these differences:

- **`ToolActivity`** (`android/shell`, [Pointella Launcher](launcher.md) plays everything on it) is their screen: Save puts the file into the phone's downloads (before Android 10 Android asks where), Copy
  and Paste use the phone's clipboard. A page in an app can do none of that by itself. Back on a second page goes to the first, and out of a film to the shelf. While a film runs (`Tool.watching`) the screen lies sideways, stays on and is as fast as it can.
- **`toolApp()`** (`games/game-app.js`) is the page's side. The pages' own Save, Open, Copy and Paste stay as they are: it leads them to
  `window.Tool`. Open takes every kind of file, because Android's picker knows no ".json".
- **People and ships come one at a time**, when they are first shown: all of them would be 85 MB of people and 636 MB of ships. What was shown
  once works offline. *Choice made while building.*
- **A link to a page the app does not have** (from the Face tool to the talking frame) opens it on the site, in the phone's browser.
- **The update bubble** waits while a sheet, a plan or a ring is open, and lies on no control.
- **Voices** stay in the APK (`stay` in `game-apps.mjs`): up to 2,300 small files are too many for the release `res`, and an update of the pages alone
  does not bring them again. A changed voice needs the new APK.

## How it works

- **One module, a flavour a game or tool**: `android/games`. The games run the shell's full screen page (`DiceActivity`), so they update by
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

1. Its entry in `GAME_APPS` (`android/tools/game-apps.mjs`). The workflow builds, signs and publishes what is listed there.
2. `android/games/src/<id>/res/values/dice.xml`, a drawing in `game-icons.py`, its name in `android/games/build.gradle.kts`.
   A game also goes into `plays` there.
3. Its `apks` in `home.js`.
4. `gameApp({ busy })` in its page and a row in `tests/test-game-apps.html`; for a tool `toolApp()` and `tests/test-tool-apps.html`.

`node tests/check-lists.mjs` names what is missing.

A game that also opens inside Last Man Standing (a [fair](lms/fairs.md)) goes into that app too: its page is found like here, with
`game-apps.mjs add <id,id>` in `android/lms/build.gradle.kts`.

## Tests

- `tests/test-game-apps.html`, `tests/test-tool-apps.html`: the page's side, with a made-up `window.Android` (and `window.Tool`).
- `tests/check-lists.mjs`: every file is there, the big ones leave the APK, names, icons and releases agree.
- The workflow checks the built app's pages again (`check-web.mjs`).
