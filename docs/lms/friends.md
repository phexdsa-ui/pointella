# Last Man Standing: friends and the blacklist

Phex: "a mail / event system with friends, blacklist, ...", then "Yes, the rest of the plan". The numbers and rules
below are the plan's suggestions Phex took with that; what was added while building is marked as a **choice**.

| What | Where |
| --- | --- |
| Rules, lists, who may see what | `server/lms/social.js` |
| Messages | `people` and `person` in `server/lms/match.js`, `net.people` in `games/lms/net.js` |
| The page | `games/lms/people-view.js` (`#people`), tabs Mail ([mail.md](mail.md)), Events ([events.md](events.md)), Friends, Blocked, You ([people.md](people.md)) |
| Tests | `server/test/social.test.js`, `tests/test-lms-friends.html` |

## Friends

- **Add someone** from their name in the chat, on the Wing page or on their commander's picture, from "Met lately" (the
  last 20 people who were in one system or match with you), or by name and number, "Ann #4821". They have to accept.
  Two who ask each other are friends at once (**choice**).
- **On any team.** A friend sees you online or when you were last here. Only friends on your own team see which system
  you are in, because the battle zones are contested; Go opens the galaxy map on it.
- **A stranger** sees name, number, team and Wing tag, nothing else.
- Up to 100 friends. "Appear offline" hides you, your place and when you were last here from all of them. A note on a
  friend is yours alone.
- A request you say No to is not told; they can ask again after a week. 20 requests an hour, 50 waiting (**choices**).

## The blacklist

- **It stops** their chat lines in every tab, their requests and their Wing invitations to events. It ends a friendship.
- **It does not change the fight**: they stay on the map and can attack you.
- **They are not told.** Their request to you looks sent. It goes one way: they still see your lines.
- Block and Remove ask for a second tap (**choice**).
- **Report** sends what you write to the reports page the testers' bug reports use ([testers.md](testers.md)), with who
  it is about. One every 20 s. Open to everybody, not only testers.
- The lines of a blocked player are left out by the server, for new lines only: what is in the chat already stays.
