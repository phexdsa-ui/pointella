# Last Man Standing server on Render (free)

Fallback host while Oracle has no free Ampere capacity. The blueprint is
`render.yaml` at the repo root. Free plan only: no card, no upgrades.

## Connect (Phex, once)

1. render.com › Dashboard › **New** › **Blueprint**.
2. **Connect GitHub** if asked, and give the Render app access to
   `phexdsa-ui/pointella` (only this repo is enough).
3. Pick `pointella`, branch `main`. Render reads `render.yaml` and shows one
   service, `pointella-lms` (Free, Frankfurt). **Apply**.
4. First build takes a few minutes. When it is live, open
   `https://pointella-lms.onrender.com/health`: it should answer OK.
   If the name was taken Render adds a suffix: use the URL the dashboard shows.

After that every merge to `main` that touches `server/lms/` or `games/lms/`
deploys by itself.

## URL for the game

- HTTPS: `https://pointella-lms.onrender.com`
- WebSocket: `wss://pointella-lms.onrender.com` (plus the server's ws path)

Render ends TLS, so `wss://` works from the GitHub Pages site with no Caddy.
The server listens on `process.env.PORT` (Render sets it, 10000 by default).

## Free plan limits

- Sleeps after 15 minutes with no HTTP or WebSocket traffic; the next visit
  wakes it in about a minute. The client should show "waking the server"
  and retry, and can call `/health` early (lobby open) to wake it.
- An open WebSocket counts as traffic, so a running match keeps it awake.
- 750 free instance hours a month for the whole workspace (one service
  always on fits).
- No persistent disk: SQLite and any local file are wiped on every restart
  and deploy. Keep only matches in memory there; accounts and history need
  Oracle (or an outside database) later.
- 512 MB RAM, 0.1 CPU: small matches with bots, not 100 a team.
- Render may restart a free service at any time; deploys drop open sockets.
