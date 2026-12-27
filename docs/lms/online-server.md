# Last Man Standing online server plan

Plan of 2026-12-15 ([performance review](performance.md) for the numbers). Built since then: `server/lms/`, the lobby,
rooms, chat and reconnect. It differs from the plan in three ways: 20 ticks a
second, no keyframes (pages replay the commands and ask for the whole game
when a checksum differs), and one thread for all matches. It runs on Render
(hosting and releases: [../lms-render.md](../lms-render.md)); Oracle never gave
a machine, and where it should run next is open: see
[Where it runs now](#where-it-runs-now-2026-12-19).

## Summary

One Node process on one Oracle Ampere VM runs the real game with the same `games/lms/rules.js` and `bots.js` the browser runs today. Phones send orders and get back orders, events and a keyframe every few seconds. Bots fill every empty or dropped seat, so a match can start with one person.

- **Free tier is now smaller than planned.** Oracle cut Always Free Ampere A1 to **2 OCPUs and 12 GB** (from 4 and 24) on 15 June 2026. One 400-mothership match still fits, with room to spare after the 10 Hz tick fix.
- **The rules already suit a server.** `rules.js` and `bots.js` import nothing from the page, use a seeded random generator, and every command answers `{ ok, why }`. Four small changes make them network-ready (see Architecture).
- **HTTPS forces a domain.** The game is served from GitHub Pages over https, so the browser only allows `wss://` with a real certificate. Caddy gets one from Let's Encrypt for free; it needs a name (a free DuckDNS name or a bought domain).
- **Idle reclaim is the main hosting risk.** Oracle may take back an Always Free VM that sits below 20% CPU, network and memory for 7 days. Moving the account to Pay As You Go, with a $1 budget alert, is the safe fix.
- **No accounts at first.** A device token plus a display name is enough until there are stats worth keeping.

## What Phex must do

These steps need Phex's own accounts, card or clicks; they can't be done from a pull request. Everything after them (code, setup script, CI) can be done in pull requests.

- [ ] **Create the Oracle Cloud account** at oracle.com/cloud/free. It asks for a card to check identity; Always Free use is not charged.
- [ ] **Pick the home region with care.** Always Free compute only runs in the home region, and it cannot be changed later. Pick the region nearest most players. If the console later says "Out of host capacity" for Ampere, that region is full for now; retrying later usually works.
- [ ] **Decide: Always Free only, or Pay As You Go.** Pay As You Go keeps the same free allowance and is the reliable way to avoid idle reclaim. If chosen, add a budget with an alert at $1 straight away.
- [ ] **Create the VM** with the console steps under Hosting (Ampere A1, 2 OCPUs, 12 GB, Ubuntu 24.04 for Arm). Paste in an SSH public key; keep the private key safe.
- [ ] **Get a name for the server.** Free: a DuckDNS subdomain (sign in with GitHub). Paid: a domain from any registrar, about $10 a year. Point it at the VM's public IP.
- [ ] **Run the one-time setup script** that the first server PR adds (`server/setup.sh`), by pasting one command into an SSH session on the VM.
- [ ] **Add two GitHub secrets** to the pointella repo (Settings, Secrets and variables, Actions): `LMS_HOST` (the name) and `LMS_SSH_KEY` (a deploy key the setup script prints). CI then deploys on every merge.
- [ ] **Answer the open questions** at the end of this doc.

## Architecture

The server is plain Node with one dependency (`ws`), in a new `server/lms/` folder that imports `../../games/lms/rules.js` and `bots.js` directly. There is no build step and no second copy of the rules, so a rules change lands on phones and server in the same merge.

```
phones (Pages site, app WebView) --wss--> Caddy :443 --> Node main thread :8080
                                                        |-- match worker (10 Hz)
                                                        |-- match worker ...
                                                        '-- SQLite file
```

Everything a phone sends goes through Caddy to the main thread; only the match worker changes the game.

**On the VM**

- **Caddy** listens on 443, gets and renews the Let's Encrypt certificate, and passes `wss://` traffic to Node on 127.0.0.1:8080.
- **Main thread** (`server/lms/main.js`): WebSockets, hello and tokens, lobby, matchmaking, a `/health` page with version, players and tick time.
- **One worker thread per match** (`match.js`): `createGame` and `createBots`, a fixed 10 Hz loop, the command queue, keyframes. A slow tick in one match never delays sockets or other matches. With 2 OCPUs, plan on one big match (up to 400 motherships) or a few small ones at once.
- **SQLite file** (`node:sqlite`, built in) for tokens, names and later stats. No database server.
- **systemd** keeps Node running and restarts it after a crash or reboot.

**Changes the rules need first** (in `games/lms/`, coordinated with whoever is changing the game):

1. A fixed 10 Hz tick (`g.tick()`); the page already runs a fixed 20 Hz step ([performance.md](performance.md)), so pick one rate for both. Server and phone must step in the same units.
2. Bots get their own random generator. Today `bots.js` draws from `g.rand`, so a phone that does not run the bots would see different item spawns.
3. `g.save()` and `g.load(state)` for keyframes and reconnects.
4. A `RULES_VERSION` export. Server and page refuse to play across versions.

**Alternatives considered**

| Option | Why not now |
| --- | --- |
| Colyseus (Node game-server framework) | Its strength is syncing state objects; this game syncs orders. Its rooms and reconnect are about 200 lines to write ourselves. |
| Nakama (Go) | Heavy for one box; its JavaScript runtime does not load ES modules as they are. |
| Rust or WASM rules on the server | Worth it only if the Node tick turns out too slow; the performance review puts it at tens of ms a second. |
| Cloudflare Durable Objects | No VM to run, but billed by CPU time and duration, and a long 400-player match runs many minutes of CPU. |
| Lockstep (every phone simulates, only inputs sent) | One slow phone stalls everyone, and `Math.sin` is not guaranteed equal across devices. |

## Networking protocol

One WebSocket per phone, JSON messages at first. The server is the only truth; the phone runs its own copy of the rules to move fleets smoothly between corrections.

**How a tick works**

1. A phone sends a command the moment Phex taps: `{t:'cmd', seq, name:'send', args:[fleetIds, target]}`. The page shows it at once as pending.
2. The server queues it, applies it at the start of its next 10 Hz tick through the same `g.send(...)`, and gets `{ ok, why }` back.
3. At the end of the tick it broadcasts `{t:'tick', n, cmds, events}`: every command applied that tick (people's and bots'), with its result, and the events that matter (kills, battles, pickups, help asks, mothership down).
4. Every phone applies those commands to its own copy at the same tick number. Fleets fly known routes at known speeds, so copies stay close.
5. Every 3 s the server sends a keyframe (`g.save()`), and the phone eases any drift back over a quarter of a second. Kills, points and the winner always come from the server, never from the phone's copy.

**Messages**

| Direction | Message | Holds |
| --- | --- | --- |
| phone to server | `hello` | token, name, `RULES_VERSION` |
| phone to server | `queue` | match size wanted, party code |
| phone to server | `setup` | fleet types and flagships (during the setup phase) |
| phone to server | `cmd` | seq, command name, arguments |
| phone to server | `view` | camera centre and zoom, a few times a second, for interest management |
| server to phone | `welcome` | player id, token, server version |
| server to phone | `lobby` | queue state, teams, countdown |
| server to phone | `start` | seed, players, map size, tick number |
| server to phone | `tick` | tick number, commands with results, events |
| server to phone | `key` | the whole game state (keyframe) |
| server to phone | `ack` | seq, ok, why (for a refused command) |

**Bandwidth.** Orders and events come to about 2 KB/s per phone at 400 motherships (performance review figure). A keyframe of 2,000 fleets is about 30 KB in a compact binary form, so 10 KB/s every 3 s; later, a phone gets full detail only for the area its camera and fleets are in. Out of the server: about 400 × 12 KB/s ≈ 5 MB/s (40 Mbit/s) at a full match.

**Reconnect.** The token in `localStorage` maps to a seat for the whole match. A dropped phone's seat is played by a bot after 5 s; on reconnect the server sends the latest keyframe plus the ticks since, and hands the seat back. A seat stays reclaimable until the match ends.

**Bots fill seats.** Every seat starts as a bot; a person joining takes one over on their team. When the countdown ends, the match runs with whatever mix there is.

**Abuse limits.** At most 20 commands a second per socket; anything the rules refuse is answered with `ack` and dropped. Origins allowed: the GitHub Pages site and the app's `https://appassets.androidplatform.net`.

**Versions.** A `hello` with a different `RULES_VERSION` gets `{t:'update'}`, which the page turns into the existing "new version" bubble. Pages and the server deploy from the same merge.

## Lobby, matchmaking and teams

A battle always has 4 teams and a size picked from the same quick picks the setup tab already has (4, 10, 25 or 50 a team, in one row; Phex dropped 2 from the picks, and 100 a team is more motherships than the server takes). The lobby fills a match with people, then starts it on a timer and fills the rest with bots.

- **Rift Breach.** Its own tab on the start screen; a Breach has 2 teams of 5, 10 or 25 ([rift-breach.md](rift-breach.md), step 4).
- **Start screen** ([start-screen.md](start-screen.md)). It connects as it opens. Battle's and Breach's tabs have "Quick match", "New room" and "Join" (a 4-letter code), and the list of open matches with their size and how many people are in.
- **Queue.** The first person to queue for a size opens a match. It starts when every seat is a person, or 60 s after the first person joined, whichever comes first.
- **Teams.** People are spread so every team has the same number of humans, give or take one. A party stays on one team. Bots take the rest of each team.
- **Setup phase.** The match opens in `g.phase 'setup'` for 30 s: people pick fleet types and flagships, then the server calls `g.begin()` for everyone at once.
- **Late join.** While a match is running, a person can take over a bot seat on the team with the fewest humans. The seat keeps its ships and points.
- **After the match.** Results go to everyone, then the lobby offers "Again" with the same party.
- **Capacity guard.** The server refuses a new match when the sum of seats across running matches would pass 400, and the tab says so.

## Accounts and identity

**Built** (players, recovery code, the disk): [people.md](people.md). What follows is the first plan.

Start without sign-in. Add it only when there is something worth keeping across phones, such as stats or a ranking.

| Stage | What a player has | Stored on the server |
| --- | --- | --- |
| First (milestone 2 on) | A random device token in `localStorage` plus a display name | Token hash, name, last seen |
| Later, if stats matter | The same, plus a 6-word recovery code to move to a new phone | Stats per token |
| Only if needed | Sign in with Google or GitHub (OAuth), or Play Games in the app | An account id linked to the token |

- No email, no passwords, nothing personal, so no privacy notice beyond one line in the Online tab.
- Names: 2 to 16 characters, a short blocklist, and a server-side rename for abuse.
- The token is a secret: sent only in `hello` over `wss://`, stored hashed.

## Where it runs now (2026-12-19)

- **Render** (free) is the host, live and dev ([../lms-render.md](../lms-render.md)). It is
  enough up to 50 a team; 100 a team runs at about 12.6 of 20 ticks a second there.
- **Oracle did not work.** Frankfurt answered "Out of host capacity" to all 187 tries to
  create the free Ampere machine (run from Phex's PC, 2026-12-15 to 12-19). Nothing was
  created at Oracle, so nothing costs anything. Phex (2026-12-19): "guess we got none".
- **Options asked of Phex, none picked yet (open):**
  1. Keep trying Oracle with a timer on Phex's PC (every 10 minutes, without a session;
     it stops by itself when a machine is created).
  2. Move the Oracle account to Pay As You Go (stays $0 within the free size; paying
     accounts are said to get machines more easily, nothing promised).
  3. **OVHcloud** (Phex asked: "OVHCloud ?"): not free. Its smallest server, the VPS-1,
     was listed from €4.53 a month with VAT (2 vCores, 4 GB, 500 Mbit/s, no traffic limit,
     data centres in Germany); the "from" price usually comes with a commitment of some
     months. On Phex's PC a 100-a-team match used about 6% of one core, so it would run
     full size, always on (no waking up). The takeover (same `SEAL_KEY`) moves running
     matches over. Phex would book it (Ubuntu 24.04, Germany) with an SSH key made on
     the PC; the setup after that is about 15 minutes.
  4. Stay on Render only.
- Whatever replaces Render keeps Caddy, the setup script and the deploy below; only the
  Oracle console steps are Oracle's own.

## Hosting on Oracle Always Free

One VM, its own public IP, Caddy in front for TLS. No Oracle load balancer: the free one is capped at 10 Mbit/s, below a full match's 40.

**In the Oracle console (Phex)**

1. Networking, Virtual cloud networks, "Start VCN wizard", "Create VCN with Internet Connectivity". Defaults are fine.
2. In the VCN's default security list, add ingress rules for TCP 80 and 443 from `0.0.0.0/0`. Port 22 is already open; SSH stays key-only.
3. Compute, Instances, Create: image **Canonical Ubuntu 24.04** (the aarch64 build), shape **VM.Standard.A1.Flex** with **2 OCPUs and 12 GB**, the public subnet, "Assign a public IPv4 address", and the SSH public key. Boot volume 50 GB (the free total is 200 GB).
4. Make the public IP reserved if the console offers it free, so DNS survives a rebuild.
5. Point the DuckDNS name or the domain's A record (for example `lms.<domain>`) at that IP.

**On the VM (the setup script does this)**

1. Open 80 and 443 in the VM's own firewall too. Oracle's Ubuntu images ship iptables rules that reject everything but SSH, even when the security list allows it; this is the most common "it doesn't connect" cause.
2. Install Node LTS for arm64, Caddy from its apt repository, git, and unattended security upgrades.
3. Create a `lms` user, clone pointella into `/opt/pointella`, run `npm ci` in `server/`.
4. Install `lms.service` for systemd (`Restart=always`, `PORT=8080`, the allowed origins).
5. Write the Caddyfile: `lms.<domain> { reverse_proxy 127.0.0.1:8080 }`. Caddy fetches the certificate on first start and renews it.
6. Make a deploy key for CI that may only run the deploy script, and print it for the `LMS_SSH_KEY` secret.
7. Check: `https://lms.<domain>/health` answers with the version; the test page's "Online" check connects.

**Clients.** GitHub Pages and the app's WebView both reach `wss://lms.<domain>`. The app needs no change for this beyond the page: WebSockets are not navigation, so the appassets rule is not touched.

## Deploy and CI

A GitHub Actions workflow deploys the server on every merge to main that touches `server/` or `games/lms/`, so the server and the Pages site always run the same rules.

1. **Test:** `node --test server/` (match simulation with fake sockets) runs on every pull request, beside the existing checks.
2. **Deploy (main only):** SSH to `LMS_HOST` with `LMS_SSH_KEY`; the key may only run `/opt/pointella/server/deploy.sh <commit>`.
3. **`deploy.sh`:** fetch that commit, `npm ci`, then ask the running server to drain: no new matches, running ones finish (up to 35 minutes, the longest match), then systemd restarts it on the new code.
4. **Check:** the workflow polls `/health` until it reports the new commit, and fails the run if it doesn't within 40 minutes.

While a drain runs, phones on the new page version get "server updating, back in a few minutes" in the Online tab instead of a version clash. Early on, before matches are long, a plain restart is fine.

## Costs, limits and idle reclaim

The server costs nothing on Oracle's free allowance; the only likely spend is a domain at about $10 a year, and DuckDNS makes even that optional.

| Always Free limit (as of today) | Allowance | What a full 400-mothership match uses |
| --- | --- | --- |
| Ampere A1 compute | 2 OCPUs, 12 GB (1,500 OCPU hours, 9,000 GB hours a month) | Under 1 OCPU for the rules and bots after the 10 Hz fix (estimate); under 1 GB |
| Block storage | 200 GB total, 5 volume backups | 50 GB boot volume |
| Outbound data | 10 TB a month | About 18 GB an hour, so about 550 full-match hours a month |
| Flexible load balancer | 1, at 10 Mbit/s | Not used |

**Idle reclaim.** Oracle may reclaim an Always Free VM when, over 7 days, its 95th-percentile CPU, its network and its memory are all under 20%. A game server with no players for a week would match that. Options, best first:

1. **Upgrade to Pay As You Go** and add a $1 budget alert. The free allowance stays; reclaim of idle free instances is a free-tier rule. Staying inside 2 OCPUs and 12 GB keeps the bill at $0.
2. **Keep the box busy on purpose:** a nightly bot-only match at 100 a team for an hour. Useful as a soak test, but it may not lift the 95th percentile over 20% every week.
3. **Accept it:** keep the setup script and Caddy config in the repo so a reclaimed VM is rebuilt in about 15 minutes, plus a weekly boot volume backup.

**Other risks.** Oracle changed the A1 allowance without notice in June 2026, so the plan keeps a 2-OCPU budget with margin. "Out of host capacity" can block creating the VM in busy regions for days. Free-only accounts above the new limits had instances stopped, so the VM must stay at or under 2 OCPUs and 12 GB.

Sources: [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm), [InfoQ on the June 2026 cut](https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/), [Linuxiac on the same change](https://linuxiac.com/?p=214114).

## Milestones

Each milestone is one pull request (or a short run of them) with its tests, and ends with something Phex can try. M0 is Phex's own setup and can run alongside M1 and M2.

Small online matches come at M3; full size (100 a team) waits for M5.

M1 is the rules changes above, in `games/lms/`. M5 depends on the renderer work in [performance.md](performance.md): a phone must draw 400 motherships before it can play them online.

## Tests

Every milestone's pull request carries its tests, as the repo's rules require.

- **Rules changes:** `tests/test-lms.html` gets checks that two games with the same seed and the same command log end in the same state, that `save` then `load` changes nothing, and that bots no longer touch `g.rand`.
- **The page never changes the game it draws.** Its copy stays the server's only as long as every number is the same to the last bit. Drawing moves the fleets between two ticks and puts them back; it kept their places in a `Float32Array` until 2026-12-23, so each frame rounded them, a sum differed within 4 to 14 s, and the page asked for the whole game again and again. `tests/test-lms-rift-online.html` counts wrong sums: there must be none.
- **Server:** `node --test server/` plays whole matches with fake sockets: queue, setup, commands, a dropped socket handed to a bot and back, a refused command, a wrong `RULES_VERSION`, the 20-commands-a-second limit.
- **Page side:** a new `tests/test-lms-online.html` with a fake `WebSocket` that records sends and plays back server messages. It taps a fleet and a target with `tests/test-touch.js` and checks the `cmd` sent, then feeds a keyframe and checks the fleet eases to it.
- **Load:** a script opens 400 fake clients against a local server and reports tick time and bytes per client; it runs on the VM before the first public match.
- **Phone only:** a real match from the app over mobile data, with how it was checked written in the pull request.

## Open questions

- [ ] Where the server goes after Render: keep trying Oracle, Oracle Pay As You Go,
  OVHcloud VPS-1, or Render only ([above](#where-it-runs-now-2026-12-19)).
- [ ] Which region: where will most players be?
- [ ] Pay As You Go (recommended, no idle reclaim) or Always Free only?
- [ ] DuckDNS name (free) or a bought domain?
- [ ] First online target: small matches (4 a team, about 15 minutes) or the full 100 a team from the start? Small first is recommended; it needs only the 10 Hz fix, not the renderer work.
- [x] Chat between players: yes. Team chat, plus Match chat for every human in the match (Phex, 2026-12-15; PRs 164 and 163).
