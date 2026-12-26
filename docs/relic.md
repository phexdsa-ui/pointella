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

A day is five different customers, Doge and four of eight others, and five different things out of eight. The sum gives a rank, from Junk man
to Legend of the trade, and a place on the board (kept on the phone, `games/kit.js`). Simulated: a perfect day is about
11,000, a good one 8,600, blind guessing 3,700.

**Doge is the first customer of every day** (Phex: "can i have a humanoid doge face dog who is the first customer in
relic game?", "He is a gamer and big investor"): `FIRST` in `words.js`; the other four are drawn from the eight others.
He speaks doge and doubts each thing in his own words (`doubts`, read by `doubtOf`; without them a customer says the
thing's own `doubt`). Choices made while building: he falls for Secret (an insider tip) and sees through Professor (no big
words), knows machines too well, has a fat purse (1.4, only Vesper has more) and a face that hides nothing, so the
day begins with one that is easy to read.

## Money

Phex: "we need a fancy currency sign and the bidding value been properly nice presented with a clear visual indicator to raise
or lower it". The sign is a gold C with a stroke through it that closes round one rose dot: the icon `credit` in the one icon
list ([icons.md](icons.md)). It stands before every sum in the game (`cash()` in the page) in place of the word "credits". Its
shape, and the two keys with the plate between them, are choices made while building.

## Files

| File in `games/relic/` | What |
| --- | --- |
| `words.js` | everything said: the goods with tales, doubts, answers; the customers, what they like and how they show it |
| `rules.js` | the day, what they believe, the limit, the patience, the face; no picture; `RULE` has the numbers |
| `goods.js` | the eight things as 3D models, built from simple shapes |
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

A place in the Aerie, prizes that count somewhere else, more goods, customers who come back angry.

Tests: `tests/test-relic.html`; `tests/test-relic-view.html` for the engine (lost graphics memory, a slow phone).

## Its app

It is an Android app of its own too, Relic Dealer: [game-apps.md](game-apps.md).
