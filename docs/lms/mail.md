# Last Man Standing: mail, news and your data

Phex: "a mail / event system with friends, blacklist, ...", then "Yes, the rest of the plan". The numbers and rules
below are the plan's suggestions Phex took with that; what was added while building is marked as a **choice**.

| What | Where |
| --- | --- |
| Boxes, limits, what is kept | `server/lms/mail.js` (`MAIL` holds the numbers) |
| Messages | `mail` and `erase` in `server/lms/match.js`, `net.mail` and `net.erase` in `games/lms/net.js` |
| News for everybody | `games/lms/calendar.js`, `NEWS` |
| The page | `games/lms/people-view.js` (`#people`), its first tab; the disc is `#cam-mail` in `ui.js` |
| Tests | `server/test/mail.test.js`, `tests/test-lms-mail.html` |

## Where it is

The Mail disc stands with the galaxy and station discs while you play online. A rose dot says there is unread mail, a
friend's request or an event without your answer. It opens the People page: Mail, Events ([events.md](events.md)), Friends, Blocked, You. A new mail also says so in a pill over the map.
A phone on its side lays the discs out in two columns from the fourth on (**choice**), or they would run into the chat.

## Four kinds of mail

- **From a player**: up to 500 letters, plain text only. Reply carries the start of what you answer. To a friend (pills), to a
  person from their page (Write), or to "Ann #4821". They need not be online.
- **To the whole Wing**: its founder and stewards, three a day.
- **While you were away**: the game tells you what happened with you gone. Lines gather in one mail until you
  read it, the newest 20: your building was destroyed, your mothership was beaten, your team lost a prize system, your
  Wing's hall is finished, a Wing answered your request. A building that was attacked and still stands is not in it.
- **News** (also on the menu's News tab, [news.md](news.md)): written in `NEWS` and out with a release, so the server needs no password for it (**choice**). An `id` never
  changes: it says who has read it.

Coordinates in a mail are keys, as in the chat ([coordinates.md](coordinates.md)): a tap closes the page and looks there.
The card of a spot has a Mail key that starts a mail with it.

## Limits

- 20 mails an hour to friends and your Wing, 3 an hour to everybody else.
- "Only friends and my Wing may write to me" turns strangers away, and tells them so.
- A blocked player's mail never arrives, and they are not told ([friends.md](friends.md)).
- 100 mails in a box. When it is full the oldest read one goes, then the oldest. A mail goes after 30 days. Keep
  holds one longer; a box full of kept mail takes no more, and the sender hears it.

## What is kept, and Delete my data

The You tab says it in plain words: name and number, team, Wing, bank, looks, buildings, when you were last here, friends
and blocked list, mail, answers to events, and Google's number for a connected account ([google.md](google.md)). No email address, phone number or password. Mail is not encrypted against whoever runs the
server. A change to what the server keeps changes that text and `games/lms-privacy.html` in the same pull request.

"Delete my data" takes a second tap. The server forgets the player, their mail, friends, Wing seat, bank and looks; a
founder's Wing goes to the next in line. Mails they sent stay with the people who got them, without the name ("Someone who
left"). Buildings stay in the galaxy as the team's. The key opens nothing afterwards, also when an older copy of the
galaxy comes back from a phone. Backups hold it for up to seven more days.
