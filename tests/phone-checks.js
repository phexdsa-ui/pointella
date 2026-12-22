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
export const CHECKS = [
  { id: 'start', group: 'Pages', title: 'The start page', page: 'index.html', steps: ['Scroll from top to bottom.', 'Tap through the tabs.'], ask: 'Does it read well, with nothing on top of anything else?', gap: 'The rebuilt start page and viewer pages' },
  { id: 'characters', group: 'Models', title: 'Characters', page: 'games/rigged.html?tour=1', steps: ['Watch three of them come and go.', 'Tap a name, then Punch.', 'Drag to turn.'], ask: 'Do they move smoothly and look right?', gap: 'Textured characters' },
  { id: 'gear', group: 'Models', title: 'Gear and colours', page: 'games/rigged.html?who=punk-man&gear=visor,amp&scheme=ember&outfit=1', steps: ['Turn Spike round.', 'Tap other pieces and colours.'], ask: 'Does the gear sit well, and do the colours look good?', gap: 'Gear and colours' },
  { id: 'talk', group: 'Models', title: 'A face that talks', page: 'games/talk.html?view=textured&close=1', steps: ['Tap Talk, with the sound up.', 'Try two other characters and a mood.'], ask: 'Do the mouth, the eyes and the voice fit together?', gap: 'Talking frame' },
  { id: 'voices', group: 'Models', title: 'The voices', page: 'games/rigged.html?tour=1', steps: ['Tap once, so sound may start.', 'Listen to a few characters.'], ask: 'Do the voices start, and are they clear and loud enough?', gap: 'Voices' },
  { id: 'facetool', group: 'Models', title: 'Face tool', page: 'games/face.html', steps: ['Drag a point of the mouth.', 'Move a mood slider.'], ask: 'Can you hit the points with a finger?', gap: 'Face tool' },
  { id: 'fight', group: 'Models', title: 'The staged fight', page: 'games/fight.html', steps: ['Watch it to the end, with sound.'], ask: 'Does it run smoothly, and do the blows sound right?', gap: 'Shared moves and the staged fight' },
  { id: 'ships', group: 'Models', title: 'Ships', page: 'games/ships.html', steps: ['Tap Battle and watch for ten seconds.', 'Try the Flags tab.'], ask: 'Is the battle smooth?', gap: 'Ships page' },
  { id: 'builds', group: 'Models', title: 'Buildings', page: 'games/builds.html?tour=1', steps: ['Watch all five.', 'Drag to turn one.'], ask: 'Do they look right and turn smoothly?', gap: 'Buildings' },
  { id: 'scene', group: 'Scenes', title: 'Story scene', page: 'games/scene.html', steps: ['Turn the phone on its side.', 'Tap through a few lines.', 'Tap Core boss.'], ask: 'Is it smooth enough to watch?', gap: 'Story scene draft' },
  { id: 'promo', group: 'Scenes', title: 'The promo played live', page: 'games/promo.html?cut=short', steps: ['Tap Play and watch it to the end.'], ask: 'Does it run through without getting stuck?', gap: 'Promo played live' },
  { id: 'lms-chill', group: 'Last Man Standing', title: 'Chill, with its opening scene', page: 'games/lms.html?galaxy&opening=again', steps: ['Tap to begin and watch the opening.', 'Then pinch out to the galaxy and back.'], ask: 'Does the opening play well, and is the galaxy smooth?', gap: 'Last Man Standing chill opening scene' },
  { id: 'lms-planet', group: 'Last Man Standing', title: 'Planets', page: 'games/lms.html?galaxy', steps: ['Tap a planet next to your mothership.', 'Read its card, then close it.'], ask: 'Can you hit it, and is the card in a good place?', gap: 'Last Man Standing planet card' },
  { id: 'lms-build', group: 'Last Man Standing', title: 'Building', page: 'games/lms.html?galaxy', steps: ['Open the build ring.', 'Drag a turret to a spot and look at its range.'], ask: 'Is placing easy, and is the range clear?', gap: 'Last Man Standing build ranges' },
  { id: 'lms-rift', group: 'Last Man Standing', title: 'Rift Breach', page: 'games/lms.html?mode=rift', steps: ['Start a match.', 'Send fleets to a rift anchor.'], ask: 'Is it smooth, and do you see what is going on?', gap: 'Last Man Standing Rift Breach' },
  { id: 'lms-icons', group: 'Last Man Standing', title: 'Icons and counters', page: 'games/lms.html', steps: ['Start a match, phone upright.', 'Look at the counters at the top and at the keys.'], ask: 'Are they big and clear enough?', gap: 'Icons (' },
  { id: 'music', group: 'Last Man Standing', title: 'The music', page: 'games/lms.html?galaxy', steps: ['Play for a minute with the sound up.', 'Listen for the point where the music starts over.'], ask: 'Is the loudness right, and is the loop seamless?', gap: 'Music (' },
  { id: 'app-share', group: 'In the app', title: 'Photo, picture and share', page: '', steps: ['Open the Last Man Standing app and tap your frame.', 'Try the camera, the picture and the share disc.'], ask: 'Does each one open the right thing?', gap: 'Last Man Standing app' },
  { id: 'app-update', group: 'In the app', title: 'An app opens again after its update', page: '', steps: ['Next time an app offers an update, take it.'], ask: 'Did it open again by itself?', gap: 'Restart after update' },
  { id: 'app-offline', group: 'In the app', title: 'The opening in flight mode', page: '', steps: ['In the Last Man Standing app, watch the Chill opening once.', 'Turn flight mode on and close the app.', 'Open it again and replay the opening.'], ask: 'Do the 3D characters and ships still come, without a download?', gap: 'Big files downloaded once' },
  { id: 'app-listen', group: 'In the app', title: 'Listen gets its voice filter', page: '', steps: ['In Pointella, start a song in your music app and turn on Listen.', 'Wait for the note about the voice filter (26 MB, once).', 'Turn Listen off and on again.'], ask: 'Does her mouth follow the singing, with no second download?', gap: 'Big files downloaded once' },
  { id: 'app-pages', group: 'In the app', title: 'An update without an install', page: '', steps: ['When Pointella offers an update, tap the bubble.', 'Watch whether Android asks to install.'], ask: 'Did she come back on the new build without an install question?', gap: 'Pages and scripts as a set' },
];
