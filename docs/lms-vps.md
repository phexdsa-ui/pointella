# Last Man Standing on the OVH server

Players' game server since 2026-12-21 (Phex booked it after Oracle stayed
full): an OVH VPS-1 in Beauharnois, Canada (2 vCores, 4 GB, Ubuntu 26.04). It
answers at `https://158-69-0-205.sslip.io` (`/health`), and the game connects
to `wss://158-69-0-205.sslip.io/lms` (`SERVER_URL` in `games/lms/server-url.js`).
`sslip.io` turns the name into the IP, so Caddy gets a free certificate
without a domain. Render's `pointella-lms` stays as the fallback, and
`pointella-lms-dev` stays the dev server ([lms-render.md](lms-render.md)).

Phex: "i got players all over the world, so wont matter much": from Europe a
round trip is about 120 ms (Render in Frankfurt: 10 ms).

## Measured (2026-12-21, from the PC, one person and bots, one minute)

| Size | Ticks a second (full speed is 20) | Longest pause |
| --- | --- | --- |
| 4 a team | 20.0 | 128 ms |
| 25 a team | 20.0 | 127 ms |
| 100 a team | 20.0 | 274 ms |

So `MAX_SEATS` is 400 there (Render: 200).

## How it is set up

- `server/vps-setup.sh <name>`, once, run by Phex with `sudo`: Node 22 from
  nodejs.org (checked against its checksums), Caddy, a firewall (ssh, http,
  https only), the user `lms`, the settings in `/home/lms/lms.env` (its own
  `SEAL_KEY`, made once) and `lms.service`, a service of `lms`'s own.
- `server/vps-deploy.sh [ref]`: puts that version in `/home/lms/app`,
  installs, restarts. Only the user `lms`, no admin rights; running matches
  go on (the takeover). The release workflow (`live.yml`) runs it on every
  push to `live` with the secret `LMS_SSH_KEY`; without it, it skips.
- Logins: Phex's key and the PC's key as `ubuntu` (admin) and `lms`; the
  release key (`LMS_SSH_KEY`) as `lms` only. Passwords are Phex's alone.
- Logs: `ssh lms@158.69.0.205 journalctl --user -u lms -n 50`.
- **What the server keeps** ([lms/people.md](lms/people.md)): `/home/lms/data`, made by the first deploy that needs it,
  readable by `lms` only: `lms.db` and `backup/`, one a day, seven stay. No deploy touches it. To go back to a backup:
  stop the service, copy the backup over `lms.db` (and remove `lms.db-wal` and `lms.db-shm`), start it again.
- `/health` says `"disk":true` when it keeps them; `false`: the disk did not open, the game runs on without. The Live run's log ends
  with that answer and the server's own `[disk]` lines.
- The chat's translator key ([lms/translate.md](lms/translate.md)) comes from the repo's secrets with a release into `/home/lms/translate.env`.
- Every deploy also puts `server/lms.service` in place, so a change to how the server starts comes with a release.
