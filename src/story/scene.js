// The story mode's scene generator, first draft (docs/story-scene.md): from a
// seed, a scene of two people talking, one framed at the bottom left and one
// at the bottom right, with ships flying past behind them. Data only: the
// page games/scene.html draws it.
//   makeScene({ seed, cast, ships, left, right, count, mode, bosses, boss })
//     cast   ids to pick the two people from (src/chars/cast/rigged.js)
//     ships  ids to pick the flying ships from (src/ships/ships.js)
//     left, right, count   fix a person or the number of ships
//     mode   'flyby' (ships flying past), 'boss' (the ships fight one of the game's monsters)
//            'core' (two team fleets turn on the vault, the galaxy core's boss) or 'story'
//            (the same fleets, as a story: they come in, face off, the vault appears, they
//            turn on it, some are blasted, they run; the talk timed to it, lines with at)
//     bosses [{ id, name }] to pick the boss from (Last Man Standing's monsters); boss fixes one
//     teams  team ids to pick a core scene's two from; fleet: the ship ids of one side
//            (Phex: "1 ward, 2 lances, 5 darts (frigates) per side")
//   returns { seed, mode, left, right, ships: [flight], lines: [{ side, text, at (a story) }] } and, in a
//   boss scene, boss: { id, name, x, y }; in a story, story: { beats, blasts: [{ flight, at }] }
//   a flight: { ship, dir (+1 to the right, -1 to the left), depth, height,
//               speed, at, bank }, all but dir from 0 to 1; the page turns
//               them into places on its screen. In a boss scene a ship circles
//               the boss instead: { ship, at (where on the circle), radius,
//               height, speed, dir }, all but dir from 0 to 1.

// Same seed, same scene (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// What they say, in turns: the first speaker opens, the other answers, and so
// on. Each turn picks one line of its list. {n} is the number of ships.
export const TALK = [
  ['{n} ships just dropped out of the lane. Not ours.', 'Look up. That is {n} ships, and they came in quiet.', 'The scanner shows {n} hulls. Warships, by the shape of them.'],
  ['Then we have company. Any colours on them?', 'Quiet is never good. Who sent them?', 'Warships this far out? Somebody is in a hurry.'],
  ['No colours. Their rings are lit, though, so they are ready for a fight.', 'Nobody I know. They are holding a tight line.', 'They are not answering calls. Engines hot, rings lit.'],
  ['Keep the station dark. Let them pass first.', 'We wait. If they turn towards us, we run.', 'Get the crew to the hangar. Quietly.'],
  ['And if they do not pass?', 'Running is the one thing we are good at.', 'Quietly. Right. With this crew.'],
  ['Then this becomes a much longer day.', 'Then we find out how good the new shields are.', 'Then we give them a reason to remember this system.'],
];

// A boss scene's talk: {boss} is its name, {n} the number of ships.
export const TALK_BOSS = [
  ['The {boss} is awake. All ships, form up on me.', 'There it is: the {boss}, right where the scans said.', '{boss} ahead. Bigger than in the reports.'],
  ['{n} ships against that? Bold.', 'Weapons hot. Where do we hit it?', 'It has seen us. No way back now.'],
  ['Lances on its core, darts on the arms, wards in front.', 'Keep moving. It lashes at anything that sits still.', 'Spread out and hit it from every side.'],
  ['Shields are holding. Barely.', 'One of ours is down. It will be back.', 'It is slowing down. Keep firing!'],
  ['Then we finish it before it calls its family.', 'Everything we have, now!', 'Once it falls, the treasure is ours.'],
  ['For the crew!', 'Make every shot count.', 'This is what we came for.'],
];

// A core scene's talk: two fleets come in from both sides, the vault wakes, they turn on it together.
export const TALK_CORE = [
  ['Their fleet is coming in from the other side.', 'Two fleets, one core. This will get ugly.', 'There they are, right across from us.'],
  ['Hold fire. Something is moving in the core.', 'Wait. The vault is waking.', 'Look at the core. The plates are opening.'],
  ['Forget them. Turn on the vault!', 'Truce! Every ship, on the vault!', 'They are turning on it too. So do we.'],
  ['It fires from the gaps between the plates. Stay out of the lines.', 'Hit the white core when the plates swing out.', 'If it stays awake, it breaks the core and the next sector.'],
  ['Their lances are hitting it too. Good.', 'Keep the ward up front, between us and the plates.', 'Darts on the plates, lances on the core.'],
  ['Bring it down.', 'Everyone fires at once!', 'For the galaxy.'],
];

// A story's beats (seconds from its start; the page plays them) and its talk, each line at
// its moment (Phex: "first coming in, facing each other, boss appearing. turning on the boss.
// fighting it. running away", "a bit of a talking inbetween", "some ships getting blasted").
export const STORY_BEATS = Object.freeze({ standoff: 6, appear: 10, turn: 13, fight: 15.4, flee: 35, gone: 42, end: 46 });
export const STORY_BLASTS = [18, 20.5, 23, 25.5, 28, 31]; // when the vault gets one more ship (Phex: "blast a few more ships")
export const TALK_STORY = [
  [1, ['There they are. Hold the line.', 'Their whole fleet, coming straight at us.', 'Eight ships on the other side. Steady.']],
  [4, ['We see you. Turn back, this sector is ours.', 'Not one step closer.', 'Weapons ready. Nobody fires first.']],
  [7.5, ['Ours? Since when?', 'Make us.', 'You fire, we fire. Your choice.']],
  [10.5, ['Wait. What is that, between us?', 'Something is waking up in the middle.', 'The vault. It is opening!']],
  [12, ['It is aiming at both of us.', 'That is no friend of yours either.', 'It does not care whose colours we wear.']],
  [13.5, ['Truce, for now. Turn on it!', 'All ships, about face. Target the vault!', 'Together, then. Fire!']],
  [17, ['Darts on the plates, lances on the core.', 'Their lances are hitting it too. Good.', 'Keep the ward up front.']],
  [22, ['We lost a frigate!', 'A frigate down! Close the gap.', 'One of ours is gone.']],
  [27, ['We lost one too.', 'A frigate of ours, gone too.', 'It is picking us off one by one.']],
  [32, ['Our destroyer is gone. It is too strong.', 'It took our lance!', 'We lost a destroyer. We cannot hold this.']],
  [35.2, ['Fall back! Everyone out!', 'Retreat, all ships, now!', 'Break off! Run!']],
  [39, ['Next time we bring more.', 'Until next time, rival.', 'It will still be here. So will we.']],
];

// Which ships of a scene fly in their full model: at most max different ones, the nearest first
// (without a depth: in their order). has(id): there is a full model.
export function nearestFull(flights, has, max) {
  const near = [...flights].sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0)).map((f) => f.ship);
  return new Set([...new Set(near)].filter(has).slice(0, max));
}

const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

export function makeScene({ seed = 1, cast, ships, left, right, count, mode = 'flyby', bosses = [], boss: bossId, teams = [], fleet = [], parade = null } = {}) {
  const r = rng(seed);
  const people = [...cast];
  const L = left ?? pick(r, people);
  const others = people.filter((id) => id !== L);
  const R = right ?? (others.length ? pick(r, others) : L);
  const story = mode === 'story', core = mode === 'core' || story, boss = mode === 'boss' || core;
  const n = parade?.length || (count ?? (core ? fleet.length * 2 : boss ? 3 + Math.floor(r() * 2) : 3 + Math.floor(r() * 4))); // 3 to 6 flying past, 3 or 4 round a monster, one a team round the vault
  const flights = [];
  for (let i = 0; i < n; i++) {
    flights.push(core ? {
      ship: fleet[i % fleet.length],
      team: i < fleet.length ? 0 : 1, // the first half comes in from the left, the second from the right
      slot: i % fleet.length, // its place in its side's formation
      wobble: r(),
    } : boss ? {
      ship: pick(r, ships),
      at: (i + r() * 0.5) / n, // spread round the boss
      radius: r(),
      height: r(),
      speed: r(),
      dir: r() < 0.5 ? 1 : -1,
    } : parade ? { // a parade (promo): these ships in this order, one after the other the same way, low to high
      ship: parade[i],
      dir: 1,
      depth: 0.08 + 0.12 * (i % 2),
      height: n > 1 ? 0.12 + 0.76 * (i / (n - 1)) : 0.5,
      speed: 0.45,
      at: 0.1 - i * 0.07, // the first just coming in, each a little behind the one before
      bank: (i % 2 ? 0.4 : -0.4),
    } : {
      ship: pick(r, ships),
      dir: r() < 0.5 ? 1 : -1,
      depth: r(), // 0 near, 1 far
      height: (i + 0.2 + r() * 0.6) / n, // spread over the sky, one band each
      speed: r(),
      at: r(), // how far along its way it starts
      bank: r() * 2 - 1,
    });
  }
  const B = core ? { id: 'vault', name: 'The vault' } : boss ? (bosses.find((x) => x.id === bossId) ?? pick(r, bosses)) : null;
  const first = r() < 0.5 ? 'left' : 'right', second = first === 'left' ? 'right' : 'left';
  if (story) { // the lines at their moments; who is blasted: two frigates and a destroyer a side, so that each "we lost" comes after its side's loss
    // (the left frame speaks for the fleet from the left, team 0)
    const lines = TALK_STORY.map(([at, turn], i) => ({ side: i % 2 ? second : first, text: pick(r, turn), at }));
    const teamOf = (i) => (lines[i].side === 'left' ? 0 : 1);
    const taken = new Set();
    const of = (team, slots) => { const free = slots.filter((sl) => !taken.has(`${team}/${sl}`)), slot = free[Math.floor(r() * free.length)]; taken.add(`${team}/${slot}`); return flights.findIndex((f) => f.team === team && f.slot === slot); };
    const X = teamOf(7), Y = teamOf(8), DARTS = [3, 4, 5, 6, 7], LANCES = [1, 2];
    const blasts = [[X, DARTS], [Y, DARTS], [Y, DARTS], [X, DARTS], [Y, LANCES], [X, LANCES]].map(([team, slots], k) => ({ flight: of(team, slots), at: STORY_BLASTS[k] }));
    const a = pick(r, teams), b = pick(r, teams.filter((t) => t !== a));
    return { seed, mode: 'story', left: L, right: R, ships: flights, lines, teams: [a, b ?? a], boss: { id: 'vault', name: 'The vault', x: 0.5, y: 0.4 + r() * 0.2 }, story: { beats: STORY_BEATS, blasts } };
  }
  const lines = (core ? TALK_CORE : boss ? TALK_BOSS : TALK).map((turn, i) => ({ side: i % 2 ? second : first, text: pick(r, turn).replace('{n}', String(n)).replace('{boss}', B?.name ?? '') }));
  const out = { seed, mode: core ? 'core' : boss ? 'boss' : 'flyby', left: L, right: R, ships: flights, lines };
  if (B) out.boss = { id: B.id, name: B.name, x: core ? 0.5 : 0.3 + r() * 0.4, y: 0.4 + r() * 0.2 };
  if (core) { const a = pick(r, teams), b = pick(r, teams.filter((t) => t !== a)); out.teams = [a, b ?? a]; }
  return out;
}
