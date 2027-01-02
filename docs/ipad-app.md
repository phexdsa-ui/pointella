# Pointella for iPad: one app, the games as packs

Phex, 2027-01-01: "can we do the same modular pavkaging and extending system as we started on android? having a core app and make the rest
simply signed extensions. bypassing a 3 limit of alt-store that way?", then "yes" to a core app with Last Man Standing as its first pack.

AltStore with a free Apple ID allows three apps, and each stops after seven days unless it is renewed. So the iPad gets one app, `ios/`,
which Apple's system signs and renews. The games are packs inside it: as many as we like, and a new or changed one needs no install.

## What is where

| Part | What it is | How it gets there |
| --- | --- | --- |
| The core app | Swift, no library of others: the pack manager, the game on the whole screen, and a first copy of the start page | `pointella-ipad.ipa` in the release `ipad`, installed with AltStore |
| The list | `ios/packs.json`, signed: every game, film and tool, its tab, order, words and pictures | in the app, and a newer one from the release `ipad` |
| The start page | `games/ipad.html` with its pictures (`thumbs/ipad/`), a signed set like a pack (`web-home`) | the same way |
| A pack | the signed set of pages and scripts that the game's Android app publishes ([resources.md](resources.md), "Pages and scripts") | the game's own release (`lms`, `brawl`, `dice` ...) |
| Big files | models and music under their hash | the releases `res`, `res-2` ..., each once, when first needed |

So there is **one pack for both**: a release of Last Man Standing (main to live) brings its Android app and the iPad the same new pages.
Nothing is built twice. *Choice made while building.*

## How a pack is taken

`ios/Pointella/PackSet.swift` and `PackStore.swift`, the same rules as `WebSet.java`:

1. **Signed.** The list's signature is checked with our key before the list is read. Anything else is refused. The key is the Android apps' one
   ([resources.md](resources.md), "The key"); `tests/check-lists.mjs` compares the two.
2. **All or nothing.** The bundle is unpacked beside the pack in use, and every file is checked by its hash. Only then the pack changes.
3. **A way back.** A new build whose page does not say `window.__started` within 40 seconds of being loaded, or in three starts, gives way to the one before and is
   not offered again. Once it has started it is trusted.

- **A dropped connection**: the list and the bundle are asked for twice more, after one and three seconds. Without the internet it says so at once.
- **Files over 1 MB** are in the Android app, not in its set. The iPad gets them with the pack: three.js from its public address, the rest from the
  repo's `live` branch. Their hashes are in the signed list, so it does not matter who hands them out.
- **Each pack has its own address**, `pointella://lms/...`, so its saved games and settings are its own. Remove takes the files; the saved game stays.
- A pack holds only what a web page can hold. What needs code of the iPad's own belongs into the core app.

## The start page: Stage

![The mock-up Phex chose](mocks/ipad/start-stage.jpg)

Phex, 2027-01-01: "so far there is only LMS on the launch screen. we planned it to be more", then picked "Stage" of three mock-ups: the chosen game on the
whole screen with one big key, the others in a row below, films and tools under tabs of their own.

- **A tap** on a tile puts it on the stage. A second tap, or the key, starts it. A yellow dot: an update is out. An arrow: not on this iPad yet.
- The tab, what was chosen in each, and the picture stay for the next time. Under the key: the size and Remove (two taps). *Choices made while building.*
- **Several things in one pack**: the six films are one download, Dice and Tower are another. They have a tile each, and come and go together.

**It is content** (Phex: "is it generic so we can simply control it via content?"). Merged to `main`, and every iPad has it the next time it is online:

| To change | Where | Needs AltStore? |
| --- | --- | --- |
| What is on it, order, tabs, names, words, pictures | `ios/packs.json`, `thumbs/ipad/` | no |
| How it looks and works | `games/ipad.html` | no: the app takes the new page when it starts the next time, or when you come back from a game |
| What the app itself can do | `ios/Pointella/` | yes, and the page says that a newer app is out |

- A new page that does not say `window.__started` within 20 seconds of being loaded gives way to the one in the app, and is not taken again.
- When the page needs something new of the app, `LEVEL` (`ios/tools/home.mjs`) and `level` (`HomeView.swift`) go up together: older apps keep the page they have.
- What the list says of a pack goes to the page as it is, so a new word in it needs no new app.

## In the app

- **Back to all games**: swipe in from the left edge, then tap All games. An iPad has no back key. *Choice made while building.* On a second page of a pack
  (a system opened from the Galaxy designer) the same key says Back.
- The games ask for `window.Android`, the bridge's name on phones. Here it has `openOutside` (a page of the web over the game, for the Google
  sign-in too), `share`, `close` and `signInLink`. Photos come through the page's own field. Chat is translated by the server only.
- The tools ask for `window.Tool`: `save` opens the iPad's own "where to", `copy` and `pasted` use what was copied (the iPad asks first).
- A film starts at once (`films.html?watch=<id>`), and over, the start page is back. **Max detail** is a switch in the film ([films.md](films.md)).
- The floating head is not here: an iPad lets no app draw over others.
- The app also runs on an iPhone. Nobody asked for that; it costs nothing.

**Online** the game's server lets pages in by where they come from. `pointella://lms` is on its list (`server/lms/main.js`) since 2027-01-01, so
the iPad plays online from the first release after that day. Before it, only offline.

## Onto the iPad

AltStore's own guide: <https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows> (and its page for a Mac). In short:

1. On a Windows PC or a Mac, install AltServer **1.8.8 or newer**. Apple changed its sign-in on 2026-12-25, and older ones fail with error -20970.
2. Connect the iPad by cable, trust the computer, and let AltServer install AltStore (2.3.5 or newer) on it. It asks for an Apple ID; a second one made only for
   this keeps the main one out of it.
3. On the iPad: Settings, General, VPN & Device Management: trust that Apple ID. Then Settings, Privacy & Security: turn on Developer Mode.
4. In Safari on the iPad, download `pointella-ipad.ipa` from the release `ipad`.
5. AltStore, My Apps, the + at the top, pick the file.
6. Once a week AltStore renews it while AltServer runs on the same Wi-Fi. After seven days without that the app does not open until it is renewed; the games in it stay.

The file is not signed by us: AltStore signs it with the Apple ID of whoever installs it. No name is in it.

On Linux there is only an unofficial AltServer. It gets the Apple ID's password, and we have not checked it.

## Adding a game, a film or a tool

A line in `ios/packs.json`. It shows on the iPad and in [Pointella Launcher](launcher.md) on Android:

- `id`: its address, never changed later. `app` and `release`: its web set's name and release, as in `android/tools/game-apps.mjs`. `page`, and `branch`
  (where its files over 1 MB lie).
- `tab`, `title`, `short` (under its tile), `text`; `note` stands instead of the size. `logo` instead of the title.
- `art` (1600 x 1200, what matters right of the middle and above the row) and `tile` (400 x 400), both webp in `thumbs/ipad/`.
- `items`: several things in one pack, each with `id`, `page` and the words and pictures above.
- `core`: the oldest build of this app it runs in.

An app's many voices lie beside its set too: the Scene editor and the Lip tool have 2500 (21 MB). The app gets eight at a time, from GitHub or else from the site, and keeps
each once for all packs, so a broken download goes on where it was.

`node tests/check-lists.mjs` says what is missing, also when a new film or Android app is not on the list. Its page has to say `window.__started`, or the app takes it for
broken. The workflow starts each of them in the simulator: by hand, or when the app's own code changed. A download that failed is tried three times there, a page that does not start is not.

## Building

`.github/workflows/ios.yml` runs on one of GitHub's Macs: an Intel one with iPadOS 26, because jobs for the newer ones (`xcode-27`, iPadOS 27) were thrown away in the queue
on 2027-01-01. Started by hand it can ask for another (`mac`). It runs the tests, then the app gets and starts every pack in a 13-inch iPad
Pro simulator (on a branch the packs of its own Android build). `main` publishes the release `ipad`, a branch a preview `preview-ipad-<branch>` with pictures of the simulator. There is no Mac here, so
`ios/Pointella.xcodeproj` is written by hand: a new Swift file in the folder is found by itself.

A Mac is only used when the app's own code changed (`node ios/tools/home.mjs native` against the released list). Else `main` signs and publishes the list and the page
alone, in about a minute, and no iPad asks for a new app.

## The App Store and TestFlight

Not now: both need Apple's paid developer account, which shows its holder's name. Apple's rules for games loaded inside an app are to be read first.

## Tests

- `ios/PointellaTests` (in the simulator): signature, broken packs, big files once, the way back, byte ranges, a pack running in a real web view (modules,
  worker, storage, WebGL2), the name the server sees, a newer start page and one that does not run. `ios/tools/test-packs.mjs` makes its packs with the tools that make the real ones.
- `tests/test-ipad.html`: the page, with touches, in six sizes. `tests/check-lists.mjs`: both sides agree on key, releases, names and level; everything on the list is complete. `server/test/lms.test.js`: the server lets it in.
- Only a real iPad shows installing, renewing, speed, sound and the edge swipe: [gaps.md](gaps.md) says what was tried.
