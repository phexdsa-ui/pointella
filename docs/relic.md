# Relic dealer

A mini-game on its own page (`games/relic.html`): Ivan sells junk as ancient treasure and pushes the price as far as the
customer believes him. Phex picked it from a list of ideas ("relic dealer and gate racer"). It comes from who Ivan is, in
Phex's words: a PhD in archeology "making his money from his charme and ability to sell trash for good".

Built: the first playable version, a day of five customers. Everything below is a choice made while building, for Phex to
confirm or change.

## A deal

1. **They ask.** The customer walks up and says what they are after, and between the lines what they do not want to hear.
2. **The tale.** The junk goes on the counter with what it is really worth (1 to 6 credits). Three tales, each about
   something (Royal, War, Cursed, Love, Machine): one fits the wish, and where there is one, another is about what this
   customer knows too well.
3. **The doubt.** They notice something ("It squeaks. Why does it squeak?"). Three answers, in Ivan's three tones: Charm,
   Professor, Secret. Everyone falls for one and sees through one. 14 seconds; silence is the worst answer.
4. **The price.** It stands on a plate between two keys, Lower (blue, arrows down) and Raise (gold, arrows up): a tap is a step
   of about a tenth, held it runs faster and faster. Over the plate stands the next price up, under it the next one down, and
   the side it moves to lights up. Dragging up or down anywhere works too: it follows the finger, slow at small prices and fast
   at big ones. **The face is
   the only gauge**, there is no bar: they lean in and smile, then go calm, then the eyes go wide and the mouth opens (close
   to the limit), then they lean back, press the lips and shake the head (over it). Then Sell.
   - At or under their limit: sold. In the top tenth: a masterpiece.
   - Over it: they say so and Ivan gets one more try. His price stays where it was (Phex: "dont adjust the price after a
     fail"), so does their limit, and going down is free now. A second time, or more than 1.6 times the limit, and they leave.
   - Going down looks guilty: their limit sinks a little. So creep up instead of trying it out from above.
   - 16 seconds, then they leave.
5. The page says what Ivan got, or that there was no deal, never what they would have paid (Phex: "dont show the max price,
   thats disturbing information").

The faces differ, and that is what one learns over a few days: Vesper frowns before it is too much, Marek and Rook show
things late and faintly, Doge, Spike, Nova and Bärchen are open books (`PEOPLE[id].face`).

A day is five different customers, Doge and four of eight others, and five different things out of twenty (and what the workshop made). The sum gives a rank, from Junk man
to Legend of the trade, and a place on the board (kept on the phone, `games/kit.js`). Simulated with the first eight things: a perfect day is about
11,000, a good one 8,600, blind guessing 3,700.

**Doge is the first customer of every day**, except in [Last Man Standing's Market](lms/market.md) (Phex: "can i have a humanoid doge face dog who is the first customer in
relic game?", "He is a gamer and big investor"): `FIRST` in `words.js`; the other four are drawn from the eight others.
He speaks doge and doubts each thing in his own words (`doubts`, read by `doubtOf`; without them a customer says the
thing's own `doubt`). Choices made while building: he falls for Secret (an insider tip) and sees through Professor (no big
words), knows machines too well, has a fat purse (1.4, only Vesper has more) and a face that hides nothing, so the
day begins with one that is easy to read.

## Ivan

Phex, on a joke after a top sale ("For that I could buy the whole dump"): "ivan would never say such". Who he is, in Phex's words:
"a charming guy planing for investments and training. always thriving to learn new. [...] Born on a colony planet who fell into
medivial state. Raised as the 2nd son of a Barbarian King. Got captured and sold as a slave. Lack of Education. His charme and witt
and will to learn made him valueable. In a raid on their ship he escaped and survived in the shadows. Learnt, educated himself."

So with customers he is warm, quick and curious; alone he thinks of his savings and what to learn next. He never calls his goods junk
and never laughs at a customer. A new line for him keeps to that. For every moment between the deals (`IVAN` in `words.js`) he has
several lines, one by chance and never the same twice in a row (`ivanSays`; Phex: "we need variety anyway").
The new lines are agreed; the extra ones for variety and those of the twelve newer things are choices made while building.
His time as a slave is in no line at the table, only that he once lived in hiding. He tells it himself in his story in Last Man Standing
([lms/crew.md](lms/crew.md); Phex: "Yes Ivan can tell the slave part").

## The things

Twenty. Six of them (teapot, clock, cactus, traffic cone, snow globe, trophy) were kinds from the workshop first, which Phex noticed:
"we had a cactus and a clock already. those aint new or?" So the next six are new shapes, in the shop and as kinds in the workshop:
plastic flamingo, disco ball, rubber chicken, lava lamp, broken umbrella, parking meter. What to add is chosen while building.
**New for the shop means a new shape**, not one the workshop already has.

## Money

Phex: "we need a fancy currency sign and the bidding value been properly nice presented with a clear visual indicator to raise
or lower it". The sign is a gold C with a stroke through it that closes round one rose dot: the icon `credit` in the one icon
list ([icons.md](icons.md)). It stands before every sum in the game (`cash()` in the page) in place of the word "credits". Its
shape, and the two keys with the plate between them, are choices made while building.

## The workshop

Phex: "the game needs an editor to generate more". `games/relic-workshop.html`, the key Workshop on the title card (and its own
address). It is a viewer page ([ui-patterns.md](ui-patterns.md)) with the game's own shop as the picture. What it does and how
is chosen while building, for Phex to confirm:

- **Invent** makes a whole piece of junk at once: one of 22 kinds (vase, teapot, pan, clock, ... `KINDS` in `forge.js`), its
  colours and size, a name, what it is worth, three tales, the doubt and Ivan's three answers. Then every part can be changed: tap a
  kind or a colour, slide tall, wide and dirt, type a line, or tap its die for another idea. A line somebody typed stays when the
  kind changes, the others follow.
- **Customers**: everyone in the cast with a face to read, the four space raiders too, who are not in the shop by themselves. What
  they are tired of, fall for and see through, their purse, their lines, and how their face shows a price (slide a price and
  watch). Reset brings one of the game's own back.
- **Try it** plays one deal with it (`relic.html?try=<key>`), which counts for nothing.
- What was made is kept on the device (`pointella.relic.made`) and comes to the shop by itself: own junk for the second and the fourth
  customer where it fits their wish, and one own customer every day.
- **Share** shows everything as text: Copy sends it, Add takes somebody else's in. Whatever comes in is checked (`readText`).

Its lines have no recorded voice: the words appear and the mouth moves, without sound. To put something made there into the game for
everyone: its text goes into `words.js` (a thing keeps its `look`, so it needs no model in `goods.js`), then moods and
`render.mjs` as for every line.

More ideas: a line in `ideas.js` (it must fit every kind and stand alone). A new kind: one entry in `KINDS`.
The app has the workshop too, without the raiders: their models would make its download a third bigger.

## Files

| File in `games/relic/` | What |
| --- | --- |
| `words.js` | everything said: the goods with tales, doubts, answers; the customers, what they like and how they show it |
| `rules.js` | the day, what they believe, the limit, the patience, the face; no picture; `RULE` has the numbers |
| `goods.js` | the first eight things as 3D models, built from simple shapes (`shapes.js`); the twelve newer ones have a `look` in `words.js`, for `forge.js` |
| `forge.js` | the workshop's 22 kinds of junk, in any colour and size |
| `ideas.js` | the workshop's ideas: whole things and customers from many short parts |
| `made.js` | what was made: kept, checked, put into the game, sent as text |
| `shop.js` | the shop, the night market, the two people, the camera, on the engine's view ([engine.md](engine.md)) |
| `sounds.js` | the price's tick, the till, the no |

The page (`games/relic.html`) runs a day as one async function, `customer()`. It is laid out as a viewer page
([ui-patterns.md](ui-patterns.md)). `?seed=<n>` always gives the same days, `?quick=1` makes every line short, `?voice=0`
starts without voices. A tap on the picture skips the line being said.

A phone holds two people at most: Ivan and the customer. The next one's files load while the player still thinks.

## Voices

Every line is spoken ([voices.md](voices.md)), and only by the one who says it: `spokenLines({ who })` in
`src/chars/voices/lines.js` adds `relicLines()`. A new or changed line needs a mood in `moods.js` and `render.mjs` again.

Jade is not among the customers: he is in dots and has no textured face to read.

## Later, not asked for yet

Customers who come back angry.

It is at the Market in Last Man Standing. `?in=lms` gives the page a close key that leads back there; with `&net=1` Ivan
sells the junk out of your treasures there, for Dot Coins ([lms/market.md](lms/market.md)).

Tests: `tests/test-relic.html`; `tests/test-relic-workshop.html` for the workshop; `tests/test-relic-view.html` for the engine (lost graphics memory, a slow phone).

## Its app

It is an Android app of its own too, Relic Dealer: [game-apps.md](game-apps.md).
