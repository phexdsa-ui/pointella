# Last Man Standing server on Render (free)

## Live and newest

Players only ever get what is on the `live` branch. Merging to `main` changes
nothing for them.

| | From | Where |
| --- | --- | --- |
| Server | `live` | `pointella-lms` on Render (`render.yaml`) |
| Game page | `live` | `https://phexdsa-ui.github.io/pointella/lms/`; the old link, `games/lms.html`, sends players there |
| App | `live` | release `lms` (`pointella-lms.apk`) |
| Newest page | `main` | `games/lms.html?dev`, and the test pages |

**A release** is a pull request from `main` to `live`; Phex merges it. Server,
page and app then update by themselves within a few minutes. The Render deploy
still ends running matches, so release when `/health` shows 0 people. `live`
takes nothing but merges from `main`.

`server/live-site.sh` puts the released game into the site, `live.yml` starts
that run after a push to `live`.

## Hosting

Fallback host while Oracle has no free Ampere capacity. The blueprint is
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
`games/lms/` deploys by itself (also `ui/`, `src/` and `games/lms.html`,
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
- 750 free instance hours a month for the whole workspace (one service
  always on fits).
- No persistent disk. The server writes nothing and keeps matches in memory,
  so a restart or deploy ends running matches.
- 512 MB RAM, 0.1 CPU. Measured 2026-12-15: 50 a team at full speed, 100 a
  team at 12.6 of 20 ticks a second, so `MAX_SEATS` is 200.
- Render may restart a free service at any time; deploys drop open sockets.
