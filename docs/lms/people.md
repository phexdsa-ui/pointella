# Last Man Standing: who the players are, and what the server keeps

Phex picked "Yes, the rest of the plan" (friends, blacklist, mail and events, with the plan's suggested answers).
All of those need players the server remembers. This page is the ground they stand on.

| What | Where |
| --- | --- |
| The players, their codes, old keys | `server/lms/people.js` (nothing of Node's in it) |
| The file on the disk and its backups | `server/lms/disk.js` |
| The messages | `server/lms/match.js` (`me`, `code`, `recover`, `newkey`), `games/lms/net.js` |
| The page | `games/lms/people-view.js` (`#people`) |
| Tests | `server/test/people.test.js`, `tests/test-lms-people.html` |

## A player

No account, email or password is needed (**choice**); a Google account can be connected ([google.md](google.md)). A phone has a key (32 hex digits in `localStorage`), and the server
keeps for each key: the public id, name, a number of four digits, team, when last seen, the hash of the recovery
code, and Google's number for the account if one is connected. Others see "Ann #4821": the name and the number (**choice**), because two people can share a name.

- **The key is a login.** It goes only to its own phone, never into anything another player gets. The public id
  (12 hex digits, random) stands for a person everywhere else.
- **A key from before the server kept players** is replaced by a new one, once, at the next hello. Team, bank, Wing,
  buildings and looks go along. The server says `newkey`, the phone writes it down beside the old one and answers
  `keyed`; only then does the server change over. A phone that loses the connection in between sends both
  (`next` in `hello`), so nobody is lost. The old key opens nothing afterwards, also when an older copy of the galaxy
  comes back from a phone. A private window that keeps nothing stays with its key.

The server also keeps who of the crew told them how much of their story ([crew.md](crew.md)). It adds up what two phones of one player know.

## The recovery code

On the You page, folded under "Recovery code": Your number and code in your own window (Friends), or the key on your faction's picture on the start screen.

- 16 letters and numbers without look-alikes, in four groups. The server shows it once and keeps only its hash.
- A new code ends the one before; it asks for a second tap.
- Typed on another phone, that phone plays as that person. It takes a second tap too: who that phone was before is
  left behind. The app and the browser on one phone become the same player this way. The first phone keeps
  working; the one that plays last has the seat.
- Ten tries a connection and 60 a minute over all phones (**choice**).

## The disk

One SQLite file (`node:sqlite`, no package to install), one table of JSON values by kind and key, read whole at the
start.

- `DATA_DIR` says where. On OVH it is `/home/lms/data`, outside the app's folder, so a release leaves it alone
  ([../lms-vps.md](../lms-vps.md)). `:memory:` is for trying it out.
- **The galaxy too**: every 30 s while someone is in it, and when the server stops. A restart no longer needs a phone's
  copy; the copies stay as the second net, and for Render.
- The file holds the keys as they are, not hashed: the galaxy is kept by them. Only the user `lms` can read it and its
  backups.
- **A backup a day** in `data/backup`, the newest seven stay. They are on the same machine: a copy elsewhere is open
  ([../gaps.md](../gaps.md)).
- **No disk** (Render, or one that does not open): the game runs as before, and the page says that this server keeps no
  players.
