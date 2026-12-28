# The Pre-Alpha notice and News

Phex, 2026-12-28: "I need an ingame disclaimer and news, telling clearly: the game is in rapid development and all things
are changing fast. We are in a Pre-Alpha stage ..."

Code: `games/lms/news-tab.js`, used by `ui.js`; the styles are in `lms.html` (`.nw-*`). Tests: `tests/test-lms-news.html`.

## The words

They are Phex's own promises to players, so they stand in one place, `ALPHA` in `news-tab.js`: `short` for the notice,
`parts` for the whole text. The English was smoothed and cut into six headed parts; nothing was added. **Only Phex changes
what they say.** The mail (below), `home.js`, `#welcome` and the Discord news post repeat parts of them: change those too.

## Where it shows

| Where | What |
| --- | --- |
| Over the start screen, once | The notice: Pre-Alpha, all is changing, ideas and testers wanted. **Got it**, or **Read it all** (opens News) |
| **News**, a tab of the start screen and of the menu over a running game | The whole text, then the news of `calendar.js` |
| The version line | "Pre-Alpha" before the version |
| `#welcome` on our Discord server, under Welcome | The whole text, a fixed post (`p-alpha` in `server/discord/layout.js`). Phex: "can this also be hosted on discord as welcome message?" |
| Mail, while you play online | A short form to everybody (`NEWS`, id `pre-alpha`; [mail.md](mail.md)) |

Choices made while building, for Phex to confirm:

- The notice comes after loading and the logo's film, and never over a game: who goes straight in by a link sees it the
  next time the start screen opens.
- The offer of the opening film ([opening-film.md](../opening-film.md)) waits until the notice is closed; who reads on in News is asked the next time.
- It shows once a phone. A new `ALPHA.id` shows it to everybody again; keep the id for a typing mistake.
- A rose dot on the tab until News was opened after something new. Kept on the phone: `lms.news`.
- "Ideas and testing" leads to the project's page on GitHub, as the privacy text does. An invite to our Discord server
  would fit better: put it in `IDEAS_URL`.
- "How to play" reads "How to" where the row of tabs is narrow.

`?news` opens the tab by a link, without the notice. Test pages show the notice only with `?notice`.

## Adding news

An entry at the top of `NEWS` in `calendar.js`: it goes out with the next release, as a mail and on the tab.
