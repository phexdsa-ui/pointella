// The story mode's scene generator, first draft (docs/story-scene.md): from a
// seed, a scene of two people talking, one framed at the bottom left and one
// at the bottom right, with ships flying past behind them. Data only: the
// page games/scene.html draws it.
//   makeScene({ seed, cast, ships, left, right, count, mode, bosses, boss })
//     cast   ids to pick the two people from (src/chars/cast/rigged.js)
//     ships  ids to pick the flying ships from (src/ships/ships.js)
//     left, right, count   fix a person or the number of ships
//     mode   'flyby' (ships flying past) or 'boss' (the ships fight a boss)
//     bosses [{ id, name }] to pick the boss from (Last Man Standing's monsters); boss fixes one
//   returns { seed, mode, left, right, ships: [flight], lines: [{ side, text }] } and, in a
//   boss scene, boss: { id, name, x, y }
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

const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

export function makeScene({ seed = 1, cast, ships, left, right, count, mode = 'flyby', bosses = [], boss: bossId } = {}) {
  const r = rng(seed);
  const people = [...cast];
  const L = left ?? pick(r, people);
  const others = people.filter((id) => id !== L);
  const R = right ?? (others.length ? pick(r, others) : L);
  const boss = mode === 'boss';
  const n = count ?? (boss ? 3 + Math.floor(r() * 2) : 3 + Math.floor(r() * 4)); // 3 to 6 flying past, 3 or 4 round a boss
  const flights = [];
  for (let i = 0; i < n; i++) {
    flights.push(boss ? {
      ship: pick(r, ships),
      at: (i + r() * 0.5) / n, // spread round the boss
      radius: r(),
      height: r(),
      speed: r(),
      dir: r() < 0.5 ? 1 : -1,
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
  const B = boss ? (bosses.find((x) => x.id === bossId) ?? pick(r, bosses)) : null;
  const first = r() < 0.5 ? 'left' : 'right', second = first === 'left' ? 'right' : 'left';
  const lines = (boss ? TALK_BOSS : TALK).map((turn, i) => ({ side: i % 2 ? second : first, text: pick(r, turn).replace('{n}', String(n)).replace('{boss}', B?.name ?? '') }));
  const out = { seed, mode: boss ? 'boss' : 'flyby', left: L, right: R, ships: flights, lines };
  if (B) out.boss = { id: B.id, name: B.name, x: 0.3 + r() * 0.4, y: 0.4 + r() * 0.2 };
  return out;
}
