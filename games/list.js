// The mini-games, for the games hub (games/index.html). Data only. page: a page here or a whole address.
// Those with the dot face are in the floater's project (phexdsa-ui/pointella-floater), the hub links there.
const FLOATER = 'https://phexdsa-ui.github.io/pointella-floater/games';

export const GAME_LIST = [
  { name: 'catch', icon: '🌠', title: 'Catch', page: `${FLOATER}/catch.html`, about: 'Drag the face to catch the gold stars, dodge the red ones. Flick up to fly.' },
  { name: 'memory', icon: '🧠', title: 'Memory', page: `${FLOATER}/memory.html`, about: 'The face shows moods in a row. Tap them back in order: quick taps score more.' },
  { name: 'sculpt', icon: '🗿', title: 'Sculpt', page: `${FLOATER}/sculpt.html`, about: 'Mould the face: moods, its shape, even one side only. Keep your own.' },
  { name: 'copy', icon: '🪞', title: 'Copy me', page: `${FLOATER}/copy.html`, about: 'Copy the face\'s expression with your own, on camera.' },
  { name: 'sing', icon: '🎶', title: 'Sing-off', page: `${FLOATER}/sing.html`, about: 'Steer with your voice: sing high or low through the gaps.' },
  { name: 'pool', icon: '🎱', title: 'Pool', page: `${FLOATER}/pool.html`, about: 'The face is the cue ball. Pull back and shoot, alone or two players.' },
  { name: 'herd', icon: '🐄', title: 'Herd Guard', page: `${FLOATER}/herd.html`, about: 'Keep the herd safe from the lumberjacks.' },
];

// Games that are pages here.
export const PAGE_GAMES = [
  { name: 'dice', icon: '🎲', title: 'Dice games', page: 'dice.html', about: 'A 3D dice table: pick a game, throw, put dice aside, play with chips. Make your own dice and rules.' },
  { name: 'lms', icon: '🛸', title: 'Last Man Standing', page: 'lms.html', about: 'Fleets of dots on a huge round map: send them out, win the fights, keep your mothership alive. You and an ally against three teams of bots.' },
];
