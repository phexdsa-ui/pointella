# The Market

One of the four [fairs](fairs.md). Phex: "also a market and trading post. thats where the relic game is hosted. and the trash ivan sells is the trash
you get from opening treadures (not everything is valueable)", and Dot Coins are "earnable from treasures or by Ivans sales". Its board
(`games/lms/market-host.js`) has Ivan and the trading post. All numbers here are choices, for Phex to confirm.

## Ivan sells your junk

- **Play** opens [Relic dealer](../relic.md) over the game (`relic.html?in=lms&net=1`). A day is five customers as always. Your junk goes on the counter
  first, one of each kind a day; Ivan's own stock fills the rest, for fun, and pays nothing. The page says which is which.
- **A piece sold is gone and brings 3 to 15 Dot Coins**: its price by 200 (`PAY` and `coinsFor` in `games/relic/rules.js`). That is less than a rare
  treasure brings (25, [profile.md](profile.md)). While you push the price the coins it pays stand beside it. No sale: the piece stays yours.
- **Anybody can be the first customer**, and Doge does not come every day (Phex: "the doge first customer rule must go in LMS"). In Relic dealer on its own
  he still opens every day.
- **No limit a day**: it is limited by the treasures you win (in the plan Phex said "go" to).
- In the Market only Dot Coins have the coin sign. A price is a plain number there, so nobody takes 2,000 for coins.
- The workshop and what was made in it stay out of it. Offline, Ivan sells only his own stock.

**The server counts** (`server/lms/market.js`): it says who comes with what, and the chance. The phone plays the day and sends, for each piece of yours that was sold, the
tale, the answer and the price. The server plays the same deal again and pays only a price the customer would have paid, once. A phone that cheats could
therefore get what the best player gets, and never more than its junk. The customer's limit is known to the phone, because the face needs it at once.

## The trading post

Ore, ice, gas and energy, one for another: you get 60 for 100 (`TRADE` in `games/lms/economy.js`), from your own bank into your own. Crystal and antimatter
stay out, they are rare on purpose. It is a command of the rules (`g.trade`), works in every system of the Market, and offline too.

## The way there

[The Depot](depot.md) has a key on Resources and on Junk: at the Market it opens the board, from an Aerie or another fair it takes the ferry, from
anywhere else it says where the ferry goes from.

## Later, not asked for yet

Players who sell looks and junk to each other for Dot Coins, across teams (in the plan; never for real money); the Market as a place to find strong gear.

Tests: `tests/test-lms-market.html` (touches, a real galaxy on a made-up socket), `server/test/market.test.js`.
