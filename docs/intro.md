# The pirates' story as an intro

`games/intro.html` plays "Nothing personal" live in our engine. Phex, 2026-12-28, after the live shot ran smoothly on the phone: "i am actually at the point where i
want the whole video as intro scene directed. But a bit more guided with headlines. and explanations. and the fight crew vs pirates".

Its scenes also play in the films ([opening-film.md](opening-film.md)).

82 s, six chapters. It ends open: the pirates jump away with the core. Phex, 2026-12-28: "i actually dont want an end. pirates having taken it is fine. that would be the
begin of a story". The rest of the storyboard (the invasion, the deal, the last fight) stays in the script as ideas for that story, with its voices; it is not played.

| Chapter | What happens | Headline |
|---|---|---|
| quiet | the station over its planet, whales, a patrol; an alarm | Your station |
| knock | a ring of sparks, the wall falls in, four walk out of the light | The pirates |
| grimm | their captain, close: "Nothing personal. We just want your core." | Grimm |
| fight | Nyx against Echo, Spike against Viktor, Ivan against Grimm | Crew against pirates |
| core | Rivet carries the star core out, the lamps go out behind the camera | The star core |
| chase | our wings after them through a field of rocks; they jump away | After them |

Choices made while building, for Phex to confirm: every word but Grimm's first line, who fights whom, that the crew loses, the lengths, and that the reading of "intro"
is a page of its own (it does not start before the game).

## How it is made

- **The script** is `src/story/intro/cut.js`: chapters with their length, headline, explanation and lines. Page, voices and tests read it. An explanation is one or two
  short sentences and stays 4.4 seconds. A new line needs its voice ([voices.md](voices.md)).
- **Everything follows from the time.** `intro.show(t)` (`film.js`) draws second `t` and nothing is kept from the picture before, so it can be jumped about in and recorded
  picture by picture. `?t=<seconds>` stands still there, `?from=<chapter>` begins there.
- **The sets**: `hall.js` (the corridor, knock to core) and `space.js` (quiet, chase). A chapter is `{ hits, enter(), at(t) }`; `at` puts everything in its place
  and gives the camera back. `kit.js` has what they share: lights, sparks, flashes and fire, pictures painted once.
- **The people** (`people.js`): Grimm and Ivan are whole, with faces; the others are small models ([characters.md](characters.md), "Small models"), so that two whole ones at
  once are the most a phone has to draw. The small pirates' glowing eyes are two sparks on the head.
  Ivan's skirt, cape and hair swing with the film's clock (`P.swing`): a cut hangs them anew, and a jump in time always the same, so that the same second stays the same picture. Nyx wears her coat as a small model.
- **The fight** is three duels written blow by blow with `createDuel` (`src/story/fight.js`). The camera gives a pair as much room as it needs. Around the last blow the
  time runs at about a quarter of its speed.
- **No stall at a cut**: there are always the same four lights and one sky light, and `warm()` draws each chapter once while it loads.
- **Upright** the picture sees more above and below, so the people stay in it.
- **Sound**: the voices, the blows (`thuds.js`) and the game's music under them. The page starts on a tap, full screen, and lies down where the phone allows it.

## A new chapter

1. Its entry in `cut.js` (`set` names the set) and its voices. 2. Its `at(t)` in a set, or a new set in `film.js`. 3. Look at it with `?t=`. 4. `tests/test-intro.html`
goes over every chapter by itself; who must be in the picture is in its `SEEN` list.
