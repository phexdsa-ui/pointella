# Last Man Standing server on Render (free)

## Live and newest

Players only ever get what is on the `live` branch. Merging to `main` changes
nothing for them.

| | From | Where |
| --- | --- | --- |
| Server | `live` | the OVH server ([lms-vps.md](lms-vps.md)); `pointella-lms` on Render as the fallback (`render.yaml`) |
| Game page | `live` | `https://phexdsa-ui.github.io/pointella/lms/`; the old link, `games/lms.html`, sends players there |
| App | `live` | release `lms` (`pointella-lms.apk`); the battle simulator's own app follows `main` (release `battle-sim`) |
| Dev server | `main` | `pointella-lms-dev` on Render, with its own page: `https://pointella-lms-dev.onrender.com/`, marked DEV |
| Newest page | `main` | `games/lms.html?dev` (plays on the dev server), `games/lms.html?galaxy` (the galaxy on the dev server; the released game's Chill opens the galaxy on the live server), and the test pages |

Which one you have: the start screen shows the version (Phex: "lets add a
version number visible on the start screen. also for prebuilds the build
number"). The released game says `v<game version> · build <N>`; main's page
says `Preview · v<game version> · build <N> · <commit> · <time>` in amber; a
copy with no stamp (the app, a local checkout) says `local copy`. The build is
`version.js`, stamped by the Pages workflow and fetched fresh each time.
The galaxy view (no start screen) draws the same line in two short lines
under the minimap, right-aligned, clear of the skills and the chat (it was
behind them on Phex's phone).
A page from an old cached copy shows **Old files · reload** beside the version
and in the game's top bar
([fresh-files.md](fresh-files.md)); the released game gets it with the next release.

**A release** is a pull request from `main` to `live`; Phex merges it. Server,
page and app then update by themselves within a few minutes. `live` takes
nothing but merges from `main`.

## Deploys are paused (2026-12-29 to 2027-01-05)

**Phex**: "deactivate deployment on Render for a week. we reached its pipeline
limit. when we reenable it the deployments need to be chosen wisely".

Both services have `autoDeployTrigger: "off"` in `render.yaml`: no push to
`main` or `live` builds anything on Render. They keep running what they had.
Players notice nothing (the OVH server gets its releases from `live.yml`), but:

- the dev server stays on its last good build (2026-12-29, 06:28 UTC), so
  `games/lms.html?dev` can be newer than the server it plays on;
- the fallback stays on its last release.

Why the limit went: every merge to `main` that touched the game built the dev
server. On 2026-12-28 and 12-29 that was 45 of the 48 deploys; releases were 3.
Render gives 500 build minutes a month and stops all builds when they are gone.

Proposed for afterwards (**choice**, Phex to confirm): `pointella-lms` back to
`commit`, so the fallback follows each release; `pointella-lms-dev` stays
`"off"` and is deployed by hand (Render dashboard › the service › **Manual
Deploy**) when somebody wants to try something online before a release.

## The takeover: matches survive a restart

Phones hold a sealed copy of their match (`server/lms/seal.js`, encrypted with
`SEAL_KEY`): a fresh one every 20 seconds for two of them, and the last one
for all when the server is told to stop (SIGTERM). A phone that comes back to
a server that doesn't know its match hands over its copy; the newest copy is
played on, with the same seats, after about 2 seconds. After a crash up to 20
seconds of play are lost. There is no database, and it works between hosts
with the same key (Render to Oracle). How: the top of `server/lms/match.js`.

The chill galaxy (`docs/lms/galaxy.md`) is kept the same way: phones hold a
sealed copy of the whole galaxy (sleeping systems' records, where everybody
is), and a server that knows less asks the first phone that has a newer one.
`GALAXY_SEED` (default 1, 0: none) and `EXPLORE` (`0`: jumps only along lanes,
for energy; the default is Phex's exploration phase) are optional env vars.
`TESTER_CODE` (default 1234) is the testers' code ([lms/testers.md](lms/testers.md));
their bug reports are at `/reports?code=<the code>` on each server, newest first.

A match can't go on when:

- the rules changed (`RULES_VERSION`): release those when `/health` shows 0
  people;
- the messages changed (the second number of `VERSION` in `sync.js`): players
  have to reload the page, then their match goes on;
- everybody in it closed the page.

`server/live-site.sh` puts the released game into the site, with its fonts and music (a new folder the game
loads from goes in its list, and in `SERVED` in `server/lms/main.js` for the page a server gives out); `live.yml` starts
that run after a push to `live`.

## The chill world

One open world for everybody, beside the matches, with no player limit
(**Phex**: "chill mode has no player limit. one mode for all"). It starts with
10 seats a team (`CHILL_SIZE` = `RULES.chillTeam`); when all are taken, the
server adds one (`addSeat`, a logged command every phone replays) on the team
with the fewest players, at a free spot. Only the server's overall cap
(`MAX_SEATS`, 200 on Render, counted over all matches) stops it (**choice**).
People come and go, nobody's seat is played by a bot, and it never
ends. A lost phone keeps its place for 60 seconds. When the last person has
been gone for a minute, the world is thrown away, and the next one is new. The
rules are in [lms/rules.md](lms/rules.md).

## Hosting

The host for now: Oracle never gave a free machine (187 tries refused,
2026-12-15 to 12-19), and what comes after Render (Oracle, OVHcloud or Render only)
waits on Phex ([lms/online-server.md](lms/online-server.md#where-it-runs-now-2026-12-19)). The blueprint is
`render.yaml` at the repo root. Free plan only: no card, no upgrades.

## Connect (Phex, once)

1. render.com › Dashboard › **New** › **Blueprint**.
2. **Connect GitHub** if asked, and give the Render app access to
   `phexdsa-ui/pointella` (only this repo is enough).
3. Pick `pointella`, branch `main` (where Render reads the blueprint; the
   service itself follows `live`). Render reads `render.yaml` and shows one
   service, `pointella-lms` (Free, Frankfurt). **Apply**.
4. First build takes a few minutes. When it is live, open
   `https://pointella-lms.onrender.com/health`: it should answer OK.
   If the name was taken Render adds a suffix: use the URL the dashboard shows.

After that every release (a merge to `live`) that touches `server/` or
`games/lms/` deploys by itself, unless deploys are paused (above) (also `ui/`, `src/` and `games/lms.html`,
which it serves).

## URL for the game

- HTTPS: `https://pointella-lms.onrender.com`
- WebSocket: `wss://pointella-lms.onrender.com/lms`
- Game page: `https://pointella-lms.onrender.com/games/lms.html?online`

Render ends TLS, so `wss://` works from the GitHub Pages site with no Caddy.
The server listens on `PORT` (Render sets it) and `HOST=0.0.0.0` (set in the
blueprint; its own default is 127.0.0.1). Build `cd server && npm ci`, start
`cd server && npm start` (`node lms/main.js`), Node 22.7 or newer.
phexdsa-ui.github.io and the app may connect; other origins go in `ORIGINS`
(comma-separated) in the Render dashboard.

## Free plan limits

- Sleeps after 15 minutes with no HTTP or WebSocket traffic; the next visit
  wakes it in about a minute. The client should show "waking the server"
  and retry, and can call `/health` early (lobby open) to wake it.
- An open WebSocket counts as traffic, so a running match keeps it awake.
- 750 free instance hours a month for the whole workspace: one service always
  on fits, two don't. Both sleep when nobody is on; don't keep them awake.
  When the hours are used up, both stop until the next month.
- No persistent disk. The server writes nothing there (no `DATA_DIR`, [lms/people.md](lms/people.md)) and keeps matches in memory;
  over a restart the phones carry them (the takeover, above).
- 512 MB RAM, 0.1 CPU. Measured 2026-12-15: 50 a team at full speed, 100 a
  team at 12.6 of 20 ticks a second, so `MAX_SEATS` is 200.
- Render may restart a free service at any time; deploys drop open sockets.
