# Last Man Standing: the roadmap

Phex's plan for the game, given on 2026-12-29. **Nothing on this page is built yet.** Quotes are Phex's own words, typos left in.
Phex closed the list with "think thats it for now. plenty other things I got planned but later": new ones go under
[Later](#later) or get the next number. The numbers are Phex's and stay, whatever the order of work.

| Mark | Means |
| --- | --- |
| a quote | Phex said it |
| **proposed** | an idea from planning that Phex has not confirmed |
| *There already* | what the game has today that this can build on |

When a feature is started it gets its own doc; its entry here then keeps Phex's words and links there.

## Order of work

Confirmed by Phex on 2026-12-29: "order as above with the studio on parallel. but I would prefer an analysis for duplicates and things to
move in the core first", then "and when the cleanup is done we do a release. then afterwards we start the roadmap". So: analysis, cleanup,
release, features. Each step builds on the one before.

| Step | What | Features |
| --- | --- | --- |
| First | An analysis of the code: what is there twice, and what should move into the core ([engine.md](../engine.md)). Then the cleanup | |
| 0. Then | The release, when the cleanup is done, and a short round of trying it on the phone | |
| 1. A good start | Languages first, because every later text then comes in all of them; repairing the mothership as the first guided steps | 1, 5 |
| 2. Fighting together | Flags, your own formation flight, rally leaders. A mock-up comes first ("will need a mock for sure"). Built 2026-12-29: [flags.md](flags.md); earning the badge comes later | 3, 4, 2 |
| 3. Growing | Level and power, stats and badges with their page, Dot Coins and the action points. First part built 2027-01-02: [profile.md](profile.md). Second: own limits and decay, [own-things.md](own-things.md). Next: crew and gear, then flagships | 12, 13, 7 |
| 4. Reasons to come back | Progress missions, then daily and weekly ones; the weekday events with leaderboards (they need the flags, points and levels); Battle and Rift Breach as fights inside Chill | 10, 8, 9, 6, [Battle and Rift Breach](#battle-and-rift-breach) |
| 5. Wings and rivals | Elite perks for Dot Coins, scouting and shields, combat logs | 11, 14, 15 |
| Alongside | The Pointella studio ([studio.md](../studio.md)), which hardly touches the game; the standalone Battle and Rift Breach apps, which need no levels or Dot Coins | |

## The features

### 1. Languages

"we need languages. Korean, Polish, French, German, Russian and Vietnamese as first"

*Built:* every text of the game in all six, a key to pick one ([languages.md](languages.md)). Open: a look by people who speak them, and voices
(one pack a language). The chat's Translate ([translate.md](translate.md)) turns what players write.

### 2. Rally leaders

"that's a badge which has to be earned in game later. testers can have it no, players get it only if they set a flag for this flag"

- Read as: testers can have it **now**.
- A player with this badge can order a rally's attack (3).

*There already:* the tester badge ([testers.md](testers.md)).

### 3. Flags

"we need flags (positional marker) of different kinds". "will need a mock for sure"

- **Personal ones.**
- **Event based ones**: "there may be more events coming so per event, with a timer activateable before the event launches".
- **Formation rally points for battles**: "lasting only for some time. players joining a rally flag will form fleets moving in formation.
  a player with a rally badge can issue an attack. all will see it. fleets will start moving in 5s or when all have clicked - and fly at
  same speed. any 2nd attack command on the same target or a move / attack on another will let that player break formation and fly at full speed".
- **Temporary general flags**: "like ... teleport here (+ player number), primary target, defend ...".

*There already:* coordinates and places you keep ([coordinates.md](coordinates.md)).

### 4. Your own formation flight

"Own formation flight - just for yourself so your fleets don't scatter. Enable/Disable and as move order on the ring. same rule for breaking formation"

The rule is the one of the rally flags (3): a second attack on the same target, or a move or attack on another, breaks the formation, and the fleets fly at full speed.

### 5. The start: repairing the mothership

"the starting sequence should be entering the game with repairing the mothership - after the film desaster. there may be something more
necessary to do as it should guide players"

*There already:* the opening film ([opening-film.md](../opening-film.md)) and the Chill opening scene ([opening.md](opening.md)).

*Built:* [repair-start.md](repair-start.md), eight guided steps from the wreck to ship level 2. Phex on the picture of them: "yes".

### 6. PvE events

"we need next to the core other PvE events in an earlier phase."

- **Monster Hunt**
- **Pirate Invasion** (defense)
- **Ancient awakening**: "a core monster ravages through the zone and must be tracked down and defeated - each time this happens it goes elsewhere"
- **Pirate Hunt**: "find a pirate nest, form a rally. the formation will fly on its own there and attack (a chill variant of the usual rally flag system)"

For all of them:

- "Each event shall be on another week day active."
- "Each with a leaderboard (and some rewards)"
- "Each will cost Action Points to receive rewards, players can participate without those but won't be rewarded."

*There already:* the events page with dates, answers and a countdown ([events.md](events.md)).

### 7. More counters

"we need more counters"

- **Dot Coins**, the credits (Phex named them on 2026-12-29): "&lt;insert name&gt; credits (earnable from treasures or by Ivans sales, ... we got the symbol there)".
- **Action points** of different kinds:

| Points | Start | Fill up to | Come back | For |
| --- | --- | --- | --- | --- |
| Mission points (MP) | 24 | 48 | +1 per 60 minutes | "an action is necessary to take on simple missions. missions will be special hard monster fights or pirate hunts with extra treasures" |
| Exploration points (EP) | 24 | 48 | +1 per 60 minutes ("same 24/48/1 rule") | "needed to discover systems or scan planets" |
| Team points (TP) | | | "awarded based on the event day" | "mostly for events" |

*There already:* the credit sign in Relic dealer, Ivan's game ([relic.md](../relic.md)), as `credit` in the icon list ([icons.md](../icons.md)).

### 8. Daily missions

"a collection system to check off to receive rewards"

- "feed the whales"
- "collect resources"
- "talk to someone": Phex, 2026-12-31, on the crew's stories. *There already:* the day of the last talk is kept (`talked`, [crew.md](crew.md))
- "..." (Phex left the list open)

### 9. Weekly missions

"another collection system to check off to receive rewards". "needs a plan"

The progress missions that become repeatable end up here (10).

### 10. Progress missions

"a list of tasks. they start easy to solve, get harder and harder. and at some point they are repeatable and become part of the weekly
missions (1x solveable per week)"

### 11. What Dot Coins are for: the Wing's elite badges

"an elite badge system for the wing. a wing has a limited number of points. those can be raised but last only some time. points can be
used to purchase temporary elite perks."

A must for these and every other Wing benefit: a bigger Wing always has a small advantage over many smaller ones
([wings.md](wings.md#a-bigger-wing-is-always-a-little-better-a-must)).

**For one player**, "transferable with cooldown":

| Perk | What it does |
| --- | --- |
| Max out | "player gets maximum stats" |
| Champion | "player gets maximum stats on yop of his own" (on top of) |
| Hero | "player gets twice the maximum stats" |

**For everyone** ("alliance wide"):

| Perk | What it does |
| --- | --- |
| Hunters | "increased PvE bonus with increased action point regeneration" |
| Call to arms | "increased PvP bonus everywhere" |
| Core specialists | "bonus in all core fights" |

Hero counts everywhere at full strength, also against players: Phex picked that on a card (2026-12-29) over PvE only and over a very short time in PvP.

*There already:* Wings ([wings.md](wings.md)).

### 12. Level and power

"a level and a power indicator"

The level is the mothership's: "yes level is the mothership level" (Phex, 2026-12-29). The power indicator is new.

*There already:* that level, 1 to 15, earned in Chill ([inside.md](inside.md#ship-levels)).

### 13. Stats and badges

"personal stat development due to rising level and construction or aquiring of badges". "also levels for those badges and a place to show them."

### 14. Looking at opponents

"inspection of opponents from outside. details due to scouting, anti scout shields (long lasting). rough infos when inspecting them on
leaderboards from chat messages, ..."

- **Rough**: from a leaderboard, a chat message and the like.
- **In detail**: by scouting, which a long lasting shield can block.

### 15. Combat logs

"replayable combat logs (in mail)"

*There already:* mail ([mail.md](mail.md)) and the fights in 3D ([battles.md](battles.md)).

## Battle and Rift Breach

"Battle and Rift Breach will become standalone apps playable with default accounts. But the chill universe will get them as fights too and
there everything is active. With leaderboards and rewards"

- **As apps of their own**: everyone plays with a default account, so levels, stats and perks don't count there.
- **As fights in the Chill universe**: everything counts, with leaderboards and rewards.

*There already:* both as modes of the game ([rules.md](rules.md), [rift-breach.md](rift-breach.md)).

## Open questions for Phex

None right now.

## Later

"plenty other things I got planned but later". Empty until Phex tells more.
