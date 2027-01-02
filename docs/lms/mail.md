# Last Man Standing: mail, news and your data

Phex: "a mail / event system with friends, blacklist, ...", then "Yes, the rest of the plan". The numbers and rules
below are the plan's suggestions Phex took with that; what was added while building is marked as a **choice**.

| What | Where |
| --- | --- |
| Boxes, limits, what is kept | `server/lms/mail.js` (`MAIL` holds the numbers) |
| One chain a player | `server/lms/chains.js`, `games/lms/chain-list.js` |
| Cards | `games/lms/mail-cards.js` |
| Messages | `mail`, `chains` and `erase` in `server/lms/match.js`, `net.mail`, `net.chains` and `net.erase` in `games/lms/net.js` |
| News for everybody | `games/lms/calendar.js`, `NEWS` |
| The page | `games/lms/people-view.js` (`#people`), its first tab; the disc is `#cam-mail` in `ui.js` |
| Tests | `server/test/mail.test.js`, `tests/test-lms-mail.html` |

## Where it is

The Mail disc is one of the places at the bottom while you play online. A rose dot says there is unread mail, a
friend's request or an event without your answer. It opens the People page: Mail, Events ([events.md](events.md)), Friends, Blocked, You. A new mail also says so in a pill over the map.

## Four kinds of mail

- **From a player**: up to 500 letters, plain text only, in [one chain with them](#one-chain-a-player). To a friend (pills), to a
  person from their page (Write), or to "Ann #4821". They need not be online.
- **To the whole Wing**: its founder and stewards, three a day. Or a [notice](wings.md#notices), once or again and again, with keys for an answer.
- **While you were away**: the game tells you what happened with you gone. Lines gather in one mail until you
  read it, the newest 20: your building was destroyed, your mothership was beaten, your team lost a prize system, your
  Wing's hall is finished, a Wing answered your request. A building that was attacked and still stands is not in it.
- **News** (also on the menu's News tab, [news.md](news.md)): written in `NEWS` and out with a release, so the server needs no password for it (**choice**). An `id` never
  changes: it says who has read it.

Coordinates in a mail are keys, as in the chat ([coordinates.md](coordinates.md)): a tap closes the page and looks there.
The card of a spot has a Mail key that starts a mail with it.

## One chain a player

Phex: "mail exchange between players can stay forever but it needs to be in one chain under the players name".

- All letters with one player stand in one entry of the list: the name, the last line, a number for what is unread, whoever wrote last on top.
  Inside it looks like a group's chat, the field to answer at the bottom; Older letters brings 100 more at a time.
- It stays until you delete it, on a second tap. Each side has its own copy, so the other keeps theirs (**choice**).
- Chains do not count against the 100 mails in a box (**choice**). Letters from before moved into the chains by themselves.
- Who has written to you may be answered like a friend, so the 3 an hour for strangers does not stop a talk (**choice**).
- Somebody who deletes their data: what they wrote stays with the other, under "Someone who left" and without their id.

## Cards

Phex: "we need interactive mail cards for that. screens with buttons and lists and ..." ([mock-up](../mocks/lms/mail-cards.jpg)).
`mailCard` builds every card from the same parts: a face or an icon, a title, rows with an icon, a bar and a key, big keys, a line at the foot.

- **Structures need you**, from Nova: what of yours is worn ([own-things.md](own-things.md)), its health and the time it has left. A key repairs one, Repair all
  the rest, Show goes there on the map. The list is live, not as it was when the mail came, and the mail goes by itself once nothing needs repair.
- **A Wing notice**: its words, how long it goes on, and its keys: yes and no, a vote, or a place ([wings.md](wings.md#notices)).
- The promotion and the reward in the mock-up come with the crew and the events.

## How long a mail stays

Phex: "mails need a maximum life time". The days are **choices**: a warning about structures 3, an event and a Wing notice 7, everything else from the game and to the Wing 30,
what you Keep 90. An open mail says when it goes. Letters between players have no end.

## Groups

Phex, on pictures of the game their players know: "one button to open group chat which opens a chat in the mail function", then "do it all".
[Mock-up](../mocks/lms/hud-chat.jpg). Server `server/lms/groups.js` (`GROUPS` holds the numbers), page `games/lms/group-list.js`, messages
`groups`, `group` and `groupline`; tests `server/test/mail.test.js`, `tests/test-lms-groups.html`.

- **Groups** stands at the bottom of the chat's side ([hud.md](hud.md#the-chat)) while you play online, with a number for lines you have not read. It opens
  the mail, the groups over the letters; with no group yet it starts a new one.
- **A new group**: a name, then tick friends and people of your Wing. Others cannot be asked in, nobody has to say yes, anybody can leave (**choice**).
- **Its chat** looks like the chat panel. With room (680 px and more) the list stays beside it. Coordinates are keys.
- **Settings**: whoever leads the group changes its name and its people; everybody sees who is in it and can leave. When the leader
  leaves, the one longest in it leads (**choice**). Settings and Leave stood under the chat in the mock-up: they moved to its head, so the lines have the room.
- **Translate** in the chat's side works here too ([translate.md](translate.md)).
- A new line while the page is shut says so in a pill, once until you look (**choice**).
- **Limits** (all **choice**): 50 people a group, 20 groups a person, 10 new ones a day, 300 letters a line, 20 lines a minute,
  the newest 100 lines, 30 days.
- Lines of people you blocked do not reach you. Who blocked you is left out when you make a group; you hear how many could not come in, not why.

**Delete read** in the mail takes every read letter that is not kept, on a second tap.

## Limits

- 60 letters an hour to friends, your Wing and who has written to you, 3 an hour to everybody else.
- "Only friends and my Wing may write to me" turns strangers away, and tells them so.
- A blocked player's mail never arrives, and they are not told ([friends.md](friends.md)).
- 100 mails in a box. When it is full the oldest read one goes, then the oldest. Keep
  holds one for 90 days; a box full of kept mail takes no more, and the sender hears it.

## What is kept, and Delete my data

The You tab says it in plain words: name and number, team, Wing, bank, looks, buildings, when you were last here, friends
and blocked list, mail, your groups and what you write in them, answers to events, a Wing's notices with who read and answered them, and Google's number for a connected account ([google.md](google.md)). No email address, phone number or password. Mail is not encrypted against whoever runs the
server. A change to what the server keeps changes that text and `games/lms-privacy.html` in the same pull request.

Both name the address players write to about their data: phex.dsa@gmail.com (given by Phex for this, 2026-12-29). In the
game it is text to mark and copy, no link: the apps' WebViews follow no mail links. A new address goes in both places.

"Delete my data" takes a second tap. The server forgets the player, their mail, groups, friends, Wing seat, bank and looks; a
founder's Wing goes to the next in line. Mails they sent and lines they wrote in groups stay with the people who got them, without the name ("Someone who
left"). Buildings stay in the galaxy as the team's. The key opens nothing afterwards, also when an older copy of the
galaxy comes back from a phone. Backups hold it for up to seven more days.
