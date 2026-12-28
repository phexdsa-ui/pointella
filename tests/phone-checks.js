// What still needs a look on a real phone, for tests/phone.html (docs/testing.md, "The phone check").
// Data only. Add one when a gap in docs/gaps.md says "not tried on a phone"; take it out with its gap.
//
//   id     never used again for something else (the answers are kept by it)
//   group  the heading it stands under in the report
//   title  a few words
//   page   what opens, from the repo's root ('' : something outside the browser, only the words)
//   steps  what to do, one short line each
//   ask    the question the two keys answer
//   gap    how its line in docs/gaps.md begins: tests/check-lists.mjs fails when that line is gone,
//          so a check never outlives its gap
// The pages on our engine (docs/engine.md): the same check for each, a page that moves over gets a line here.
const AWAY = ['Open it and wait until the picture is there.', 'Switch to another app and use it for two minutes, best one that needs a lot of memory.', 'Come back.'], BACK = 'Is the picture there again by itself, and does it go on?', ENGINE = "The engine's core";
const onEngine = (id, title, page) => ({ id: `engine-${id}`, group: 'Back from another app', title, page, steps: AWAY, ask: BACK, gap: ENGINE });

export const CHECKS = [
  { id: 'assets-app', group: 'Games', title: 'One store for all apps', page: '', steps: ['Install Pointella Assets from the start page and open Brawl for a minute.', 'Open Pointella Assets: Brawl is listed with about 93 MB.', 'Install Relic Dealer and open it: it should hardly download anything.', 'Remove Pointella Assets and open Brawl again, online.'], ask: 'Did the files move over, and does Brawl still play at the end?', gap: 'Pointella Assets' },
  { id: 'tool-apps', group: 'Games', title: 'The tools as apps', page: '', steps: ['On the start page, under Resources, get the app of the Ship designer.', 'Change the ship, open the menu and tap Save.', 'Tap Reset, then Open, and pick the file from your downloads.'], ask: 'Is your ship back, and are all buttons clear of the camera hole?', gap: 'The tools\' apps' },
  { id: 'game-apps', group: 'Games', title: 'The mini-games as apps', page: '', steps: ['On the start page, under Games, install the Brawl, Racer or Relic app.', 'Open it online and wait until it has played one game.', 'After a few minutes turn flight mode on, close it and open it again.'], ask: 'Does it play without a connection, and are all buttons clear of the camera hole?', gap: 'The mini-games\' apps' },
  { id: 'squeeze', group: 'Models', title: 'Compressed pictures', page: 'games/rigged.html?who=polar-bear', steps: ['Zoom in on the face and the fur, and turn it.', 'Then try two or three other characters.', 'Open the monsters page too and zoom in on one.'], ask: 'Are they as sharp and clean as before, without small blocks, and is loading no slower?', gap: 'Compressed pictures' },
  onEngine('brawl', 'Brawl', 'games/brawl.html'),
  onEngine('rigged', 'Characters', 'games/rigged.html'),
  onEngine('race', 'Gate Racer', 'games/race.html'),
  onEngine('ships', 'Ships', 'games/ships.html'),
  onEngine('beasts', 'Monsters', 'games/beasts.html'),
  onEngine('builds', 'Buildings', 'games/builds.html'),
  onEngine('face', 'Face tool', 'games/face.html'),
  onEngine('designer', 'Character designer', 'games/designer.html'),
  onEngine('ship-designer', 'Ship designer', 'games/ship-designer.html'),
  onEngine('galaxy-designer', 'Galaxy designer', 'games/galaxy-designer.html'),
  onEngine('interior-designer', 'Interior designer', 'games/interior-designer.html'),
  onEngine('system-designer', 'System designer', 'games/system-designer.html'),
  onEngine('talk', 'Talking faces', 'games/talk.html?talk=1'),
  onEngine('fight', 'Staged fight', 'games/fight.html'),
  onEngine('scene', 'Story scene', 'games/scene.html'),
  onEngine('pirates', 'Live shot', 'games/pirates.html'),
  onEngine('film', 'The opening film', 'games/film.html'),
  onEngine('intro', 'The pirates\' story', 'games/intro.html'),
  onEngine('dice', 'Dice table', 'games/dice.html'),
  onEngine('commander', 'Commander in the Hangar', 'games/lms.html?hangar=commander'),
  onEngine('relic', 'Relic dealer', 'games/relic.html'),
  { id: 'relic', group: 'Games', title: 'Relic dealer', page: 'games/relic.html', steps: ['Tap Play and listen to the first customer.', 'Pick a tale and an answer.', 'Drag up slowly and watch the face, then tap Sell.'], ask: 'Can you read the face, and is it smooth?', gap: 'Relic dealer' },
  { id: 'race', group: 'Games', title: 'Gate Racer', page: 'games/race.html', steps: ['Pick a ship and a colour, then tap Start.', 'Slide your thumb to fly through the lit gates.', 'Follow the row of coloured dots into a rift.', 'Fly to the end, then tap Again with the phone on its side.'], ask: 'Does the ship go where your thumb goes, and is it smooth?', gap: 'Gate Racer' },
  { id: 'brawl', group: 'Games', title: 'Brawl', page: 'games/brawl.html', steps: ['Turn the phone on its side and tap the full screen key.', 'Pick your fighter, then a rival and Normal, and fight a whole fight: rest a finger to block. Say whether the rival is too easy or too hard.', 'At the end: a tap goes on, a swipe chooses fighters. Lose one, and tap while Continue counts.', 'Menu, then Practice: Guided, and copy each move after it was shown. Say which one is hard to do or badly explained.', 'Moves key: look at a few moves in each tab, Try it with Roll and Throw, then Free practice: swipe away for the dash back.', 'Draw half a circle for the hyper; with a full bar a full circle for the ultra.', 'Tap the shirt key: dress both fighters, turn them with a finger, pick another fleet and color, then Done. The select screen and the win show them dressed.'], ask: 'Does it do what your finger meant, and is it smooth?', gap: 'Brawl' },
  { id: 'voices', group: 'Models', title: 'The voices', page: 'games/rigged.html?tour=1', steps: ['Tap once, so sound may start.', 'Listen to a few characters.', 'Tap a name: that one says a line.'], ask: 'Do the voices start, and are they clear and loud enough?', gap: 'Voices' },
  { id: 'gear', group: 'Models', title: 'Gear and colours', page: 'games/rigged.html?who=delinda&gear=mindcrown,banner,blade&scheme=rose&outfit=1', steps: ['Tap through the five tabs and put something on.', 'Tap Outfit to close it, then Walk and Punch.', 'Try Jade, too.'], ask: 'Does it all sit right, and is it smooth?', gap: 'Gear and colours' },
  { id: 'commander', group: 'Last Man Standing', title: 'Your commander', page: 'games/lms.html?hangar=commander', steps: ['Tap two names and put something on.', 'Tap In my frame, then Back: they are in your frame.'], ask: 'Does it load quickly enough and turn smoothly?', gap: 'Gear and colours' },
  { id: 'ships', group: 'Models', title: 'Ships', page: 'games/ships.html', steps: ['Tap Battle and watch for ten seconds.', 'Try the Flags tab.'], ask: 'Is the battle smooth?', gap: 'Ships page' },
  { id: 'builds', group: 'Models', title: 'Buildings', page: 'games/builds.html?tour=1', steps: ['Watch all five.', 'Drag to turn one.'], ask: 'Do they look right and turn smoothly?', gap: 'Buildings' },
  { id: 'beasts', group: 'Models', title: 'Monsters and whales', page: 'games/beasts.html?tour=1', steps: ['Watch a few of them move.', 'Drag to turn one.'], ask: 'Do they look good and move smoothly?', gap: 'Monsters and whales' },
  { id: 'monster-fx', group: 'Last Man Standing', title: 'A monster fight', page: 'games/lms.html?mode=chill&fps', steps: ['Zoom in on a monster and send a fleet at it.', 'Watch its attack, then tap the frame counter top left and read its details.'], ask: 'Does it stay smooth while it attacks?', gap: 'Monsters and whales' },
  { id: 'scene', group: 'Scenes', title: 'Story scene', page: 'games/scene.html', steps: ['Turn the phone on its side.', 'Tap through a few lines.', 'Tap Core boss.'], ask: 'Is it smooth enough to watch?', gap: 'Story scene draft' },
  { id: 'promo', group: 'Scenes', title: 'The promo played live', page: 'games/promo.html?cut=short', steps: ['Tap Play and watch it to the end.'], ask: 'Does it run through without getting stuck?', gap: 'Promo played live' },
  { id: 'lms-chill', group: 'Last Man Standing', title: 'Chill, with its opening scene', page: 'games/lms.html?galaxy&opening=again', steps: ['Tap to begin and watch the opening.', 'Then pinch out to the galaxy and back.'], ask: 'Does the opening play well, and is the galaxy smooth?', gap: 'Last Man Standing chill opening scene' },
  { id: 'lms-planet', group: 'Last Man Standing', title: 'Planets', page: 'games/lms.html?galaxy', steps: ['Tap a planet next to your mothership.', 'Read its card, then close it.'], ask: 'Can you hit it, and is the card in a good place?', gap: 'Last Man Standing planet card' },
  { id: 'lms-build', group: 'Last Man Standing', title: 'Building', page: 'games/lms.html?galaxy', steps: ['Open the build ring.', 'Drag a turret to a spot and look at its range.'], ask: 'Is placing easy, and is the range clear?', gap: 'Last Man Standing build ranges' },
  { id: 'lms-rift', group: 'Last Man Standing', title: 'Rift Breach', page: 'games/lms.html?mode=rift', steps: ['Start a match.', 'Send fleets to a rift anchor.'], ask: 'Is it smooth, and do you see what is going on?', gap: 'Last Man Standing Rift Breach' },
  { id: 'lms-icons', group: 'Last Man Standing', title: 'Icons and counters', page: 'games/lms.html', steps: ['Start a match, phone upright.', 'Look at the counters at the top and at the keys.'], ask: 'Are they big and clear enough?', gap: 'Icons (' },
  { id: 'music', group: 'Last Man Standing', title: 'The music', page: 'games/lms.html?galaxy', steps: ['Play for a minute with the sound up.', 'Listen for the point where the music starts over.'], ask: 'Is the loudness right, and is the loop seamless?', gap: 'Music (' },
  { id: 'lms-built', group: 'Last Man Standing', title: 'The buildings page', page: 'games/lms.html?galaxy', steps: ['Turn the phone on its side.', 'Build something, then tap the crane disc at the left.', 'Tap a row, then the ✕.'], ask: 'Does the page fill the screen, with its rows whole?', gap: 'Last Man Standing 🏗 built overview' },
  { id: 'app-hole', group: 'In the app', title: 'The camera hole', page: '', steps: ['Open the Last Man Standing app and start a game, phone on its side.', 'Turn it round, so the camera is on the other side.', 'Open the chat and type a word.'], ask: 'No black strip, and no button under the camera or the keyboard?', gap: 'Last Man Standing app under the camera hole' },
  { id: 'app-share', group: 'In the app', title: 'Photo, picture and share', page: '', steps: ['Open the Last Man Standing app and tap your frame.', 'Try the camera, the picture and the share disc.'], ask: 'Does each one open the right thing?', gap: 'Last Man Standing app' },
  { id: 'app-update', group: 'In the app', title: 'An app opens again after its update', page: '', steps: ['Next time an app offers an update, take it.'], ask: 'Did it open again by itself?', gap: 'Restart after update' },
  { id: 'app-offline', group: 'In the app', title: 'The opening in flight mode', page: '', steps: ['In the Last Man Standing app, watch the Chill opening once.', 'Turn flight mode on and close the app.', 'Open it again and replay the opening.'], ask: 'Do the 3D characters and ships still come, without a download?', gap: 'Big files downloaded once' },
  { id: 'app-listen', group: 'In the app', title: 'Listen gets its voice filter', page: '', steps: ['In Pointella, start a song in your music app and turn on Listen.', 'Wait for the note about the voice filter (26 MB, once).', 'Turn Listen off and on again.'], ask: 'Does her mouth follow the singing, with no second download?', gap: 'Big files downloaded once' },
];
