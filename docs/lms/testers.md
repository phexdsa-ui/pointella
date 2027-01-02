# Last Man Standing: testers

Phex: "Before we release I need a testers badge. That shall be connected to
people with a code. We keep it simple for now 1234. Guess i dont need to
explain what a tester needs to be able to do".

Built in `games/lms/tester.js` (the page), `server/lms/match.js` (the server),
tested by `tests/test-lms-tester.html` and `server/test/lms.test.js`.

## The code and the badge

- **The code is 1234** (Phex). On the server it is the `TESTER_CODE`
  environment variable, 1234 when it is not set; in a game without a server
  the page checks `TESTER_CODE` in `tester.js`.
- **Typing it**: in your own window ([hud.md](hud.md#your-own-window)), under Settings,
  **Tester** (`tester` icon) opens a field for the code.
  Enter checks it. A wrong code is refused with a pill; the right one puts the
  badge on and the window closes. The code is not a name: your name stays.
- **Kept on the phone** (`localStorage` `lms.tester`), so it is typed once.
  Online it goes with every hello and the server checks it each time. A server
  with another code answers no, and the phone takes the badge off
  (**choice**: Phex can change the code on the server and old testers lose
  the badge).
- **Where the badge shows** (**choice**):
  - on the top right corner of your own frame (`#avBadge`, a HUD part: on the
    frame's corner, apart from everything else);
  - before the name in the chat, your own lines and, online, every tester's;
  - online, before the name in the room's "who is in" list.
  Not on the map (**choice**: the map stays the game's).

## What a tester can do: the Tester tab

With the badge, the tester disc opens the menu on the **Tester** tab (it is
hidden without the code). The game goes on behind it, as with the rest of
the menu.

- **Report a bug**: a note, then **Send report**. The report adds what the
  page knows: version and build, the page's address, the server and the
  connection, the mode, team size, phase, time and seed, the galaxy system,
  you (name, team, seat, where your mothership is), the screen and browser,
  and the last five errors the page caught (`test-errors.js`).
  - Online it goes to the server: kept in memory (the newest 200) and written
    to the server's log as a `[report]` line. Phex reads them at
    `https://pointella-lms.onrender.com/reports?code=1234` (the dev server the
    same way), newest first. One report a phone every 20 s; testers only (a player's report about another player lands
    there too, with `about`: [friends.md](friends.md)).
  - With no server it opens the phone's share sheet, or copies the report,
    to send to Phex by hand. **Copy** does that online too.
- **Game speed** ×1 ×2 ×4 ×8, **My damage**, **Call bot aid** (below) and **Fill my bank** (yours and your team's:
  ore 2000, ice 1000, gas 600, energy 2000, crystal 100, antimatter 50): only
  in a game of your own. Online the server keeps time and the banks, so they
  are off there (**choice**: no cheats in matches with other people).
- **Players a day**, online only: how many are online now, and for the last seven days the most at once and all who were
  active ([Player numbers](#player-numbers)).
- **The other version**: from the released game, *Play the preview (newest)*:
  main's page on the dev server; from the preview, *Play the released game*.
  Not in the app, whose pages stay its own.
- **My damage** ×1 ×2 ×5 ×10 (Phex: "i would add a damage modifier or a call
  bot aid option"): what your fleets do to fleets, motherships and monsters,
  and your mothership's guns. It is `g.testDmg[pid]` in the rules, set only by
  this tab, never saved and never set by the server, so a match with people
  never has it. It holds for this game (**choice**: a new game starts at ×1).
  Not structures' or turrets' damage (**choice**).
- **Call bot aid**: every bot on your team sends all its free fleets (not
  fighting, not retreating) into your mothership's fight, else to your
  mothership. In chill it calls your ready merc crews on an
  Aid mission ([mercs.md](mercs.md)); with neither it is off.
- **Hire a test merc** (chill, a world of your own): a free Veteran crew
  for an hour, without the Merc dock, up to three ([mercs.md](mercs.md)).
- Speed, damage, bank and bot aid are all for a game of your own only.
- An info line (version and server) and **Take my badge off** (it ends the
  damage modifier too).

These are the choices made for "what a tester needs to be able to do"; Phex
can add to the list.

## Player numbers

Phex: "you could add some statistic counters like concurrent active players and total active players per day requestable".
`server/lms/counts.js` counts them for each day, from midnight to midnight in Vienna:

- **most at once**, and when that was; looked at every 5 s;
- **active**: everybody who was connected for a minute or longer that day, each once (**choice**: the minute). Who only looks at
  the start screen and never played is not counted.

Kept on the server's disk for 400 days, only numbers. For the running day it also keeps which player numbers it has counted, so a
restart counts nobody twice; that list goes with the day. Without a disk the numbers start again with the server.

Three ways to ask: the **Tester tab**; `/players?code=1234` on the server (30 days, JSON); and **`/players`** on our Discord, for
Phex only ([../discord-server.md](../discord-server.md)). The count starts with the release that brings it.

## Gaps

- Reports live in the server's memory: Render's free server sleeps after 15
  minutes and forgets them. The server's log (Render's dashboard, Logs) keeps
  the `[report]` lines. In `docs/gaps.md`.
- Not tried on a phone yet (the keyboard on the code field, the share sheet).
