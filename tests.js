// The list of test pages shown by index.html. Data only.
//
// Adding a test page: put its entry at the TOP of TESTS. The index shows the
// first NEWEST entries at the top under "Newest", and every entry under its
// group in list order, so new pages come first there too. A new group: add
// it to GROUPS, in the order it should appear.
//
// For "Run" on the index to judge a page, give it <pre id="out"> and end with
// a line like "12 checks, all passed" or "no problems"; a failed check is a
// line starting with "FAIL". Pages without that are shown as "to look at".
//
// file:  the page, in tests/ (path from index.html)
// title: a short name
// group: one of GROUPS below
// about: one line on what it shows or checks
// limit: optional, ms the index's Run waits for the page (default 20000); for
//        long pages that play the app with simulated touches.
// card:  optional picture (in thumbs/, square, about 360 px): the page then
//        also gets a card at the top of the index. For pages you play with,
//        like the plugins. Cards follow list order, so new ones come first.

export const GROUPS = [
  { id: 'plugins', label: 'Plugins', about: 'What drives the face: expressions, webcam, music' },
  { id: 'dots', label: 'Dots', about: 'The dot field: life cycle, physics, actions' },
  { id: 'rig', label: 'Face rig', about: 'Parameters moving the face' },
  { id: 'regions', label: 'Face map', about: 'Where on the face dots go' },
  { id: 'render', label: 'Rendering', about: 'Camera, shaders, drawing' },
  { id: 'core', label: 'Core and housekeeping', about: 'Frame loop, plugins, files' },
];

export const NEWEST = 3; // how many of the first entries are shown under "Newest"

export const TESTS = [
  // ---- newest first: add new pages here ----
  { file: 'tests/test-dice-fx.html', title: 'Dice games: animated dice', group: 'plugins', limit: 240000, about: 'The 13 animated dot dice from the mockups (Poison cloud, Swarm, Sand, Slime, Black hole, Watching eyes, Bloom, Magnet fluid, Ghost, Ink, Clockwork, Mimic, Popcorn): where the prints sit, the loose dots (gas, petals, popcorn), a 1 doubles the poison cloud, the mimic\'s mouth, picked from the theme list and thrown on the table: they know they fly and when they landed, eyes follow a finger and blink, a ghost and a crumbling sand die hide their body, nothing moves a die or changes its result; the dice app carries every file the table loads' },
  { file: 'tests/test-lms.html', title: 'Last Man Standing', group: 'plugins', limit: 120000, about: 'The fleet game (games/lms.html), four teams of 2 to 100 (picked in the setup; the map, bonuses, rocks, orbs and clock grow with them; 400 bots fast enough; at 100 a team the rules tick at a fixed 20 Hz with fleets drawn between ticks, path searches round rocks have a budget a tick, a wake parts only the dots round it, far battles leave the ground alone, rocks are painted once per size; the rock grid agrees with a look at every rock), four of four on a map of radius 4800 by default, everyone at a random spot outside the no-teleport rings: the setup screen (live fleet tiles, a big preview, the flagship picker, then Start); hi-res ship hulls and five flagship pictures; the sidebar on the right, 🛰 back to your mothership and 🎯 the last team ask; the minimap (bottom left: you, motherships by team, tap or drag to look there); the app\'s update bubble and its APK build (android/lms, release lms); a ⚡ on each flying fleet\'s track with its number and arrival time; flagships as weapon modifiers (Shifter, Piercer, Bulwark, Jammer, Burster) and modifier orbs; fortify and 2x charges picked up from loose orbs; speed-up with ⚡ for all and a double tap; blue rings round your own fleets; the high-res lit looks (motherships in Bloom, Mimic, Clockwork, Poison, Frost shield, Ember; lit ships, Sand rocks, Black hole bonuses, popcorn, bolt, spikes); ship types beat each other in a circle (Darts, Lances, Wards) with looping effects; fleets fly at their speed and round the rocks to bonuses; battles, a beaten fleet home with half, retreat in 3 s for 10%, team bonuses for every teammate, points per ship, 2x, fortify, shield and shieldbreaker, teleport once then recharge, new ships every 2 minutes, a beaten mothership scores 2x once then burns, allies answer help; then the page with simulated touches: sidebar select and All, a tap on the map sends them, boost, retreat, hold a disc for the next type, teleport, shield, breaker, help, the end screen' },
  { file: 'tests/test-dice-heads.html', title: 'Dice games: tower heads', group: 'plugins', limit: 120000, about: 'The head tower\'s nine shapes (the Pointella face, cat, dog, bear, owl, frog, dragon, horned wyrm, frilled drake): each built with dice eyes and a jaw that drops; hold the head for its ring (Shape and Look inside, every head or look round it, tap the middle for the next, hold it for the other ring), kept per game; dice come out of an animal\'s mouth; every look on every head' },
  { file: 'tests/test-playfield-games.html', title: 'Playfield in the mini-games', group: 'plugins', about: 'The dot field under the mini-games, played with simulated touches: Pool\'s felt (a shot rings it, rolling balls part it, a pocket swirls it, a new rack wipes it), Face catch\'s sky (a catch sparks it, a kick rings and streams it, landing rings it), Herd Guard\'s meadow (loaded on the side for older apps; a fling rings it, the stampede bursts it), the games hub (a touch rings it, then it sleeps)', limit: 120000 },
  { file: 'tests/test-playfield.html', title: 'Playfield: table dots', group: 'plugins', about: 'The ground of a game as a field of dots (games/playfield.js): a die landing rings it, rolling dice part it, dice at rest leave footprints, a crit bursts gold, a fumble cracks red, the tower draws it to its mouth and streams to each die, a pocket swirls, a game switch wipes it, a finger parts it; it sleeps when still and never moves a die; the dice table on it (Crosses & pips has none, Table dots Off/Calm/Lively in the editor); needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice.html', title: 'Dice games: basics', group: 'plugins', about: 'Launcher, Crosses & pips (throws land and read a face, the ? tip, aside limits per die kind, Roll again clears the tray, a die leaning on another: only it moves, a tap puts it aside), D20 duel chips and Next, Five dice rerolls running out, a free table with turns, score pad, rounds and timer. One of five dice pages that can run side by side; needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice-readers.html', title: 'Dice games: reading the roll', group: 'plugins', about: 'Support tables: hits 5+, rerolling misses, picked dice or 1s while the rest stay; skulls and shields as Attacker or Defender; D20 check with +2 and Crit/Fumble; keep best, roll under, bust, cancelling symbols; Tower table: two paws Crit, two 20s Fumble; a die never stops on a tip with nothing to lean on; a set of 18 laid out without overlaps; Skirmish chains and exploding sixes, Red vs Blue pools, a draft, a hidden roll; needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice-tower.html', title: 'Dice games: head tower and workshop', group: 'plugins', about: 'The Pointella head dice tower: a big bust of the real face, eyes are dice, a roll drops them in and they come out of the mouth one by one with the Surprise face, touch to roll, hold for its next look (Pointella, Lava, Frost, Milky Way), sizes per game; the die workshop: groups on the inner ring, choices outer; needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice-ring.html', title: 'Dice games: rings and the table', group: 'plugins', about: 'The result ring round each number, hold a die for its ring (🗑, +1, colours, 🛠 workshop and back), selected dice with the combo ring and Reroll N, die size and pinch, ▦ line-up, dice sets (switch, save, delete, 🎨 shuffle), nothing below the table (dock, 📜), the 🎲 ring: add and take away dice without moving the others, your own ring (edit mode keeps its places), many kinds grouped by shape, 🛠 makes a new die; needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice-dots.html', title: 'Dice games: classics, dots, editor', group: 'plugins', about: 'Six traditional games read by their scoring (Yacht, Ten Thousand, Ship Captain & Crew, Mia under a cover), the Pointella Dots theme (a dot field on every die, shining edges and pips, Colour and Print kept), the rule editor, ✕ in the app and in the browser; needs the network (three.js, cannon-es)', limit: 200000 },
  { file: 'tests/test-dice-update.html', title: 'Dice apps\' update bubble', group: 'core', limit: 90000, about: 'Pointella Dice and Pointella Tower say a newer build is out like the floater: its speech bubble from the header face with the app\'s name, a tap updates in the app (fake app), the steps count in dots while the face scans bottom to top and turns with the progress, red on a failure and a tap retries, × skips that build; the APK packs every file the page loads, may install and hears Android\'s answer' },
  { file: 'tests/test-lists.html', title: 'Start page lists', group: 'core', limit: 40000, about: 'tests.js and home.js load and fill the start page: every page has a row, News, featured cards and Visuals are there, no error, a tap on a row opens its page. A stray quote once emptied them all; CI checks every script parses (tests/check-lists.mjs)' },
  { file: 'tests/test-center-rings.html', title: 'Rings steered from the middle', group: 'core', limit: 120000, about: 'ui/center-rings.js, the dice workshop\'s way for every ring: modes on the small inner ring, choices round them; a tap on the face walks the open mode\'s pick-one choices, a hold opens the next mode (on while held), a hint over the face; the floater (You, Mood, Look walked, Action left alone, round to the first, discs still work, closed a tap pokes) and the singer\'s ring (Mood, Modes, moods walked, the small face still poked)' },
  { file: 'tests/test-voice-follow.html', title: 'AI voice follows the song', group: 'plugins', limit: 60000, about: 'In the app, a song without a split voice is split by the app\'s AI filter a few seconds ahead as it plays (faked app): only a few seconds are sent, the voice comes back in step, a far seek starts again there, a whole-song Split voice takes over, stop lets the app go; lip sync follows that voice and falls back without it; the voice track starts it in the app only and stops it on a new song' },
  { file: 'tests/test-live-voice.html', title: 'Live voice filter for songs', group: 'plugins', about: 'A song played without a split voice file gets the live voice filter (the one Listen along uses) when asked: lip sync then follows the voice, not the drums; with a voice file or without asking it stays plain; stopping while the filter loads wins; the singer page asks for it' },
  { file: 'tests/test-split-app.html', title: 'Split voice in the app', group: 'plugins', about: 'In the app, Split voice runs in the app a second at a time (the page ran out of memory): the voice comes back as long as the song and in step; Stop and an app error end it; a build without the model says so' },
  { file: 'tests/test-singer-ring.html', title: 'Singer ring', group: 'core', about: 'The singer over apps, big: halo, six discs on one ring, the face live inside (a tap opens the next mode, a tap just off a disc is the disc), Mood and Modes round the main discs moved in, Modes (Mirror, Mic, Sleep, Repeat, Play on, Colour really changes the dots, Shade), Full, Small, Music, Close (tap folds, held quits); no zoom past the window; the song card; the small face takes taps and throws; Big singer opens straight to it', limit: 90000 },
  { file: 'tests/test-catch-flick.html', title: 'Face catch controls', group: 'plugins', limit: 90000, about: 'Face catch\'s flick up to kick: a short quick flick counts, also after resting or steering in the same touch, and fires before the finger lifts; slow drags and sideways swipes do not; a flick too early says when the kick is ready; tilting the phone does not move the face; kicks are earned (1 to start, +1 per 8 caught, 3 at most); the shield wave: catching every blue dot and flicking as the shield ends keeps it up, a missed dot drops it; the top bar keeps every stat in sight on a 320 px phone' },
  { file: 'tests/test-page-errors.html', title: 'Error bubble', group: 'core', about: 'Errors as Pointella\'s red speech bubble: on the floater its own, on any page the error box is one too, inside a small window, tap for details, × closes; a slow page loses it once loaded; a page with its own bubble shows none for a slow load; errors go to the app; calls from the app before the page is there do nothing', limit: 50000 },
  { file: 'tests/test-packs.html', title: 'Packs', group: 'core', about: 'Add-ons downloaded on their own, with a fake app: Settings › Packs looks for the catalog, Get installs, installed game packs join Games and Herd Guard starts from packs/herd/, Update when the zip changed, a pack for a newer app says so, Remove held 1 s, a pack that does not load ends the full screen, in a browser every pack is there; packs/list.js matches each pack.json; the app\'s side is PacksTest', limit: 90000 },
  { file: 'tests/test-dice-app.html', title: 'Dice app', group: 'core', about: 'The dice app\'s page (games/dice.html?game=s1): opens on Crosses & pips even after another game or when it was deleted, ⌂ and ✎ still there, the update bubble only for a newer build and its tap calls Android.update, no ?game keeps the last game, Crosses & pips shows just the rolls (no rings, callouts, history, On the table line; old saves too), dice seen from straight above and resting square while Five dice still glows; needs the network (three.js, cannon-es)', limit: 90000 },
  { file: 'tests/test-ring-close.html', title: 'Ring Close', group: 'core', about: 'The floater\'s ✕ Close as in the app: a tap closes the menu, held 1 s quits, slid off nothing; every group\'s ring and game mode\'s ring keep one', limit: 60000 },
  { file: 'tests/test-ig-event.html', title: 'IG event helper', group: 'core', about: 'Infinite Galaxy events: thread names, signup posts as players write them, the review list (2nd account, leave out, later post wins), Copy and fill and Post orders through a fake app, the sheet script with fake Google services, More › Event only for IG', limit: 60000 },
  { file: 'tests/test-watchdog.html', title: 'Crash watchdog', group: 'core', about: 'The floater\'s heartbeat to the app (a stuck page goes quiet), Settings › Report saves the crash log, a crash from the last run told in the red bubble; the app\'s side is WatchdogTest and CrashLogTest', limit: 40000 },
  { file: 'tests/test-spot.html', title: 'Game mode spot', group: 'core', about: 'Game mode\'s fixed spot: the face looks back to it after a drag, lifted when held, locked in with a squeeze and a nod; random colours on the dots; the see-through marker at the spot (ghost.html)', limit: 40000 },
  { file: 'tests/test-brand.html', title: 'Brand design', group: 'core', about: 'ui/brand.css and ui/brand.js agree; text contrast on every night surface; Fredoka and Bungee load; discs, pills, switch, toast, teach pill, bubble, panel and Setup row come out as docs/brand.md says; the start page, speech bubble and floater wear it', limit: 40000 },
  { file: 'tests/test-gamemode.html', title: 'Game mode', group: 'core', about: 'Game mode\'s quick list with a fake app: the face stays put, rows beside it, taps cycle Switch, Say, Discord, More with colour and circle; auto game mode on and off (not during a switch); taught accounts with avatars, Teach and Forget', limit: 200000 },
  { file: 'tests/test-update.html', title: 'Update bubble', group: 'core', about: 'A newer build: the floater says so in a speech bubble that stays; a tap updates (fake app) with dots and a scan up the face, × skips that build, the error bubble covers it', limit: 90000 },
  { file: 'tests/test-switcher.html', title: 'Game switcher', group: 'core', about: 'The floater\'s Switcher with a fake app: accounts and game list read once (Read again), no reads on menu open with a game picked, account pages, long press, slide off, kept game; Setup\'s feature switches', limit: 150000 },
  { file: 'tests/test-sculpt.html', title: 'Sculpt editing', group: 'plugins', about: 'Dot sculpt: ↶ undo one step at a time, group select (neighbours follow softly), the dark surface grows with a point pulled out', limit: 60000 },
  { file: 'tests/test-pool.html', title: 'Pool', group: 'plugins', about: 'Pool turning with the phone: rack along the long side, a turn keeps every ball in place, back and forth; the two players\' turn tag and name; no power bar', limit: 40000 },
  { file: 'tests/test-runner.html', title: 'Test runner', group: 'core', about: 'How Run judges a page: a slow load is not an error once the page has its summary' },
  { file: 'tests/test-profiler.html', title: 'Monitor', group: 'core', about: 'Frame profiler and the on-screen monitor: fps, time per plugin, memory, the app\'s CPU; the report it saves' },
  { file: 'tests/test-floater.html', title: 'Floater menu', group: 'core', about: 'The floater\'s ring menu tapped through, in a browser and with a fake Android app', limit: 120000 },
  { file: 'tests/test-games.html', title: 'Mini-games', group: 'plugins', about: 'Every mini-game started, played with simulated touches and left; leaderboards', limit: 120000 },
  { file: 'tests/test-faces.html', title: 'Built-in faces', group: 'plugins', about: 'Switch the face between neutral, male, female and elder; your own face goes over any of them' },
  { file: 'tests/test-listen.html', title: 'Listen along', group: 'plugins', about: 'The mouth follows what other apps play, with the voice split off live; try it on a browser tab' },
  { file: 'tests/test-library.html', title: 'Music library', group: 'plugins', about: 'Free music, a cappella vocals, archive and phone songs for the singer; credits in a speech bubble' },
  { file: 'tests/test-impact.html', title: 'Throw the face', group: 'plugins', about: 'A fast drag throws the head: it spins, dents, sparks, wobbles and reacts, then springs back', card: 'thumbs/impact.jpg' },
  { file: 'tests/test-menu.html', title: 'Live menu', group: 'core', about: 'The icon menu of the live pages: switches, sheets, bars' },
  { file: 'tests/test-person.html', title: 'Person face', group: 'plugins', about: 'The dots take a person\'s colours and shape from one camera picture' },
  { file: 'tests/test-sing.html', title: 'Sing along', group: 'plugins', about: 'Webcam and music together: your face drives the head, the song drives the mouth', card: 'thumbs/sing.jpg' },
  { file: 'tests/test-lipsync.html', title: 'Lip sync', group: 'plugins', about: 'The mouth sings along with music; demo singer and music file picker', card: 'thumbs/lipsync.jpg' },
  { file: 'tests/test-facetrack.html', title: 'Face tracking', group: 'plugins', about: 'Your webcam drives the face (MediaPipe); calibrate and mirror', card: 'thumbs/facetrack.jpg' },

  // ---- earlier pages ----
  { file: 'tests/test-expression.html', title: 'Expressions', group: 'plugins', about: 'Blends between presets, mixes and the mood pad', card: 'thumbs/expression.jpg' },
  { file: 'tests/test-presets.html', title: 'Presets', group: 'plugins', about: 'Each expression preset on the face', card: 'thumbs/presets.jpg' },

  { file: 'tests/test-field.html', title: 'Dot field', group: 'dots', about: 'The whole field live, with sliders' },
  { file: 'tests/test-lifecycle.html', title: 'Life cycle', group: 'dots', about: 'Dots assemble, hold, leave and come back' },
  { file: 'tests/test-physics.html', title: 'Physics', group: 'dots', about: 'Springs, damping and free flight' },
  { file: 'tests/test-actions.html', title: 'Actions', group: 'dots', about: 'Kick, release and the other dot actions' },

  { file: 'tests/test-rig.html', title: 'Rig', group: 'rig', about: 'Every parameter on the bound face' },
  { file: 'tests/test-pose.html', title: 'Pose rules', group: 'rig', about: 'How conflicting parameters give way to each other' },
  { file: 'tests/test-params.html', title: 'Parameters', group: 'rig', about: 'The parameter schema and layers' },
  { file: 'tests/test-jaw.html', title: 'Jaw', group: 'rig', about: 'Jaw opening and what follows it' },
  { file: 'tests/test-mouth.html', title: 'Mouth', group: 'rig', about: 'Smile, wide, round, press, upper lip' },
  { file: 'tests/test-eyes.html', title: 'Eyes', group: 'rig', about: 'Close, widen, squint and gaze' },
  { file: 'tests/test-brows.html', title: 'Brows', group: 'rig', about: 'Raise, inner up and furrow' },
  { file: 'tests/test-midface.html', title: 'Nose and cheeks', group: 'rig', about: 'Nose wrinkle and cheek raise' },
  { file: 'tests/test-head.html', title: 'Head', group: 'rig', about: 'Head shape and its landmarks' },
  { file: 'tests/test-surface.html', title: 'Surface', group: 'rig', about: 'The head surface and its relief' },

  { file: 'tests/test-sampler.html', title: 'Sampler', group: 'regions', about: 'Where new dots are placed' },
  { file: 'tests/test-density.html', title: 'Density', group: 'regions', about: 'How densely each part of the map is filled' },
  { file: 'tests/test-masks.html', title: 'Masks', group: 'regions', about: 'Region masks on the face map' },
  { file: 'tests/test-curves.html', title: 'Curves', group: 'regions', about: 'Feature curves: lips, lids, brows, jawline' },
  { file: 'tests/test-layout.html', title: 'Layout', group: 'regions', about: 'Where the features sit on the map' },
  { file: 'tests/test-shapes.html', title: 'Shapes', group: 'regions', about: 'The shape helpers the map is built from' },

  { file: 'tests/test-renderer.html', title: 'Renderer', group: 'render', about: 'Dots drawn with WebGL2' },
  { file: 'tests/test-shaders.html', title: 'Shaders', group: 'render', about: 'Shader compile and point sizes on this device' },
  { file: 'tests/test-camera.html', title: 'Camera', group: 'render', about: 'Orbit, zoom and fit' },

  { file: 'tests/test-core.html', title: 'Core', group: 'core', about: 'Frame loop, plugins, events and layers' },
  { file: 'tests/test-files.html', title: 'Files', group: 'core', about: 'Every source file loads' },
];
