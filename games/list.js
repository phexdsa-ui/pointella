// The mini-games, for the games hub (games/index.html) and their own pages
// (games/<name>.html -> overlay.html?game=<name>). Data only. name is the key
// in overlay.html's GAMES, board the kit's leaderboard name (games/kit.js).

export const GAME_LIST = [
  { name: 'catch', icon: '🌠', title: 'Catch', board: 'face-catch', about: 'Drag the face to catch the gold stars, dodge the red ones. Flick up to fly.' },
  { name: 'memory', icon: '🧠', title: 'Memory', board: 'mood-memory-points', about: 'The face shows moods in a row. Tap them back in order: quick taps score more.' },
  { name: 'sculpt', icon: '🗿', title: 'Sculpt', board: null, about: 'Mould the face: moods, its shape, even one side only. Keep your own.' },
  { name: 'copy', icon: '🪞', title: 'Copy me', board: 'copy-me', about: 'Copy the face\'s expression with your own, on camera.' },
  { name: 'sing', icon: '🎶', title: 'Sing-off', board: 'sing-off', about: 'Steer with your voice: sing high or low through the gaps.' },
  { name: 'pool', icon: '🎱', title: 'Pool', board: 'pool', about: 'The face is the cue ball. Pull back and shoot, alone or two players.' },
  { name: 'herd', icon: '🐄', title: 'Herd Guard', board: 'herd-guard', about: 'Keep the herd safe from the lumberjacks.' },
];

// Games that are pages of their own (no dot face, not in overlay.html's GAMES):
// the hub links games/<page>; in the app the floater's Games ring opens them
// in a screen of their own (app.openDice -> DiceActivity).
export const PAGE_GAMES = [
  { name: 'dice', icon: '🎲', title: 'Dice games', page: 'dice.html', about: 'A 3D dice table: pick a game, throw, put dice aside, play with chips. Make your own dice and rules.' },
  { name: 'lms', icon: '🛸', title: 'Last Man Standing', page: 'lms.html', about: 'Fleets of dots on a huge round map: send them out, win the fights, keep your mothership alive. You and an ally against three teams of bots.' },
];
