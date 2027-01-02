// What the start page (index.html) shows above the tests. Data only.
// The projects site (phexdsa-ui.github.io) reads NEWS and FEATURED from here too.
//
// FEATURED: the cards, each in a section, in the order they show:
//   'resources'  ships, characters and scenes: a grid of tiles, first on the page
//   'games'      what you play, each with its Android app
//   'watch'      pictures and clips
//   'face'       the face itself: the floating app, the singer (the pages with
//                a card in tests.js follow them)
//   kind 'page' opens a page inside the start page, fullscreen (file; card: its
//   picture; go: its button, default 'Open'; go icon: icon, docs/icons.md; apks:
//   Android apps of it, each { label, release, asset }; big: true takes the whole
//   row). kind 'apk' is a download. kind 'video' plays a clip in the card, muted
//   and looping, a tap opens it with sound controls (wide: true: a landscape clip,
//   the whole row; clip: a short, light loop for the card
//   when the film itself is big). kind 'image' shows a picture whole (image: the full one, a
//   tap opens it; card: a smaller copy). tag: the small word over the title.
//   file may carry ?game=<id> (a dice table preset). tour: the page's Play all,
//   as a key on its tile (resources).
// NEWS: recent changes, newest first. Add new entries at the TOP. The first
//   NEWS_SHOWN are cards with a picture, the rest a list behind "Older news".
//   date: 'YYYY-MM-DD', text: one line, title: a few words (for a card), pic: its
//   picture (default: its page's card), page: optional page it is about, pr:
//   optional pull request number.
//
// The test pages and the face's cards come from tests.js.

export const REPO = 'https://github.com/phexdsa-ui/pointella';

export const FEATURED = [
  // ---- resources ----
  {
    section: 'resources', kind: 'page', title: 'Characters',
    about: 'The cast as whole 3D models on a skeleton, textured or in dots: idle, look around, swing, talk.',
    file: 'games/rigged.html', card: 'thumbs/cast.jpg', tour: 'games/rigged.html?tour=1',
  },
  {
    section: 'resources', kind: 'page', title: 'Ships',
    about: 'Twelve fleets and fifty-five flagships, in team colours. Turn them, or let two fight.',
    file: 'games/ships.html', card: 'thumbs/fleets.jpg', tour: 'games/ships.html?tour=1',
  },
  {
    section: 'resources', kind: 'page', title: 'Buildings',
    about: 'A station, a turret, a warp portal, a drill and a wrecked ship, up close and in team colours.',
    file: 'games/builds.html', card: 'thumbs/builds.jpg', tour: 'games/builds.html?tour=1',
  },
  {
    section: 'resources', kind: 'page', title: 'Monsters and whales',
    about: 'The six monsters of Last Man Standing and three space whales, up close and moving.',
    file: 'games/beasts.html', card: 'thumbs/beasts.jpg', tour: 'games/beasts.html?tour=1',
  },
  {
    section: 'resources', kind: 'page', title: 'Faces that talk',
    about: 'A character up close, talking in its own voice and mood.',
    file: 'games/talk.html?view=textured', card: 'thumbs/talk.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Pointella studio',
    about: 'One place for all the tools: toolbars, a live preview, the world as a tree. On a PC with Claude working beside you.',
    file: 'games/studio.html', card: 'thumbs/studio.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Character designer',
    about: 'Put gear on a character, drag it into place, and let every move show where something goes through the body.',
    file: 'games/designer.html', card: 'thumbs/designer.jpg',
    apks: [{ label: 'Character designer app', release: 'character-designer', asset: 'pointella-character-designer.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Ship designer',
    about: 'Build a ship from parts that snap together, shape and paint it, then fly it and let it fight.',
    file: 'games/ship-designer.html', card: 'thumbs/ship-designer.jpg',
    apks: [{ label: 'Ship designer app', release: 'ship-designer', asset: 'pointella-ship-designer.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Galaxy designer',
    about: 'Shape the galaxy of Last Man Standing: move systems, grow new arms, fill the void, write their stories. In dots, realistic, neon or as a tactical map.',
    file: 'games/galaxy-designer.html', card: 'thumbs/galaxy-designer.jpg',
    apks: [{ label: 'Galaxy designer app', release: 'galaxy-designer', asset: 'pointella-galaxy-designer.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Interior designer',
    about: 'Furnish a station: five rooms in 3D, 23 things to place, turn and paint, and what opens at each level.',
    file: 'games/interior-designer.html', card: 'thumbs/interior-designer.jpg',
    apks: [{ label: 'Interior designer app', release: 'interior-designer', asset: 'pointella-interior-designer.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'System designer',
    about: 'Open a star system of Last Man Standing, move its planets, put in moons, mines and monsters, and give it a story.',
    file: 'games/system-designer.html', card: 'thumbs/system-designer.jpg',
    apks: [{ label: 'System designer app', release: 'system-designer', asset: 'pointella-system-designer.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Face tool',
    about: 'Drag a character\'s eyes, lips and chin into place, set how strong each mood is, and hear it talk.',
    file: 'games/face.html', card: 'thumbs/face-tool.jpg',
    apks: [{ label: 'Face tool app', release: 'face-tool', asset: 'pointella-face-tool.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Lip tool',
    about: 'Play a character\'s line, find the sound where the mouth looks wrong, and fix its shape by hand.',
    file: 'games/lips.html', card: 'thumbs/lip-tool.jpg',
    apks: [{ label: 'Lip tool app', release: 'lip-tool', asset: 'pointella-lip-tool.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Films',
    about: 'Pick one of our films and watch it, played live by our engine, or go straight to the New Year party and dance as Ivan yourself.',
    file: 'games/films.html', card: 'thumbs/films.jpg',
    apks: [{ label: 'Pointella Films app', release: 'films', asset: 'pointella-films.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'The opening film',
    about: 'How Last Man Standing begins, played live by our engine: the whales, the fleets, and the night the pirates came. Three minutes, with sound.',
    file: 'games/film.html', card: 'thumbs/film.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Nothing personal',
    about: 'The intro of the pirates\' story as a live film: they break into the station, the crew fights them, the star core is gone.',
    file: 'games/intro.html', card: 'thumbs/intro.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Story scene',
    about: 'Two people talk, ships fly past behind, a boss wakes up. Best with the phone on its side.',
    file: 'games/scene.html', card: 'thumbs/vault.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Scene editor',
    about: 'Write what two people say, pick who they are, their moods and the ships behind them, and play it.',
    file: 'games/scene-editor.html', card: 'thumbs/scene-editor.jpg',
    apks: [{ label: 'Scene editor app', release: 'scene-editor', asset: 'pointella-scene-editor.apk' }],
  },
  {
    section: 'resources', kind: 'page', title: 'Staged fight',
    about: 'Two characters walk up, talk and fight, with the moves they all share. Pick who.',
    file: 'games/fight.html', card: 'thumbs/fight.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Characters in dots',
    about: 'A heroine and a hero of glowing dots that blink, talk and take moods.',
    file: 'games/characters.html', card: 'thumbs/characters.jpg',
  },
  {
    section: 'resources', kind: 'page', title: 'Promo, played live',
    about: 'The trailer, played from the real pages instead of a video.',
    file: 'games/promo.html', card: 'thumbs/promo-vault.jpg',
  },

  // ---- games ----
  {
    section: 'games', kind: 'page', big: true,
    tag: 'Fleet game',
    title: 'Last Man Standing',
    about: 'A fleet battle on a huge dot map: your mothership sends five fleets, teams of 2 to 100 fight it out with bots or people online, and the last mothership standing wins. Or go chill and explore the galaxy.',
    file: 'games/lms.html',
    card: 'thumbs/lms.jpg',
    go: 'Play',
    apks: [{ label: 'Last Man Standing app', release: 'lms', asset: 'pointella-lms.apk' }],
  },
  {
    section: 'games', kind: 'page',
    tag: 'Dice',
    title: 'Pointella Dice',
    about: 'A 3D dice table, opening on Crosses & pips. Home has every other game, and you can make your own dice, themes and rules.',
    // Always this game (?game=s1): without it the table reopens the last game played.
    file: 'games/dice.html?game=s1',
    card: 'thumbs/dice.jpg',
    go: 'Play',
    apks: [{ label: 'Dice app', release: 'dice', asset: 'pointella-dice.apk' }],
  },
  {
    section: 'games', kind: 'page',
    tag: 'Dice tower',
    title: 'Pointella Tower',
    about: 'The dice table on a tower: the Pointella head keeps the dice in its eyes and spits them out when you roll.',
    file: 'games/dice.html?game=tw1',
    card: 'thumbs/tower.jpg',
    icon: 'media/icons/pointella-tower.png',
    go: 'Play',
    apks: [{ label: 'Tower app', release: 'dice-tower', asset: 'pointella-tower.apk' }],
  },
  {
    section: 'games', kind: 'page', big: true,
    tag: 'Mini games',
    title: 'Mini games',
    about: 'Catch, Memory, Sculpt, Copy me, Sing-off, Pool and Herd Guard, each with its own page and leaderboard.',
    file: 'games/index.html',
    card: 'thumbs/games.jpg',
    go: 'Play',
  },
  {
    section: 'games', kind: 'page', title: 'Relic dealer',
    about: 'Ivan sells junk as ancient treasure. Pick the tale they want to hear, then push the price and watch their face.',
    file: 'games/relic.html', card: 'thumbs/relic-dealer.jpg', go: 'Play',
    apks: [{ label: 'Relic app', release: 'relic-dealer', asset: 'pointella-relic.apk' }],
  },
  {
    section: 'games', kind: 'page', tag: 'Race', title: 'Gate Racer',
    about: 'Six ships, three laps: slide your thumb through the gates for a boost, and through a rift to another track.',
    file: 'games/race.html', card: 'thumbs/race.jpg', go: 'Play',
    apks: [{ label: 'Racer app', release: 'gate-racer', asset: 'pointella-racer.apk' }],
  },
  {
    section: 'games', kind: 'page', title: 'Battle simulator',
    about: 'Set up two to four factions, from a duel to a mass battle of 1,200 ships, and watch them fight in 3D by the rules of Last Man Standing.',
    file: 'games/battle-sim.html', card: 'thumbs/battle-sim.jpg', go: 'Play',
    apks: [{ label: 'Battle app', release: 'battle-sim', asset: 'pointella-battle.apk' }],
  },
  {
    section: 'games', kind: 'page', title: 'Brawl',
    about: 'A 3D fighting game with no buttons: tap and swipe wherever your thumb lands, block, call your ships. Ten fighters, best of three.',
    file: 'games/brawl.html', card: 'thumbs/brawl.jpg',
    apks: [{ label: 'Brawl app', release: 'brawl', asset: 'pointella-brawl.apk' }],
  },
  {
    section: 'games', kind: 'apk', title: 'Pointella Launcher',
    about: 'One Android app for all our games, films and tools. Get the ones you want inside it, new ones come by themselves.',
    releases: ['launcher'], asset: 'pointella-launcher.apk', card: 'thumbs/launcher.jpg',
    note: 'Install it, then pick a game and press Get.',
  },
  {
    section: 'games', kind: 'apk', title: 'Pointella Assets',
    about: 'For more than one of our Android apps: it keeps their models and music once for all of them.',
    releases: ['assets'], asset: 'pointella-assets.apk', card: 'thumbs/assets.jpg',
    note: 'Install it, then open your games: they find it by themselves.',
  },

  // ---- watch ----
  {
    section: 'watch', kind: 'video', big: true, wide: true,
    tag: 'Film',
    title: 'All ships, one battle',
    about: 'A quiet morning, two space whales, then every fleet arrives at once. The ships and characters are the game\'s own 3D models; AI video set them moving, and the music is AI made too.',
    video: 'media/demo/all-ships-one-battle.mp4',
    clip: 'media/demo/all-ships-one-battle-loop.mp4',
    poster: 'media/demo/all-ships-one-battle.jpg',
  },
  {
    section: 'watch', kind: 'image',
    tag: 'Picture',
    title: 'The new ships and heroes',
    about: 'Twelve ships in three sets, a ship battle, a boss fight and the whole cast. Every part is a real frame from the pages.',
    image: 'media/promo/new-assets.jpg',
    card: 'media/promo/new-assets-card.jpg',
  },
  {
    section: 'watch', kind: 'video',
    title: 'See it on a phone',
    about: 'A minute with the singer and the floating face: the ring menu, moods, colours, the music library.',
    video: 'media/demo/dot-face-demo.mp4',
    poster: 'media/demo/dot-face-demo.jpg',
  },
  {
    section: 'watch', kind: 'video',
    tag: 'In the works',
    title: 'Last Man Standing: what comes next',
    about: 'The heroes in dots, then mock-ups of the chill galaxy: 400 star systems, a space whale friend, the core with its ancient tech, and the vault titan.',
    // Phex's clip (1:43, no sound), made from the mock-ups and the characters page.
    video: 'media/demo/lms-plans.mp4',
    poster: 'media/demo/lms-plans.jpg',
    wide: true, // landscape: the whole row
  },

  // ---- the face ----
  {
    section: 'face', kind: 'apk',
    title: 'Floating face for Android',
    about: 'The dot face floats over your other apps. Tap, flick and hold it for the menu.',
    // Built and published by its own project, pointella-floater.
    repo: 'https://github.com/phexdsa-ui/pointella-floater',
    releases: ['app'],
    asset: 'pointella.apk',
    card: 'thumbs/facetrack.jpg',
    note: 'Android 8 or newer. Allow installing from your browser when the phone asks.',
  },
  {
    section: 'face', kind: 'page',
    tag: 'Singer',
    title: 'Sing along',
    about: 'Your face drives the head, the song drives the mouth. Throw it around too.',
    url: 'https://phexdsa-ui.github.io/pointella-floater/tests/test-sing.html',
    card: 'thumbs/sing.jpg',
  },
];

export const NEWS_SHOWN = 7 /* one big card and two or three even rows */;

export const NEWS = [
  { date: '2026-12-31', title: 'All our films in one app', pic: 'thumbs/films.jpg', text: 'The New Year party, the opening, the first battle and the pirates on one shelf, played live. Or go straight to the dance floor: you are Ivan.', page: 'games/films.html' },
  { date: '2026-12-31', title: 'The Aerie has a queen', pic: 'thumbs/future.jpg', text: 'Meet Future: white and gold armour, a unicorn\'s horn, and long curls that swing when she moves. She has a voice of her own, and two more looks: a white suit and a gown with long sleeves.', page: 'games/rigged.html?who=future' },
  { date: '2026-12-30', title: 'Dressed for New Year', text: 'Nova in blue satin with big curls, Delinda in a ball gown and Nyx in long leather with a pink lining, with cloth and hair that swing. They have new dances: disco, party hop, a wild one, and a jump for joy.', page: 'games/rigged.html?who=delinda&coat=1&move=disco' },
  { date: '2026-12-30', title: 'Two titans and a pirate nest', pic: 'thumbs/titans.jpg', text: 'A giant built of dice, a walker on four legs and a pirate nest in a rock, built in Blender and moving. They wait on the Buildings page for the fights to come.', page: 'games/builds.html?build=walker' },
  { date: '2026-12-29', title: 'Wing halls in solid 3D', pic: 'thumbs/wing-hall.jpg', text: 'The nine hearts, ten works and four trophies of a Wing\'s hall are real models now: turning gears, a caged star, a garden under glass. They wear your Wing\'s colours and metal.', page: 'games/lms.html?hall' },
  { date: '2026-12-29', title: 'Four fleets and ten buildings, built by code', pic: 'thumbs/regal-code.jpg', text: 'The Dice and Regal fleets, eight Terran and seven Gravity ships and ten buildings are new: true edges, polished gold, lights that glow. On the Ships and Buildings pages, on the map and in the 3D fights.', page: 'games/ships.html?ship=regal-mothership' },
  { date: '2026-12-29', title: 'The Aerie, the Vault and Rift Breach in 3D', pic: 'thumbs/aerie.jpg', text: 'Your team\'s great station, built plate by plate in Blender: ring, spire, landing pads, six berths and the teleporter gate. It stands in Last Man Standing\'s Aerie. The rift anchor, the headquarters and the Vault, whose plates swing open, came the same way.', page: 'games/builds.html?build=aerie' },
  { date: '2026-12-28', title: 'Pre-Alpha: everything is changing', pic: 'thumbs/lms-logo.jpg', text: 'Where Last Man Standing stands, in Phex\'s own words: rapid development, no overall concept yet, the goal, and what it means if money ever comes into it. Ideas and testers are welcome.', page: 'games/lms.html?news' },
  { date: '2026-12-28', title: 'Every tool is an app', pic: 'thumbs/ship-designer.jpg', text: 'The Ship, Character, Galaxy, System and Interior designer, the Scene editor, the Face tool and the Lip tool are Android apps of their own now. Get them under Resources; what you save lands in your downloads.' },
  { date: '2026-12-28', title: 'A station that grows', pic: 'thumbs/interior-levels.jpg', text: 'Slide through 15 levels in the Interior designer: from a bare grey hull to gold, with rooms that open one by one and a shield that builds itself cell by cell.', page: 'games/interior-designer.html' },
  { date: '2026-12-28', title: 'Nothing personal, the intro', pic: 'thumbs/intro.jpg', text: 'How the pirates\' story begins, played live: your station, the break-in, crew against pirates hand to hand, and the star core is gone. Turn the sound on.', page: 'games/intro.html' },
  { date: '2026-12-28', title: 'The pirates, live', pic: 'thumbs/pirates.jpg', text: 'A shot from the pirates\' storyboard drawn live: Grimm close up, Echo and Viktor soft behind him, lamps, haze and film light. Tap Talk to hear him, Blender to compare.', page: 'games/pirates.html' },
  { date: '2026-12-28', title: 'Names in light', pic: 'thumbs/interior-designer.jpg', text: 'On the whole station each room has its name in dots on the deck and a holo sign beside it. They keep out of the way as you turn the ship.', page: 'games/interior-designer.html' },
  { date: '2026-12-28', title: 'Sectors on the galaxy map', pic: 'thumbs/galaxy-tactical.jpg', text: 'Last Man Standing\'s galaxy map shows its sectors now, with a border round every system. Tap a letter to go in; Grid switches the lines off.', page: 'games/lms.html?galaxy' },
  { date: '2026-12-28', title: 'The tactical map', pic: 'thumbs/galaxy-tactical.jpg', text: 'The Galaxy designer shows the galaxy in glowing sectors now: tap an island to go in, and jump between them on a small map.', page: 'games/galaxy-designer.html?style=tact' },
  { date: '2026-12-28', title: 'The crew moves in', pic: 'thumbs/interior-designer.jpg', text: 'The station in black glass and light: mirror floors, new tanks, chairs and terminals, the real galaxy on the table, and ten of our characters on board.', page: 'games/interior-designer.html' },
  { date: '2026-12-28', title: 'The galaxy in neon', pic: 'thumbs/galaxy-neon.jpg', text: 'A new style in the Galaxy designer: worlds of black glass with lines and dots of light, over a floor that mirrors them.', page: 'games/galaxy-designer.html?style=neon' },
  { date: '2026-12-28', title: 'The galaxy, realistic', pic: 'thumbs/galaxy-designer.jpg', text: 'The Galaxy designer has a sky now, gas clouds, comets and dark holes in the void, and new styles: come close and see real suns and planets.', page: 'games/galaxy-designer.html?style=real' },
  { date: '2026-12-28', title: 'Belts and comets to shape', pic: 'thumbs/system-designer.jpg', text: 'The System designer has seven kinds of belts and seven comets and asteroids, each with its own shape, and moves like a map.', page: 'games/system-designer.html' },
  { date: '2026-12-27', title: 'System designer', pic: 'thumbs/system-designer.jpg', text: 'Shape a star system by hand: drag its planets, add moons, mines and monsters, and see at once what flies into what.', page: 'games/system-designer.html' },
  { date: '2026-12-27', title: 'Galaxy designer', pic: 'thumbs/galaxy-designer.jpg', text: 'The whole galaxy in your hands: move systems, grow new arms, lay lanes, give places a name and a story, and see at once what would break the game.', page: 'games/galaxy-designer.html' },
  { date: '2026-12-27', title: 'Interior designer', pic: 'thumbs/interior-designer.jpg', text: 'Your station from inside, now in solid 3D: put chairs, consoles, ships and machines where you like them, paint the rooms, and see what each level adds.', page: 'games/interior-designer.html' },
  { date: '2026-12-27', title: 'Scene editor', pic: 'thumbs/scene-editor.jpg', text: 'Write a story scene: what they say, who they are, how they feel about it, and the ships or the battle behind them. Then play it.', page: 'games/scene-editor.html' },
  { date: '2026-12-26', title: 'Ship designer', pic: 'thumbs/ship-designer.jpg', text: 'Build a ship from 20 parts, wings, engines, guns and more: shape it, paint it, fly it and let it fight.', page: 'games/ship-designer.html' },
  { date: '2026-12-26', title: 'Character designer', pic: 'thumbs/designer.jpg', text: 'Drag, turn and resize what a character wears, and let it play all its moves to see where something goes through the body.', page: 'games/designer.html' },
  { date: '2026-12-26', title: 'Six treasures nobody has seen', pic: 'thumbs/relic-dealer.jpg', text: 'Relic dealer: a garden flamingo, a disco ball, a rubber chicken, a lava lamp, a broken umbrella and a parking meter, in the shop and in the workshop.', page: 'games/relic.html' },
  { date: '2026-12-26', title: 'Ivan finds his words', pic: 'thumbs/relic-dealer.jpg', text: 'Relic dealer: Ivan talks like the self-taught charmer he is, with several lines for every moment, and he sells six more treasures, from a leaking teapot to a bowling trophy.', page: 'games/relic.html' },
  { date: '2026-12-26', title: 'Make your own junk', pic: 'thumbs/relic-workshop.jpg', text: 'Relic dealer has a workshop: Invent makes a whole piece of junk with its tales, or a new customer. Change what you like, try to sell it, and send it to a friend.', page: 'games/relic-workshop.html' },
  { date: '2026-12-26', title: 'One store for all apps', pic: 'thumbs/assets.jpg', text: 'Pointella Assets keeps the models and music once for all our Android apps, so a second game downloads only what is new.' },
  { date: '2026-12-25', title: 'Three games, three apps', pic: 'thumbs/brawl.jpg', text: 'Brawl, Gate Racer and Relic dealer are Android apps of their own now: they load their models once, then they play without a connection.', page: 'games/brawl.html' },
  { date: '2026-12-25', title: 'Four factions, one battle', pic: 'thumbs/battle-sim.jpg', text: 'The battle simulator takes up to four sides now, everybody against everybody, and it is an Android app of its own.', page: 'games/battle-sim.html' },
  { date: '2026-12-25', title: 'Battle simulator', pic: 'thumbs/battle-sim.jpg', text: 'Pick the ships of two sides, one fleet each or thirty, and watch them charge at each other in 3D.', page: 'games/battle-sim.html' },
  { date: '2026-12-25', title: 'Fix the lips by hand', pic: 'thumbs/lip-tool.jpg', text: 'The Lip tool shows every sound of a spoken line on a strip under the face. Pick another mouth shape, pull it longer or shorter, and hear it, slowly too.', page: 'games/lips.html' },
  { date: '2026-12-24', title: 'Four raiders, long dead', pic: 'thumbs/raiders.jpg', text: 'Grimm, Echo, Viktor and Rivet: undead space raiders with glowing eyes and voices of their own, ready for the story scenes.', page: 'games/scene.html?left=grimm&right=echo' },
  { date: '2026-12-24', title: 'Much fight. Very gear', pic: 'thumbs/doge.jpg', text: 'Doge fights in Brawl now and can dress up: all shared pieces, suits, and To the Moon, his own rising chart.', page: 'games/brawl.html?a=doge&b=captain' },
  { date: '2026-12-23', title: 'Wow. Such customer', pic: 'thumbs/doge.jpg', text: 'Doge, gamer and big investor, is the first in Ivan\'s shop every day. He wants an insider tip, and his face hides nothing.', page: 'games/relic.html' },
  { date: '2026-12-23', title: 'All ships, one battle', pic: 'thumbs/battle.jpg', text: 'The film: every fleet arrives at once, and so do the monsters, the heroes and two space whales. 73 seconds, with sound.', page: 'games/battle-film.html' },
  { date: '2026-12-23', title: 'Eleven fleets on cards', pic: 'thumbs/fleet-cards.jpg', text: 'A 3 x 3 card for every fleet: its nine ships with their names and roles.', page: 'games/cards.html?card=regal' },
  { date: '2026-12-23', title: 'All 163 models', pic: 'thumbs/all-models.jpg', text: 'Everyone and everything on one long picture: characters, ships, monsters, buildings and gear, each on its card.', page: 'games/cards.html?card=all' },
  { date: '2026-12-23', title: 'Relic dealer', pic: 'thumbs/relic-dealer.jpg', text: 'A new mini-game: Ivan sells a rubber duck as the imperial bath guardian. Five customers a day, and only their faces tell how far you can go.', page: 'games/relic.html' },
  { date: '2026-12-23', title: 'A logo for Last Man Standing', pic: 'thumbs/lms-logo.jpg', text: 'Four team colours, four glows. Tap it on the start screen to see four fleets clash and one man left standing.', page: 'games/logo.html' },
  { date: '2026-12-23', title: 'Gate Racer', pic: 'thumbs/race.jpg', text: 'A race through gates and rifts, with a ship from any of the eleven fleets. Slide your thumb to steer; every gate in a row makes you faster.', page: 'games/race.html' },
  { date: '2026-12-23', text: 'Last Man Standing: a new start screen. Chill and its galaxy come first, you pick your faction and see its fleets, and every game has its own How to play.', page: 'games/lms.html' },
  { date: '2026-12-23', title: 'A new Heavy cruiser', pic: 'thumbs/fleets.jpg', text: 'The Terran cruiser has a new model: worn dark metal, deeper panels and turrets, and a full 4K version to zoom in on.', page: 'games/ships.html?ship=heavy-cruiser&full=1' },
  { date: '2026-12-23', title: 'Brawl fights back', pic: 'thumbs/brawl.jpg', text: 'Pick your fighter and a rival in three strengths, best of three rounds. Rest a finger to block, stay at the end of a flying kick to call your ships.', page: 'games/brawl.html' },
  { date: '2026-12-23', title: 'Brawl, a first feel', pic: 'thumbs/brawl.jpg', text: 'A fighting game with taps and swipes begins: try your hits on Bärchen, who only stands there. Tap, swipe, rest and slide.', page: 'games/brawl.html' },
  { date: '2026-12-23', title: 'A new Ivan', pic: 'thumbs/cast.jpg', text: 'Ivan has a new model with free hands: he walks, fights and wears gear like the others, and his boots glow.', page: 'games/rigged.html?who=warrior' },
  { date: '2026-12-23', title: '90 new moves', pic: 'thumbs/fight.jpg', text: 'The characters can dance, salute, sneak, sit, kick and fall. Tap Moves on their page.', page: 'games/rigged.html?who=punk-man&move=moonwalk' },
  { date: '2026-12-23', title: 'A new Nova', pic: 'thumbs/talk.jpg', text: 'Nova has a new model with sharper gear and brown eyes. She talks, moves and wears her gear as before.', page: 'games/rigged.html?who=mechanic' },
  { date: '2026-12-23', title: 'The Relic fleet', pic: 'thumbs/relic.jpg', text: 'A new faction of ancient bronze ships, their shells open round lenses of light in the team colour: a mothership, a cruiser, a destroyer, a dart and five flagships.', page: 'games/ships.html?ship=relic-mothership' },
  { date: '2026-12-23', title: 'The Regal fleet', pic: 'thumbs/regal.jpg', text: 'A new faction of pearl-white hulls edged in polished gold: a mothership, a cruiser, a destroyer, a dart and five flagships.', page: 'games/ships.html?ship=regal-destroyer' },
  { date: '2026-12-23', title: 'The Reef fleet', pic: 'thumbs/reef.jpg', text: 'The Alien ships in a second look, as sea creatures in dark metal: a jellyfish mothership, a spiral shell cruiser, a squid, a ray and five flagships.', page: 'games/ships.html?ship=reef-mothership' },
  { date: '2026-12-23', title: 'The Aexes fleet', pic: 'thumbs/aexes.jpg', text: 'A new faction of red armour, black war paint and steel edges: a mothership, a cruiser like a double axe, a destroyer, a dart and five flagships.', page: 'games/ships.html?ship=aexes-cruiser' },
  { date: '2026-12-23', title: 'The Orb fleet', pic: 'thumbs/orb.jpg', text: 'A new faction of grey spheres with a belt round the middle and long rods behind. The mothership is broken open, with a lit city inside.', page: 'games/ships.html?ship=orb-mothership' },
  { date: '2026-12-23', text: 'Last Man Standing: win gear for your commander from monsters and treasures, and see who the others are, on the map and in your Wing.', page: 'games/lms.html?hangar=commander' },
  { date: '2026-12-23', title: 'The Dusk fleet', pic: 'thumbs/dusk.jpg', text: 'A new faction of dark steel ships with sickle wings and violet light: a mothership, a cruiser, a destroyer, a dart and five flagships.', page: 'games/ships.html?ship=dusk-mothership' },
  { date: '2026-12-23', title: 'The Thorn fleet', pic: 'thumbs/thorn.jpg', text: 'A new faction of black ships that look grown, with red light in their gaps: a mothership, a cruiser, a destroyer, a dart and five flagships.', page: 'games/ships.html?ship=thorn-mothership' },
  { date: '2026-12-23', text: 'Last Man Standing: pick your commander in the Hangar, dress them, and put them in your frame.', page: 'games/lms.html?hangar=commander' },
  { date: '2026-12-23', text: 'All ten characters can dress up now: 19 new pieces, from Kraken arms to a light blade, and one piece of their own for each.', page: 'games/rigged.html?who=femme-fatale&gear=lastword,kraken&scheme=royal&outfit=1' },
  { date: '2026-12-22', text: 'Face tool: put a character\'s eyes, lips and chin right by dragging, and set how strong each mood is. Nova and Bärchen are tuned with it.', page: 'games/face.html' },
  // ---- newest first: add new entries here ----
  { date: '2026-12-23', title: 'Monsters and space whales', pic: 'thumbs/beasts-2.jpg', text: 'All six monsters of Last Man Standing are detailed 3D models that move now. New in Chill: space whales, a mother with her calf and sometimes an elder, swim round the sun.', page: 'games/beasts.html?beast=whale' },
  { date: '2026-12-23', title: 'Every building in 3D', pic: 'thumbs/builds-2.jpg', text: 'Twelve more buildings as 3D models, from the solar array to the ancient bastion. On Last Man Standing\'s Chill map all of them stand in 3D now, in their team\'s light.', page: 'games/builds.html?build=gateway' },
  { date: '2026-12-22', title: 'The Gravity fleet', pic: 'thumbs/gravity.jpg', text: 'The dark green ships are a whole fleet now: a mothership, a dart and five flagships join the first three.', page: 'games/ships.html?ship=gravity-mothership' },
  { date: '2026-12-22', title: 'Alien and dice flagships', pic: 'thumbs/flagships-2.jpg', text: 'Ten more flagships, five alien and five made of dice. The first three ships are now a faction of their own, Gravity.', page: 'games/ships.html?ship=alien-shift' },
  { date: '2026-12-22', title: 'Five flagships', pic: 'thumbs/flagships.jpg', text: 'Shifter, Piercer, Bulwark, Jammer and Burster as 3D models, in a tab of their own on the ships page.', page: 'games/ships.html?ship=flag-shift' },
  { date: '2026-12-22', title: 'Buildings up close', pic: 'thumbs/builds.jpg', text: 'A new page with the station, turret, warp portal, drill and a wrecked ship as 3D models with glowing dots.', page: 'games/builds.html' },
  { date: '2026-12-22', text: 'Dress the characters: Spike, Nova and Bärchen can wear a dot visor, a jetpack or a guitar amp, in six colour schemes.', page: 'games/rigged.html?who=punk-man&gear=visor,amp&scheme=ember&outfit=1' },
  { date: '2026-12-22', text: 'Ships: a new tab, Rim, with a cargo hauler, a mining ship and a pirate raider.', page: 'games/ships.html?ship=hauler' },
  { date: '2026-12-22', text: 'Music: a cosy loop for Chill, a tense one for Rift Breach, a heavy one for monster fights and punk rock for Spike against Bärchen. The note beside Start switches it off.', page: 'games/lms.html' },
  { date: '2026-12-22', title: 'Spike against Bärchen', pic: 'thumbs/fight.jpg', text: 'The characters share moves now: walk, punch, kick, block, get hit, fall. See them on the Characters page, or watch two of them fight.', page: 'games/fight.html' },
  { date: '2026-12-21', text: 'A new character: Delinda Sheridan, textured, with a face that talks.', page: 'games/rigged.html?who=delinda' },
  { date: '2026-12-21', title: 'A tidier Pointella', pic: 'thumbs/tidier.jpg', text: 'Resources first, news as cards, and game tabs with icons. In the ships and characters pages no button lies on another any more.', page: 'games/ships.html?ship=alien-dart' },
  { date: '2026-12-21', title: 'An opening for the chill galaxy', pic: 'thumbs/opening.jpg', text: 'The first time you go chill, the cast shows you the galaxy, your home system and the pirates, in live 3D.', page: 'games/lms.html?chill' },
  { date: '2026-12-21', title: 'The cast has voices', pic: 'thumbs/talk.jpg', text: 'Every line is spoken in the character\'s own voice and mood, with smoother faces and mouth shapes for each sound.', page: 'games/talk.html?view=textured&talk=1' },
  { date: '2026-12-21', title: 'Ships on parade', pic: 'thumbs/promo-vault.jpg', text: 'Ships: Play all shows every ship in turn, turning, with its name and fleet.', page: 'games/ships.html?tour=1' },
  { date: '2026-12-21', title: 'Meet the whole cast', pic: 'thumbs/cast.jpg', text: 'Characters: Play all shows every character in turn, looking around, with its name.', page: 'games/rigged.html?tour=1' },
  { date: '2026-12-21', title: 'The big promo picture', pic: 'thumbs/vault.jpg', text: 'The promo picture is now the large 9:16 one: twelve new ships in three sets, a boss fight and the whole cast by name, Bärchen included.', page: 'games/promo.html' },
  { date: '2026-12-21', title: 'Five characters, twelve ships', pic: 'thumbs/fleets.jpg', text: 'Five new characters made with the face rules (captain, raider, two punks, femme fatale) and twelve new ships in three looks: Terran, alien and dice.', page: 'games/rigged.html?who=captain' },
  { date: '2026-12-21', text: 'A promo picture of today\'s new assets on the start page: the story scene, the three ships in team colours, a ship battle and the heroes, all real frames from the pages.', page: 'games/promo.html' },
  { date: '2026-12-21', text: 'Promo player: a Last Man Standing trailer played live from the real pages, each shot loaded behind the last with its clock stopped and started at the cut.', page: 'games/promo.html' },
  { date: '2026-12-21', text: 'Faces that talk: the textured faces open their mouths clean and dark now, and the talking frame has a Highlights pill for the textured look.', page: 'games/talk.html?view=textured' },
  { date: '2026-12-21', text: 'Faces that talk: the characters\' mouths now move with the face engine\'s own rig (a jaw that turns, lips that part, mouth shapes for each sound) and show a mood while they talk, also in the story scene.', page: 'games/talk.html' },
  { date: '2026-12-21', text: 'Rigged characters: the warrior and the mechanic textured, with only the glowing highlights on top; they still move.', page: 'games/rigged.html?who=warrior' },
  { date: '2026-12-21', text: 'Talking frame: a story scene frame on its own, as dots or as the plain model, to see what moves while a character talks. The jaw now opens the lower lip and leaves the neck and collar still.', page: 'games/talk.html' },
  { date: '2026-12-21', text: 'Ship battles in the core boss style: crisp dot lines, a D20 shield whose plates swing out, orbit rings, a white core when a ship goes.', page: 'games/ships.html' },
  { date: '2026-12-21', text: 'Ships battle: missiles, lances and shields, all in glowing dots, boss-fight style. Tap Battle.', page: 'games/ships.html' },
  { date: '2026-12-21', text: 'Ships wear team colours: Mint, Rose, Amber or Lilac on their lights and highlights.', page: 'games/ships.html' },
  { date: '2026-12-21', text: 'Story scene: the textured warrior and mechanic talk in the frames, the first touch goes full screen, shots come in bursts and stop when a ship turns away, six ships blasted in the story.', page: 'games/scene.html?mode=story' },
  { date: '2026-12-21', text: 'Story scene: Story, two fleets face off, the vault appears, they turn on it, three ships are blasted, and they run, with the talk at each moment.', page: 'games/scene.html?mode=story' },
  { date: '2026-12-21', text: 'Story scene: Core boss, two team fleets fly in at each other, then turn on the vault together. Ships now fly nose first.', page: 'games/scene.html?mode=core' },
  { date: '2026-12-21', text: 'Story scene: Boss fight, the ships circle one of the game\'s monsters and fight it with the new battle effects.', page: 'games/scene.html?mode=boss' },
  { date: '2026-12-21', text: 'Story scene: a first draft of the story mode\'s scenes, two people talking in frames with ships flying behind.', page: 'games/scene.html' },
  { date: '2026-12-21', text: 'Ships: the cruiser (Ward) joins the fleet.', page: 'games/ships.html?ship=cruiser' },
  { date: '2026-12-21', text: 'Ships: the destroyer (Lances) joins the frigate.', page: 'games/ships.html?ship=destroyer' },
  { date: '2026-12-21', text: 'Ships: a frigate as a textured 3D model with glowing dot highlights on top.', page: 'games/ships.html' },
  { date: '2026-12-21', text: 'Rigged characters: the mechanic joins the warrior and the green-haired man.', page: 'games/rigged.html?who=mechanic' },
  { date: '2026-12-20', text: 'Rigged characters: a warrior and a green-haired man as whole 3D models of dots on a skeleton that move (idle, look around, swing).', page: 'games/rigged.html' },
  { date: '2026-12-18', text: 'Last Man Standing: a clip of what comes next, the chill galaxy with its core, the vault titan, its guards and swarms. It is on the start page.' },
  { date: '2026-12-18', text: 'Characters in dots talk slower, and the mouth glides from shape to shape.', page: 'games/characters.html' },
  { date: '2026-12-18', text: 'Characters in dots: the hero joins the heroine, in armour with his suit\'s own lights.', page: 'games/characters.html?cast=hero' },
  { date: '2026-12-18', text: 'Characters in dots: a sci-fi heroine as a 3D model of glowing dots that blinks, looks round, talks and takes moods.', page: 'games/characters.html' },
  { date: '2026-12-18', text: 'Pointella Tower\'s icon gets a fine grid of dots and a glowing rim.', page: 'games/dice.html?game=tw1' },
  { date: '2026-12-18', text: 'Dice table: on a wide table the sets sit in a row along the top, and the tower\'s dice lie beside the head.', page: 'games/dice.html?game=tw1' },
  { date: '2026-12-17', text: 'Pointella Tower turns its view in landscape: the head on the left, the dice thrown to the right.', page: 'games/dice.html?game=tw1' },
  { date: '2026-12-17', text: 'Pointella Tower gets its own icon: an ember dragon with antlers, a D6 and a D20 out of its mouth. The tower table and its card show it too.', page: 'games/dice.html?game=tw1' },
  { date: '2026-12-17', text: 'Living dice keep their numbers readable: once a die lies still its numbers are plain again (Magnet fluid, Swarm, Ghost, Watching eyes were hard to read).', page: 'games/dice.html?game=tw1' },
  { date: '2026-12-17', text: 'Pointella Dice and Pointella Tower each get their own card: Dice opens Crosses & pips, Tower the tower table, never the last game played.' },
  { date: '2026-12-17', text: 'The start page says what Pointella is, puts its games first, and folds the test pages away.' },
  { date: '2026-12-16', text: 'Last Man Standing: the chill world gets an economy (mine, bank, build with convoys) and pirates, and a link takes friends straight into it.', page: 'games/lms.html' },
  { date: '2026-12-16', text: 'Every Android app opens again by itself after an update.' },
  { date: '2026-12-15', text: 'Last Man Standing: play online, in battles of up to 100 a team or the open chill world with space monsters and a star system.', page: 'games/lms.html' },
  { date: '2026-12-15', text: 'Last Man Standing: a fleet game on a round map of dots, with bots and its own Android app.', page: 'games/lms.html' },
  { date: '2026-12-15', text: 'Dice games: 13 animated dot dice, a head tower that walks while it spits dice, and a Tower app.', page: 'games/dice.html?game=s1' },
  { date: '2026-12-13', text: 'Dice games: free tables for real games (aside tray, turns, score pad, rounds, turn timer), a ? for the rules, aside dice turned to you.', page: 'games/dice.html?game=s1' },
  { date: '2026-12-13', text: 'Dice games: a 3D dice table with a launcher of games, each with its own dice and rules. Also in the floater\'s Games ring.', page: 'games/dice.html?game=s1' },
  { date: '2026-12-09', text: 'Game mode: the floater\'s menu focuses on one game, with its own accounts, Discord channel and texts to say in the game\'s chat.' },
  { date: '2026-12-09', text: 'Discord in the floater: mute or leave voice, see and answer new messages, and post a call to arms to your server without leaving the game.' },
  { date: '2026-12-09', text: 'Mini games in the browser: a games hub with every game on its own page, and its best score.', page: 'games/index.html' },
  { date: '2026-12-08', text: 'A demo video on the start page: the singer and the floating face on a phone.' },
  { date: '2026-12-08', text: 'Listen along: the floating face sings with what other apps play, like Spotify. Pick a light filter, an AI filter or both to take the voice out of the song.' },
  { date: '2026-12-08', text: 'New start page: a menu on top, featured cards, news, visuals and tests. Pages open fullscreen inside it.' },
  { date: '2026-12-08', text: 'Floating face app for Android: the face over your other apps, with a ring menu, your own face and singing.', pr: 32 },
  { date: '2026-12-07', text: 'A fullscreen button and a background picture or video on every live page.', pr: 17 },
];
