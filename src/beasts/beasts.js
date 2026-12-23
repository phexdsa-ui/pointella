// The living ones of Last Man Standing's space (docs/beasts.md): its six monsters and the space whales, one entry each.
// The page (games/beasts.html), the map (games/lms/ship-art.js) and the tests read this list.
// Adding one: its folder models/<id>/ (README.md, source/picture.jpg, its two models), an entry here, its light version
// (tools/model-kit/game.mjs), and what it does in the game.
//   icon     its key's icon (docs/icons.md)
//   about    one short line under its name in Play all
//   monster  the game's name for it (MONSTERS in games/lms/rules.js); none: a whale
//   model, lines, turn    as for a ship (src/ships/ships.js)
//   bend     how it moves (movedGLSL): 1 a snake, side to side; 2 a whale, tail up and down, fins beating; 3 arms or legs
//            all round, swaying; 4 it breathes;
//            5 it stands: its feet stay where they are (FEET), its body bobs, now and then one foot taps
//   by       how much, in shares of half its length; speed: radians a second
export const BEASTS = {
  kraken: { title: 'Kraken', monster: 'kraken', icon: 'monster', about: 'Eight arms lash at the ships round it', bend: 3, by: 0.3, speed: 1.6 },
  maw: { title: 'Void maw', monster: 'maw', icon: 'monster', about: 'Pulls fleets into its jaws', bend: 4, by: 0.05, speed: 2.6 },
  wyrm: { title: 'Star wyrm', monster: 'wyrm', icon: 'monster', about: 'Coils round its hoard and breathes sparks', bend: 3, by: 0.14, speed: 1.8 },
  hive: { title: 'Hive queen', monster: 'hive', icon: 'monster', about: 'Sends her swarm at whoever comes', bend: 4, by: 0.03, speed: 3 },
  spider: { title: 'Crystal spider', monster: 'spider', icon: 'monster', about: 'Crystal legs, webs and venom', bend: 5, by: 0.05, speed: 1.6 },
  watcher: { title: 'Watcher', monster: 'watcher', icon: 'monster', about: 'Eyes all round, and a beam', bend: 3, by: 0.22, speed: 1.5 },
  'whale-calf': { title: 'Whale calf', icon: 'whale', about: 'Swims beside its mother', bend: 2, by: 0.16, speed: 2.6 },
  whale: { title: 'Space whale', icon: 'whale', about: 'Peaceful, swims round every sun', bend: 2, by: 0.12, speed: 1.5 },
  'whale-elder': { title: 'Elder whale', icon: 'whale', about: 'Ancient, seen in some systems', bend: 2, by: 0.09, speed: 1 },
};
for (const [id, b] of Object.entries(BEASTS)) Object.assign(b, { model: `${id}.glb`, lines: `${id}-low.glb`, turn: 0, angle: 0.7, minLen: 1.2 });

// Where a beast's files are, from a page one folder deep (games/, tests/).
export const beastFiles = (id, base = '../') => {
  const m = `${base}src/beasts/models/${id}`;
  return { model: `${m}/${BEASTS[id].model}`, lines: `${m}/${BEASTS[id].lines}` };
};

// Where the crystal spider's feet are (as p below), and when one taps: its phase goes on by TAP between two taps, the foot is
// in the air for the first UP of that.
export const FEET = Object.freeze([[0.41, -0.5, -0.73], [0.6, -0.49, 0.33], [0.56, -0.46, 0.73], [0.04, -0.45, -0.92], [0.62, -0.41, -0.34], [-0.4, -0.38, -0.93], [-0.63, -0.37, 0.82], [0.1, -0.35, 0.94]]);
export const TAP = 4, UP = 0.22;
export const tapAt = (phase) => { const n = Math.floor(phase / TAP); return { foot: ((n * 3) % 8 + 8) % 8, f: phase / TAP - n }; };

// The movement, for a vertex shader: moved(p, bend) with p's nose to +x, up +y, right-hand side +z, half its length 1, and
// bend = (how, phase in radians, by).
export const movedGLSL = `
const vec3 FEET[8] = vec3[8](${FEET.map((p) => `vec3(${p.map((v) => v.toFixed(2)).join(', ')})`).join(', ')});
vec3 moved(vec3 p, vec3 bend) {
  float s = (1.0 - p.x) * 0.5, t = bend.y, a = bend.z;   // s: 0 at the nose, 1 at the tail
  if (bend.x == 1.0) p.z += sin(s * 7.0 - t) * a * (0.25 + 0.75 * s);
  else if (bend.x == 2.0) p.y += a * (sin(s * 3.2 - t) * s * s * 1.6 + sin(0.8 - t) * max(0.0, abs(p.z) - 0.2) * 0.9);
  else if (bend.x == 3.0) {
    float r = length(p.xz), g = atan(p.z, p.x), far = smoothstep(0.3, 1.0, r), w = sin(t + g * 3.0 - r * 3.5) * a * far, c = cos(w), n = sin(w);
    p = vec3(p.x * c - p.z * n, p.y + sin(t * 0.8 + g * 2.0 - r * 2.0) * a * 0.5 * far, p.x * n + p.z * c);
  } else if (bend.x == 4.0) p *= 1.0 + a * sin(t - s * 3.0);
  else if (bend.x == 5.0) {
    float up = smoothstep(-0.36, 0.1, p.y), n = floor(t / ${TAP.toFixed(1)}), f = t / ${TAP.toFixed(1)} - n; vec3 k = FEET[int(mod(n * 3.0, 8.0))];
    if (f < ${UP.toFixed(2)}) p.y += sin(f / ${UP.toFixed(2)} * 3.1416) * 0.16 * smoothstep(0.42, 0.05, distance(p.xz, k.xz));
    p += up * a * vec3(sin(t * 0.6) * 0.8, sin(t) * 0.9, cos(t * 0.45));
  }
  return p;
}`;
