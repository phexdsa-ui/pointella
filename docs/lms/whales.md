# Last Man Standing: the space whales

Phex: "space whales (peaceful)"; on the roadmap, among the missions: "feed the whales". Chill only. Rules: `games/lms/feed.js`, drawn by
`whales.js`, the card `whale-card.js`. Tests: `server/test/feed.test.js`, `tests/test-lms-whales.html`. How they look: [model-ships.md](model-ships.md).

- **Where:** every system has a whale and her calf, every third an old whale too. Where they swim is a formula of the game's clock, so
  everybody in a system sees them in the same place, and nothing is sent or saved. Nothing can hit them.
- **Feeding (built, rules version 52; all numbers are choices):** with no fleet selected, a tap on a whale marks it with a ring of dots and
  opens its card, which swims along. **Feed** takes 20 gas from your own bank, or 20 ice if you have too little gas. The meal flies over from your
  mothership, the whale turns mint and sings for a few seconds.
- It is then **full for you** for 10 minutes; the card counts down. Somebody else can still feed it, so nobody waits for others.
- A meal brings 10 points for your ship's level. The daily mission counts meals (step 1 of the missions).
- A planet in front of a whale gets the tap. In the system's 3D view whales can't be tapped yet.

Later (planned with Phex, 2027-01-02): **Whale rescue** on Wednesdays, "find and rescue missions. Matching to the feeding theme"; whales you
rescued are the ones that come to your ship.
