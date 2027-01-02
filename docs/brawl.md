# Brawl: the fighting game

A 3D arcade fighter for the phone, played with taps and swipes alone. Phex: "plan a fighting game for mobile controls
based on taps and swipes. directions mapping to move relativ from where they are entered. highly dynamic but still
somewhat fluent change of animation", "classic arcade with hypers (you can utilize ships for those)", "can be 3D".

`games/brawl.html` opens with an arcade select screen: your fighter, then the rival and how strong it is, VS, then the fight, best of three. **Practice** is the first
feel test: the rival only stands there, is hit, falls and gets up.

| Step | What | |
| --- | --- | --- |
| 1 | Feel test: gestures, the tap chain, four swipes, moving, changing moves | built |
| 2 | A real fight: blocking, health, rounds, a computer rival, picking a fighter | built |
| 3 | Two specials for each fighter | |
| 4 | Hypers: "a multi charge bar", "simple hyper uses one charge. ultra hyper all 3" (Phex): three small ships for one, the mothership for three | built |
| 5 | The arcade: a ladder, a boss, music | |
| 6 | Online for two, at the Arena in Last Man Standing ([Online](#online)) | built |
| 7 | The weekly cup ([The cup](#the-cup)) | built |

## Files

| File in `games/brawl/` | What |
| --- | --- |
| `gestures.js` | reads fingers: what is a tap, a swipe, a turn, a resting finger; `FEEL` has every number |
| `rules.js` | who stands where, which move runs, what lands: 60 ticks a second, no picture, no chance; `MOVES` and `RULE` have the numbers |
| `foe.js` | the computer's fighter: `LEVELS`, `PLANS` |
| `coach.js` | training: `LESSONS` (every move, the fingers that make it, what has to happen), what went wrong, what comes next |
| `match.js` | rounds: who has won how many, what is called out, when the next one starts |
| `duel.js` | a whole fight of two people by ticks alone, kept and put back; seen from either side |
| `cup.js` | the weekly cup: the hall, the draw, the rounds, places and coins |
| `net.js` | online: the server's side (who waits, the fights, the week's wins) and a phone's |
| `art/` | the fighters' pictures on the select screen, made by `tools/brawl-art.mjs` |
| `roster.js` | who stands where on the select screen's roster, Random in the middle; how thick each fighter is, for online (`WIDE`: a new fighter needs a line) |
| `room.js` | the dressing room: the fighter or the fleet on a stand, and the camera |
| `picture.js` | one picture of a fighter, for `art/` and of a dressed one on the phone |
| `fleet.js` | the eleven fleets and their colors |
| `gear-fx.js` | the jetpack's fire, the blade's light |
| `hyper.js` | the ships of a hyper and those in the background, their shots, the rings while it is called; follows the rules' ticks |
| `motion.js` | one move into the next |
| `body.js` | the rules' fighter on a character's body: which clip (`LOOKS`), the feet, where a fist aims |

The 3D view, its frames and the speed control are the engine's ([engine.md](engine.md)). The page adds the camera, the sparks (the staged fight's arena) and the bar at the top.

## Controls

The spot a finger lands on is the centre of what it draws (read from "relativ from where they are entered"; for Phex to
confirm). There are no buttons, no fixed stick and no zones: one thumb can do everything, a second one speaks the same language.

| Gesture | Means |
| --- | --- |
| Tap | jab, then cross, then hook |
| Swipe to the rival / down | kick / sweep |
| Swipe away | dash back |
| Away, then to the rival | throw |
| To the rival, then down | roll, under a blow and past the rival |
| Swipe up | jump; slanted, it jumps that way |
| ... then in the air: tap, tap | air punch, air hook |
| ... to the rival / up / down | air kick / rising kick, which lifts the rival / dive kick, which takes both down |
| Down, then up | launcher; a swipe up after it jumps after the rival |
| Rest, or slide back | block; down as well: block low |
| Rest, then slide, or swipe and stay there | walk, duck (up jumps at the lift, too); a tap of a second finger in a duck is a low punch |
| Rest, then a short nudge up or down | sidestep |
| Any other swipe with a turn (down, then forward) | special: a flying kick for now, whichever way it turns |
| Half a circle | hyper |
| A full circle, with a full bar | ultra hyper |

- Forward is to the rival as seen on the screen. It is asked when the finger lands, so a swipe keeps its meaning.
- **A move comes when the finger lifts.** Phex: "the input should trigger moves on release". So a swipe with a turn is one move, without the start of
  another one before it. What lasts (blocking, walking, ducking) works while the finger is down. A swipe that stays for 0.25 s where it ends is a slide.
- Each turn of a swipe starts anew, measured from the corner; drawn round counts too.
- **Dash back** (Phex: "a dash back would be nice"): 5.6 far in 0.3 s; for the first 8 ticks blows go past, the next move may follow after 12. It took
  the swipe away from the throw, which is now away, then to the rival; that swipe still breaks a throw.
- **Roll** (Phex: "dodge roll too"): nothing hits it from tick 3 to 24 of 34, not even a ship; it ends behind the rival, who has to turn round. At
  the edge of the ring it goes a little to one side, or stops before them.
- **The jump** is one swipe up (Phex: "hold and up is annoying to jump. just up. follow up moves from there"). The finger may go on
  without lifting: up, then to the rival is a jump and an air kick. A jump also comes out of a blow that landed.
- After a launched rival the jump goes as far as he flies (`follow`), and each air hit keeps the two at the same height for the next.
- A resting finger drags its centre along (`leash`), so turning back answers at once.
- A swipe is one from 24 pixels on. A move that comes up to 9 ticks (0.15 s) too early waits.
- On a stuttering phone the clock can run ahead of what the finger did; an event from before takes the wrong reading back (`early`).

## A fight

- Both fighters follow the same rules (`createBout({ fight: true })`), each with health, a charge bar and a finger of its own.
- **Blocking**: a resting finger, or sliding back. Standing it does not hold a sweep, ducked it does not hold a blow from the air, and a throw
  goes through every block. A blocked special or hyper still takes 15 %.
- **A throw** is broken by a swipe away within 16 ticks, and a blow that lands first stops it. A **counter** (a blow into the other's own) takes a
  quarter more. Two blows in the same tick both land.
- **Rounds**: 60 seconds, first to two. K.O. or more health at the end; a draw counts for both. Charges go along into the next round.
- **The rival** (`foe.js`) plays with the same gestures as a finger and sees what you do only after a while: Easy 0.4 s, Normal 0.27 s, Hard 0.17 s. It
  never reads your finger. Its chance comes from a seed (`?seed=`), so a fight can be played again.
- Computer against computer, 100 to 300 fights each: Hard beats Normal 6 of 7, Normal beats Easy 4 of 5, a round takes about 23 s.
- How to play is shown in practice, and once before the very first fight, which waits for the first touch.
- Choices made while building, for Phex to confirm: all of these numbers, no draw in a whole fight, the same strength for all fighters.

## Training

Phex: "moves need an explanation (preview + imitate) training mode. guided or selectable".

- **Practice** opens with the list of all 23 moves (`LESSONS`). The first one was a box of tiles over the fight; Phex: "that needs a different solution. thats
  ugly". Now there is no box: five slanted tabs (Move, Hit, Defend, Air, Hyper), each in its own light and with what is learned of it, under them that
  group's moves as slanted rows, and beside the list the fighter does the picked move again and again, with the finger that makes it. Sideways the list is on
  the left, upright below. Nothing scrolls from 640 x 320 up. In practice the **Moves** key brings the list back, where one was.
- Each row has a small picture of what the finger does: a ring where it lands, dots along its way, an arrow where it lifts, a filled ring where it stays.
- A tap picks a move. **Try it**, a second tap on it or a touch of the fight begins the training with it. On the list there is no sound of blows.
- **A move is shown first**: a yellow finger draws it on the screen, a little slower, and your fighter does it. That finger is read by the same code as
  yours and the rules decide what comes of it, so what is shown is what the move does. A tap goes on to your turn at once.
- **Then you copy it.** It counts when it works (the kick has to land). If something else came out, a line says what it was ("That was Sweep", "That was a
  slide: lift the finger at the end of the swipe") and both go back to their places. After three wrong ones it is shown again. The eye key shows it any time.
- **Guided** goes through all that are not learned yet, one after the other; picked by hand a move stays, as often as you like. Learned ones have a
  tick, kept on the phone (`brawl.learned`). **Free practice** is the free fight against a rival who stands there.
- To block, and to break a throw, the rival attacks every second or so.
- `?rival=train&learn` starts with the list, `&learn=<id>` with one move.
- Choices made while building, for Phex to confirm: the groups and their colors, the order, once is enough to have learned it, the words.

## The end of a fight

Phex on the first one, a box with three buttons over the winner: "bad placement. also nit arcade game stylr. propose better"; picked from three
mock-ups ([brawl-end.jpg](mocks/games/brawl-end.jpg)) "A, then B". `ending.js` holds the steps, `WINS` the poses, `SHOTS` the camera.

- **The winner poses** (A): the camera swings close, the bars and keys go, and beside the winner stand the name, "Wins", rounds, time left and best combo. No
  buttons: a tap goes on, a swipe any way (or a tap on that line) goes to the select screen. The first 0.8 s no touch counts, the last blows are still under way.
- **Won**: a tap brings the next rival, over VS.
- **Lost** (B): a tap, or 5 s, and the camera shows the beaten one with the winner standing over them: "Continue?" counts from 9, a number a second. A tap fights
  the same rival again; at 0 it is "Game over" and the select screen comes back.
- Sideways the words stand on the left and the winner on the right, upright below and above. No word covers a face (the test measures it on five sizes).
- The winner wears their gear, suit and glow. With something in the hand they take a pose that keeps it away from the face (`poseOf`).
- Choices made while building, for Phex to confirm: the times, the three numbers shown, the next rival in the roster's order.

## Hypers

Phex: "hypers need a multi charge bar. you know simple hyper uses one charge. ultra hyper all 3".

- The bar under the health has three charges of six dots. Hits fill it, a full charge turns gold, and it stays until it is spent. A hyper itself
  fills nothing. For trying it out a fight starts with one charge (`CHARGE.start`).
- **They come at the lift, without holding.** Phex: "actions are on release. so concatinated action cant be holding long". So a corner is a special, half a
  circle the hyper, a full one the ultra: either way round, begun anywhere, small or large. Half a circle is three directions in a row (`around` and `round` in
  `gestures.js`), a full one is four and ends near where it began. A resting finger may draw one as well. A full circle with one or two charges gives the
  simple hyper; without a charge a circle is the flying kick. The gestures are a choice made while building, for Phex to confirm.
- A hyper that was asked for waits up to a second for its moment, also through a blow that lands meanwhile.
- **Simple** (`HYPERS[1]`): half a circle. The Dart, the Burster and the Shifter fly over and fire two salvos of three. The fighter
  moves again before the second, so a combo can go on under them.
- **Ultra** (`HYPERS[3]`): a full circle with a full bar. The rings turn gold, the sky goes dark, the camera makes room, and the mothership's beam
  holds the rival up for ten hits; the last one throws it away. Its Destroyer and Cruiser teleport in at both sides.
- A hyper comes out of the special once that has landed or missed. While it is called the rival hangs where it is.
- Choices made while building, for Phex to confirm: the two circles, the damage, no destroyer for two charges (it was in the plan).

## Ships

Phex: "make sure all ships, especially Orb are in (must be a default). Some moves just causing them to bypass in the background or
teleporting them in", "colors".

- `fleet.js`: all eleven fleets, nine ships each, picked with the **Looks** key; Orb until another one is picked. It is kept on the phone (`brawl.ships`);
  `?fleet=<id>&color=<own|mint|rose|amber|lilac>` goes before that.
- They are the light models of Last Man Standing's map (`src/ships/game/`, 1.5 to 4 MB a fleet) with dots along their edges. They load after the
  fighters; a hyper before that works without them.
- **In the background** (`PASSES` in `hyper.js`), when a move lands, one at a time:

| Move | Ship | How |
| --- | --- | --- |
| Hook / kick / sweep / air kick | Bulwark / Cruiser / Piercer / Burster | flies by |
| Launcher / throw / flying kick / rising kick / dive | Shifter / Jammer / Destroyer / Piercer / Bulwark | teleports in, hangs there, jumps away |

- **Colors**: each fleet has its own light (`OWN`); a team color can be picked instead. It is on the ships' lights, shots, beam and rings, and on your
  fighter's highlights, name and health. The rival is amber, or blue when you are amber.
- Choices made while building, for Phex to confirm: which ship comes with which move, each fleet's light, the rival's color.

## Gear

Phex: "gear? would make sense too or?" The pieces, suits and glows of [gear.md](gear.md), for both fighters: the **Looks** key has a tab for the
ships and one for each fighter. Looks only, as there: no piece changes a rule.

- **The dressing room** (`room.js`). Phex: "it should be way better visualised what one selects". The key opens it over the select screen and in a fight,
  which stands still meanwhile. The fighter stands there in 3D and wears a piece as soon as it is tapped; the camera shows the side it sits on, a finger
  turns them. The tab Ships shows four ships of the fleet in the picked color. What is worn has a gold frame and a tick. Done goes back.
- What a character wears is the same here and on the Characters page (`pointella-outfits`); `?gear=0` starts without.
- In the moves (`gear-fx.js`): the jetpack burns while its wearer rises, the light blade leaves its light in the air on a blow with that hand.
- An outfit's own glow is on the highlights; without one they have the ships' color.
- Choices made while building, for Phex to confirm: everything is open to wear here; in the Aerie only what your commander owns.

## Ivan's skirt and cape

Phex, asked whether the new Ivan runs well enough on the phone for the fights: "smooth". So he fights in skirt, cape and long hair ([characters.md](characters.md#what-swings)),
here and in the staged fight (`games/fight.html`).

- Gear and colors only fit his first model. Wearing any, he comes in that one (`firstLook` in `rigged.js`). In the dressing room he changes over as
  soon as the first piece goes on, and back when the last one comes off; the one before stays until the other is loaded.
- `worn.fight(size)` fits the cloth to a fighter's size and the arena's floor. The guard leans far forward: a stiff cape stood off his back like a
  board there, so it hangs loose (`HANGS` in `worn.js`, everywhere since his [own walk](characters.md#moves-made-from-words)).
- The cloth stands still while the picture holds for a hit, and is slow in slow motion.
- He costs about 18 MB more to load, and the cloth just under 2 ms a frame on a computer. On Phex's phone Brawl runs with him at 50 to 80 frames a second,
  "with some rare cases" at 40 after a round. There his cloth was settled from scratch within one frame, 63 ms on a computer; now it goes on from how
  it hung (`settle` in `swing.js`), 8 ms.
- Vesper and Nyx fight in their coats the same way ([characters.md](characters.md#who-wears-what-where)), all three in the phone versions of their cloth. The two together take about 170 MB of graphics
  memory (Spike and Bärchen: 105) and no more triangles than before; their cloth takes about 2 ms a frame on a computer. Not tried on a phone.
- Choices made while building, for Phex to confirm: how loose the cape hangs; a color alone also brings back the first model.
- Tests: `tests/test-brawl-ivan.html`.

## In the game

Phex: "in the end seperate mode page and put it in the game in the aerie".

- It is at the Arena in Last Man Standing, one of the [four fairs](lms/fairs.md) (a free ferry goes there from the Aerie, where its row stood before). The Arena's board opens this page full screen over the game (`games/lms/brawl-door.js`,
  `?in=lms&me=<who>&wear=<outfit>`), starting with the menu; its ✕ goes back to the board. The galaxy goes on, but nothing of it is drawn meanwhile.
- You are your commander, wearing the pieces they own. The rival wears none, and Looks has only the ships: gear is earned in the game.
- The app downloads fighters and ships the first time they are needed, like the Hangar does.
- Choices made while building, for Phex to confirm: any fighter can be picked, a win gives nothing yet.

## Online

Against people, at the Arena of Last Man Standing ([lms/fairs.md](lms/fairs.md#the-arena-online)). Everything here is a choice made while building, for Phex to confirm.

- **You pick a fighter and wait.** Meanwhile the computer (Normal) fights you, as in an arcade. When somebody comes, "Challenger!" breaks into that fight, then VS
  with both names, and the fight begins when both phones have loaded. The first two who wait fight each other; both may have the same fighter.
- You are always on the left of your own screen. Your commander wears the gear they own, and the other one sees it. The ships are each phone's own.
- The same rules as against the computer: three rounds of 60 s, one charge at the start. No slow key, no Looks, no pause.
- **The end**: the winner poses; a tap waits for the next one, a swipe goes to the select screen. No "Continue?".
- Leaving, or 10 s without a line, gives the other one the win. If one does not load within 60 s, or nobody moves for 60 s, it is called off.
- **Looking on**: a fight on the Arena's board opens for up to 40 people, a third of a second behind. Touches do nothing there.
- **The week's wins**: the five with the most, from Monday (UTC), kept on the server's disk. Only five wins a week against the same person count.

How it works: both phones and the server work out the same fight from the same gestures, each stamped with a tick.

- Your own gesture counts after 2 ticks on your phone. The other one's arrives later: the phone goes back to its tick and plays on from there in one picture
  (`back`). What moved by that slides to its place in a tenth of a second, and a move heard late starts in the middle.
- The server plays 10 ticks (0.17 s) behind. A gesture that comes later than that counts from the next tick it has not played, for everybody. On a line of more than
  about 0.2 s there and back your own moves can therefore shift a little, and a hit you saw can turn out blocked.
- Once a second the server sends the whole fight; a phone that worked something out differently is set right. Only the server says who won.
- A phone can only send gestures, at most 60 a second. Nothing of it touches the galaxy's rules. A server restart ends running fights with no winner.
- Messages: `arena` in `server/lms/match.js` and `games/lms/net.js`; the page speaks to the game over it (`&net=fight`, `&net=watch`).

Not there yet: a rematch key, calling a friend to a fight.

## The cup

A tournament at the Arena every Sunday (Phex: "tournament"), the Brawl cup of Sunday's festival. Everything here is a choice made while building, for Phex to confirm.

- **When**: one a week, on Sunday. Phex: "we should rotate that time weekly". Three hours take turns (`CUP.hours`): 10:00, 18:00 and 22:00 UTC (11:00, 19:00 and 23:00 in
  Vienna, an hour later in summer), so East Asia, Europe and America each get an afternoon or evening. The board shows the next one in your own time. It stands among everybody's events; who says yes there gets a mail half an hour before, and nobody gets a dot for not answering.
- **Going in**: the hall opens half an hour before. The key on the Arena's board opens Brawl: pick a fighter and the computer fights you until the draw. There is no
  signing up days ahead, so only who is there is drawn. Leaving takes you out again; a lost line puts you back in when it returns.
- **The draw**: by chance, at most 32. The computer (Hard and Normal in turns, each a fighter of the roster) fills up to 4, 8, 16 or 32, so nobody is through without a
  fight, and one person alone has a cup too. People meet the computer first where they can.
- **Rounds**: whoever loses is out; the same fights as online. 20 s between two rounds. Another fighter may be picked for the next one. The page of your next fight comes up
  by itself while you are at the Arena.
- **Always a winner**: who does not load within 60 s, or is away for 10 s, is out. When nobody moves for 60 s, rounds won and then health decide. When neither came, neither goes on.
- **Coins**: 150 Dot Coins for the winner, 80 for the second, 40 for both in the semifinals, 15 for everybody else. No fighting power. They wait until you are in the galaxy again.
- **The board** shows who is in the hall, the round, who met whom and, until the next cup, the winner's name. All fights can be watched.
- A win over a person also counts for the week's wins, one over the computer does not.

How it works: `cup.js` has the draw and the rounds, `net.js` the fights (a computer fighter there is `foe.js`, sending gestures a little behind like a person far away). Every result
is kept on the server's disk: a server that starts again goes on with the round. `arena.cup.places` gives the final places for what else the festival hangs on it.

## The select screen

Phex on the first menu, two lists under each other: "thats not how an arcade game selection screen usually works :)", "and random".

- Both fighters stand there big, facing each other, over **one roster**: the ten textured characters (not Jade, who is in dots; Doge since 2026-12-24, Phex: "add him to brawl") and **Random** (?).
- **In turns**: first yours, while the rival waits in the dark, then the rival. A tap moves the cursor and shows
  the fighter; a second tap or the big key picks, and the fighter takes a pose. Random lets the cursor run over the roster and picks where it stops.
- **Practice, Easy, Normal and Hard are tabs** on a frame round the roster. Phex: "practise easy normal and hard you make to a tab selectable above
  the fighters. tab framing the selections but stylish not default blue". Mint, sky, amber, red; the frame takes the color of the open one.
- **Random** is Jade's face as a shadow with the ? on top. Phex: "the ? usually comes with a shadow of a character face. Well ... we got a character
  who is about that." It has the middle of the bottom row: "if its even it needs some spacing left + right to be worth 2. if its odd its anyway central".
  `rosterPlaces(n)` in `roster.js` does that for any number of fighters: five columns up to nine, six for ten (today), where the place is two wide.
- **VS** stays for at least 1.8 s and until both fighters and all ships are loaded; then round 1.
- They are pictures (`art/`, 11 to 39 KB each), since a model is 5 MB: 3D is loaded only for the two who fight. After a change to a character:
  `node tools/brawl-art.mjs <id>`. A fighter in gear or a suit gets
  pictures of their own, taken on the phone when the dressing room closes and kept there (`brawl.pics`).
- The last choice is kept (`brawl.fight`). Nobody fights themselves: taking the rival's fighter gives the rival another one.
- Choices made while building, for Phex to confirm: the poses, no countdown, no mirror match.

## How fast it runs

Phex: "can it be that the hyper models aint preloaded? FPS dropping on a friends phone".

- They came in after the fight had begun. Now they load during VS, one ship at a time, each drawn once out of sight, before the round starts. On a
  very slow line the fight begins after 12 s without them.
- A phone that stays under 45 frames a second for 1.5 s draws a fifth fewer pixels each way, again and again until it is fast enough, down to 0.8 a dot
  of the screen (`src/engine/pace.js`). `?px=` keeps them fixed.
- A phone that takes the graphics memory away (another app in front) gets the picture back by itself, and the fight waits meanwhile
  ([engine.md](engine.md), "Lost graphics memory").

## Animation

- **The new move takes over at once.** Nothing is faded: each bone's distance from the new move and its speed are kept
  and run down like a damped spring in about 0.1 s, so an arm swings through.
- **It starts where the body is closest to it** (`span`), and its speed is set so that the blow is at its end in the
  tick in which the rules let it land (`meet`).
- **Feet stand still** until the body has gone too far from them; then one steps.
- **Fist and boot go to the real spot** on the rival's body, and both hold still for 4 to 10 ticks at a hit.
- The recorded strikes land after 0.2 to 1.3 s; in the game after 0.1 to 0.37 s (`hit` in `MOVES`).
- Rodin's move called Uppercut shows someone being hit by one: it is what a launched rival does. The launcher and the rising kick are Martelo, the dive is the flying kick.
- The throw is made of our moves: a reach, then the hook's swing, while the rival is carried round. The two do not really hold each other.

## The page

- In a fight, at the top: names, health, charges and rounds won, the time, then Menu, Again, Slow, Highlights, Sound, Full screen; under them on the left the frames a second, a
  small touch field (`ui/fps.js`) that opens to the slowest frame and how long the code and, beside it, the icons take, and the site's build (Phex: "adding build number to FPS view would be nice"). On Phex's phone (2026-12-23): 120 fps,
  code 5.4 ms, slowest 8 ms, so there is room for ships and effects and no lighter fighters are needed. At the bottom: the last move, how fast the gesture was read and when it lands.
- `?a=<id>&b=<id>` who, `?rival=train|easy|normal|hard`: any of them starts at once, without the menu. `?seed=` the rival's chance, `?glow=0` without the highlight dots, `?px=1` fewer pixels, `?slow=1`, `?voice=0`.
- The camera stands side-on to the two and stays on its side when they change places.
- It is on the site, an app of its own ([game-apps.md](game-apps.md)) and in Last Man Standing's app (from the Aerie), not in the Pointella app: the models are not in there.
- Choices made while building, for Phex to confirm: the name Brawl, all numbers, which move sits on which swipe (the launcher moved from up to down, then up).
- Tests: `tests/test-brawl.html` (controls, every lesson of the training, hypers, looks), `tests/test-brawl-fight.html` (blocking, the rival, rounds, the menu, the dressing room, the ending), `tests/test-lms-arena.html` and `server/test/brawl.test.js` (online), `tests/test-lms-cup.html` and `server/test/cup.test.js` (the cup). How it feels and how fast it is, only a phone can say.
