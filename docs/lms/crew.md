# The crew's stories

Phex: "we make in game character background stories to reveal. slowely. maybe a friend level system". Each of the crew has a story in
five chapters. Once a day Future, your ship's AI, says which of them wants to talk; the chapter comes when you go to them.

| | |
| --- | --- |
| The stories | `src/story/crew-stories.js`: by teller, chapters with a title and their lines |
| Who they are | `src/story/crew-cores.js`: by teller, who, values, what they bring about, what they never do |
| Future's words | `src/story/future-calls.js`: by teller, a line for each chapter and two for one who has been waiting |
| The rules, for the server and the phone | `games/lms/tales.js` |
| The card and the Crew page | `games/lms/crew-view.js` |
| The bubble inside your mothership | `src/station/callers.js`, told by `games/lms/inside-door.js` |
| Kept by the server | `tales` with the player ([people.md](people.md)), message `tales` in `server/lms/match.js` |
| Tests | `tests/test-lms-crew.html`, `server/test/people.test.js` |

## How it goes

1. **One a day contacts you.** Phex: "Unlocking features will happen at first login per day by random. One crew member will tell." The first
   time you are on the map in Chill that day, Future says who on a card. The day is UTC, the same for everybody (a choice).
2. **You go and talk.** Phex: "you still have to manually talk to them. its just limited to one per day who contacts you". *Go inside* leads into
   your mothership ([inside.md](inside.md)): a bubble of three dots hangs over the one who waits, clear of names and keys (above, below or beside them), and a tap on it starts the talk. They are
   aboard for it even while the chair of their own is still missing. Jade is not aboard in 3D: the card's key says *Talk* for him and opens the Crew page (a choice). The Crew page (your own window, tab You) has a *Talk* key too (a choice).
3. **They tell the chapter**: line by line, spoken, the words under each other. The next line comes by itself, or with *Next*.
4. **At its end the friend level rises.** The level is the number of chapters they have told you, 0 to 5. It never falls and gives no strength.
   Leaving before the end doesn't count, and they still wait.

Nothing is lost by *Later* or by days away: who contacted you keeps waiting. Then another one contacts you the next day, and once all who have
something left are waiting, one of them asks again (a choice). A told chapter can be heard again at any time. Nobody contacts you during the
repairs at the start ([repair-start.md](repair-start.md)), only in Chill, and only with nothing open over the map.

## Future brings the word

She is the AI of your ship (Phex): she points you to what is on the crew's minds, and with it runs the friend levels. On the card are her
portrait in dots, small beside it the one who wants to talk, and one spoken line. Choices, for Phex to confirm:

- She says what she noticed, never the story: "Ivan stopped in the middle of a joke today. Something old is on his mind."
- Each chapter has its own line. For somebody who has been waiting since another day she has two others, which don't push: "There is no hurry. He will wait."
- *Go inside* or *Later*, nothing else. Either one, and going to the Crew page, ends her line. After that she is silent until the next day.
- Her portrait shows her white suit, taken as the look of the ship's AI, and her horn.

Her voice and the crew's sound after the first touch on the page, as a browser asks; a card that comes before it is only read. One player
speaks all lines over the map (`theVoice` in `ui.js`), so nobody talks over another.

## For the daily missions

Phex: "which basically can also become a daily quest check. talk to someone". `talked` in the kept state is the day you last heard a chapter
to its end. An old chapter counts too, so the mission can still be done once all is told. The missions themselves are not built
([roadmap.md](roadmap.md#8-daily-missions)). The phone reports the talk, so a reward should stay small or be checked by the server.

## Who tells

| Who | |
| --- | --- |
| Ivan | five chapters: The dealer, The second son, Sold, The raid, Doctor Ivan. The story is Phex's ([relic.md](../relic.md)); Phex: "Yes Ivan can tell the slave part". The lamp, the light behind the hills and the school are choices |
| Delinda, Bärchen | none. Phex: "We have to work without Bärchen and Delindas story. I may add it later" |
| Jade | Made of dots, The day the power ran dry, Halfway, What the dots hear, Whole |
| Nova | Moods, The wrecks, The Wren, The box, The newest piece |
| Marek | A heavy word, The Patience, A good order, Hold the line, The count |
| Rook | What is missing, The high seat, My word, The back door, In time |
| Nyx | Forty-two, The window, The night they came close, They follow me, Look back |
| Spike | The biggest one, The name, First in, The other reason, Half a step behind |
| Vesper | Never ask the price, The house, Small white numbers, Piece by piece, Line forty |
| Doge | Three rules, How Doge plays, The click, The accident, Throw the ball |

The eight are built on a core for each (what they value, what they never do), which Phex agreed on 2027-01-02 with "yes". The chapters
themselves and everything told in them are choices, for Phex to confirm. What ties them together:

- Rook's *The back door* is Ivan's *The raid* from the other side. Neither knows; the player can.
- Marek, Nova and Nyx each tell of the night of the opening ([opening.md](opening.md), the 400 ships): the order, the lamp that came back on, the whales that waited.
- Spike's fear is seen by Nyx; Jade stays in dots because he chose to; Vesper's shopping at Ivan's is a search.
- Marek and Rook are women, as they look and sound in the game.

All nine are seen at once on the Crew page when it stands upright; while one tells, the others make room. On a low, wide screen the list rolls.

## A new teller or chapter

Written in the Character designer's [Story](../designer.md#the-story), saved, then `node tools/story-put.mjs <file>`: it does steps 1 and 5 and the
words and moods of 2 and 4, and names what is left. A new teller also changes the "nine tell, five chapters" in `tests/test-lms-crew.html`. By hand:

1. An entry in `src/story/crew-stories.js`. The chapters' order must not change once players have heard them: only their number is kept.
2. A mood for each line in `src/chars/voices/moods.js`, then `node src/chars/voices/render.mjs --only <who>` ([voices.md](../voices.md)).
3. The titles and lines in every language (`node tests/texts.mjs` says what is missing).
4. Future's lines for them in `src/story/future-calls.js`, with moods and voices too (`--only future`).
5. The voice files in `android/lms/build.gradle.kts`; `tests/test-lms-crew.html` names the missing ones. The app downloads them once
   (bundle `stories`, [resources.md](../resources.md)): without internet before that, a story is only read.

A teller needs a portrait in dots (`games/lms/cast-dots.js`), and a small model to be met in the rooms (`SMALL` in `src/chars/cast/rigged.js`).
Without one (Jade) they talk on the Crew page only.
