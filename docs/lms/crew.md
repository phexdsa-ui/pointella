# The crew's stories

Phex: "we make in game character background stories to reveal. slowely. maybe a friend level system". Each of the crew has a story in
five chapters. Once a day one of them contacts you; the chapter comes when you go and talk to them.

| | |
| --- | --- |
| The stories | `src/story/crew-stories.js`: by teller, chapters with a title and their lines |
| The rules, for the server and the phone | `games/lms/tales.js` |
| The card and the Crew page | `games/lms/crew-view.js` |
| The bubble inside your mothership | `src/station/callers.js`, told by `games/lms/inside-door.js` |
| Kept by the server | `tales` with the player ([people.md](people.md)), message `tales` in `server/lms/match.js` |
| Tests | `tests/test-lms-crew.html`, `server/test/people.test.js` |

## How it goes

1. **One a day contacts you.** Phex: "Unlocking features will happen at first login per day by random. One crew member will tell." The first
   time you are on the map in Chill that day, a card says who. The day is UTC, the same for everybody (a choice).
2. **You go and talk.** Phex: "you still have to manually talk to them. its just limited to one per day who contacts you". *Go inside* leads into
   your mothership ([inside.md](inside.md)): a bubble of three dots hangs over the one who waits, and a tap on it starts the talk. They are
   aboard for it even while the chair of their own is still missing. The Crew page (your own window, tab You) has a *Talk* key too (a choice).
3. **They tell the chapter**: line by line, spoken, the words under each other. The next line comes by itself, or with *Next*.
4. **At its end the friend level rises.** The level is the number of chapters they have told you, 0 to 5. It never falls and gives no strength.
   Leaving before the end doesn't count, and they still wait.

Nothing is lost by *Later* or by days away: who contacted you keeps waiting. Then another one contacts you the next day, and once all who have
something left are waiting, one of them asks again (a choice). A told chapter can be heard again at any time. Nobody contacts you during the
repairs at the start ([repair-start.md](repair-start.md)), only in Chill, and only with nothing open over the map.

## For the daily missions

Phex: "which basically can also become a daily quest check. talk to someone". `talked` in the kept state is the day you last heard a chapter
to its end. An old chapter counts too, so the mission can still be done once all is told. The missions themselves are not built
([roadmap.md](roadmap.md#8-daily-missions)). The phone reports the talk, so a reward should stay small or be checked by the server.

## Who tells

| Who | |
| --- | --- |
| Ivan | five chapters: The dealer, The second son, Sold, The raid, Doctor Ivan. The story is Phex's ([relic.md](../relic.md)); Phex: "Yes Ivan can tell the slave part". The lamp, the light behind the hills and the school are choices |
| Delinda, Bärchen | none. Phex: "We have to work without Bärchen and Delindas story. I may add it later" |
| The others | not written yet; until then only Ivan can contact you |

Future is planned as the mothership's AI. Phex: "warning and helping only. Never in attacks". She is not in the game yet.

## A new teller or chapter

1. An entry in `src/story/crew-stories.js`. The chapters' order must not change once players have heard them: only their number is kept.
2. A mood for each line in `src/chars/voices/moods.js`, then `node src/chars/voices/render.mjs --only <who>` ([voices.md](../voices.md)).
3. The titles and lines in every language (`node tests/texts.mjs` says what is missing).
4. The voice files in `android/lms/build.gradle.kts`; `tests/test-lms-crew.html` names the missing ones.

A teller needs a portrait in dots (`games/lms/cast-dots.js`), and a small model to be met in the rooms (`SMALL` in `src/chars/cast/rigged.js`).
Without one (Jade) they talk on the Crew page only.
