// Last Man Standing: a Wing's hall as a recipe (docs/lms/wings.md, step 2). Phex: "optional artifical
// systems in the safe area which are constructed show models of the clans power and achievements";
// "i want variance. customization". No DOM here: the server checks recipes with the same code (step 3).
//
// A recipe: { heart, frame, works: [kind], trophies: [kind], a, b, metal, lights, dust, nebula }
//   HEARTS, FRAMES, WORKS, TROPHIES, PAINT, METALS, LIGHTS, DUSTS, NEBULAS   the choices
//   PRESETS                       six starting halls (choice: Forge, Garden, Choir, Horizon, Clockwork, Bastion)
//   worksMax(tier), trophyMax(tier)   how many works and trophies stand on a hall of that tier
//   locked(kind, level)           the Wing level a heart or work needs, 0 when free
//   cleanRecipe(r, { tier, level, earned, owned })   a recipe that is allowed: unknown parts back to the first,
//                                 too many works or trophies cut, locked ones, unearned trophies and treasure
//                                 pieces not owned (owned: Wing look ids, treasure.js) out
//   rollRecipe(seed)              a whole new hall from a number (↻)
//   costOf(built, next)           what building next over built costs: { ore, s } (paint, sky, trophies free)
//   packRecipe(r) / unpackRecipe(s)   a few dozen characters, the way the server keeps it

export const HEARTS = ['forge', 'cage', 'binary', 'hole', 'crystal', 'clock', 'eye', 'maw', 'abyss'];
export const FRAMES = ['rings', 'gyro', 'spiral', 'column', 'lattice'];
export const WORKS = ['ringworld', 'swarm', 'yard', 'dish', 'spire', 'garden', 'statue', 'arch', 'archive', 'forge'];
export const TROPHIES = ['banner', 'wreck', 'shard', 'vault'];
export const PAINT = ['sky', 'mint', 'amber', 'coral', 'rose', 'lilac', 'peri', 'ink', 'gold'];
export const METALS = ['steel', 'hull', 'gold', 'dark'];
export const LIGHTS = ['steady', 'pulse', 'sweep', 'blink'];
export const DUSTS = ['none', 'embers', 'snow', 'motes', 'sparks', 'comets', 'scales', 'drones', 'shards'];
// pieces only a treasure gives (treasure.js: Wing looks); the editor shows them once you own them
export const TREASURE_PIECE = Object.freeze({ eye: 'heart-eye', maw: 'heart-maw', abyss: 'heart-abyss', scales: 'dust-scales', drones: 'dust-drones', shards: 'dust-shards' });
export const ownsPiece = (kind, owned = []) => !TREASURE_PIECE[kind] || owned.includes(TREASURE_PIECE[kind]);
export const NEBULAS = ['none', 'sky', 'mint', 'amber', 'coral', 'rose', 'lilac', 'peri'];

// what each piece costs in ore and build seconds (choice while building; paid from the Wing bank in step 3)
export const COST = {
  heart: { ore: 1500, s: 4 * 3600 }, frame: { ore: 1000, s: 3 * 3600 },
  work: { ringworld: 600, swarm: 900, yard: 400, dish: 300, spire: 200, garden: 500, statue: 800, arch: 700, archive: 400, forge: 500 },
  workS: 3600,
};
// the Wing level a piece needs (the plan: "a few unlock by Wing level (swarm lv 7)"; hole and clock: choice)
const LOCK = { swarm: 7, hole: 5, clock: 3 };
export const locked = (kind, level = 1) => ((LOCK[kind] ?? 0) > level ? LOCK[kind] : 0);
export const worksMax = (tier) => [0, 2, 4, 7, 10][Math.max(0, Math.min(4, tier | 0))];
export const trophyMax = (tier) => [0, 1, 2, 4, 6][Math.max(0, Math.min(4, tier | 0))];   // choice

export const PRESETS = Object.freeze({
  forge: { heart: 'forge', frame: 'rings', works: ['yard', 'forge', 'spire', 'statue', 'forge', 'yard', 'dish', 'spire', 'archive', 'yard'], a: 'coral', b: 'amber', metal: 'steel', lights: 'pulse', dust: 'embers', nebula: 'coral' },
  garden: { heart: 'binary', frame: 'spiral', works: ['garden', 'garden', 'arch', 'ringworld', 'garden', 'dish', 'spire', 'garden', 'arch', 'archive'], a: 'mint', b: 'sky', metal: 'steel', lights: 'steady', dust: 'motes', nebula: 'mint' },
  choir: { heart: 'crystal', frame: 'column', works: ['spire', 'spire', 'arch', 'archive', 'spire', 'spire', 'dish', 'arch', 'spire', 'archive'], a: 'lilac', b: 'ink', metal: 'hull', lights: 'sweep', dust: 'snow', nebula: 'lilac' },
  horizon: { heart: 'hole', frame: 'gyro', works: ['ringworld', 'statue', 'dish', 'arch', 'ringworld', 'swarm', 'statue', 'yard', 'archive', 'spire'], a: 'rose', b: 'peri', metal: 'dark', lights: 'blink', dust: 'sparks', nebula: 'rose' },
  clockwork: { heart: 'clock', frame: 'lattice', works: ['archive', 'forge', 'archive', 'dish', 'archive', 'forge', 'spire', 'archive', 'dish', 'forge'], a: 'amber', b: 'gold', metal: 'gold', lights: 'blink', dust: 'motes', nebula: 'amber' },
  bastion: { heart: 'cage', frame: 'rings', works: ['statue', 'archive', 'spire', 'statue', 'yard', 'forge', 'statue', 'spire', 'archive', 'yard'], a: 'sky', b: 'mint', metal: 'hull', lights: 'steady', dust: 'comets', nebula: 'peri' },
});
export const PRESET_IDS = Object.keys(PRESETS);

const pick = (list, v) => (list.includes(v) ? v : list[0]);
export function cleanRecipe(r = {}, { tier = 1, level = 1, earned = [], owned = [] } = {}) {
  let heart = pick(HEARTS, r.heart); if (locked(heart, level) || !ownsPiece(heart, owned)) heart = HEARTS.find((h) => !locked(h, level));
  const works = (Array.isArray(r.works) ? r.works : []).filter((w) => WORKS.includes(w) && !locked(w, level)).slice(0, worksMax(tier));
  const left = [...earned], trophies = [];
  for (const t of Array.isArray(r.trophies) ? r.trophies : []) { const i = left.indexOf(t); if (i < 0 || trophies.length >= trophyMax(tier)) continue; left.splice(i, 1); trophies.push(t); }
  return { heart, frame: pick(FRAMES, r.frame), works, trophies, a: pick(PAINT, r.a), b: pick(PAINT, r.b ?? 'mint'), metal: pick(METALS, r.metal), lights: pick(LIGHTS, r.lights), dust: ownsPiece(r.dust, owned) ? pick(DUSTS, r.dust) : 'none', nebula: pick(NEBULAS, r.nebula) };
}

// a small seeded random (not the rules' g.rand: this is only a look)
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function rollRecipe(seed, { tier = 4, level = 10, earned = [] } = {}) {
  const r = rng(seed * 2654435761), of = (l) => l[Math.floor(r() * l.length)];
  const a = of(PAINT); let b = of(PAINT); if (b === a) b = PAINT[(PAINT.indexOf(a) + 3) % PAINT.length];
  const works = []; for (let i = 0; i < 10; i++) works.push(of(WORKS));
  const plain = (l) => l.filter((k) => !TREASURE_PIECE[k]);
  return cleanRecipe({ heart: of(plain(HEARTS)), frame: of(FRAMES), works, trophies: [...earned], a, b, metal: of(METALS), lights: of(LIGHTS), dust: of(plain(DUSTS).slice(1)), nebula: of(NEBULAS) }, { tier, level, earned });
}

export function costOf(built, next) {
  let ore = 0, s = 0;
  if (!built || built.heart !== next.heart) { ore += COST.heart.ore; s = Math.max(s, COST.heart.s); }
  if (!built || built.frame !== next.frame) { ore += COST.frame.ore; s = Math.max(s, COST.frame.s); }
  const had = [...(built?.works ?? [])];
  let newWorks = 0;
  for (const w of next.works) { const i = had.indexOf(w); if (i >= 0) { had.splice(i, 1); continue; } ore += COST.work[w]; newWorks++; }
  if (newWorks) s = Math.max(s, COST.workS * newWorks);
  return { ore, s };
}

// packed: heart, frame, a, b, metal, lights, dust, nebula as one letter each, then works and trophies
const AB = 'abcdefghijklmnopqrstuvwxyz';
const ORDER = [['heart', HEARTS], ['frame', FRAMES], ['a', PAINT], ['b', PAINT], ['metal', METALS], ['lights', LIGHTS], ['dust', DUSTS], ['nebula', NEBULAS]];
export function packRecipe(r) {
  return ORDER.map(([k, l]) => AB[Math.max(0, l.indexOf(r[k]))]).join('') + '.' + r.works.map((w) => AB[WORKS.indexOf(w)]).join('') + '.' + r.trophies.map((t) => AB[TROPHIES.indexOf(t)]).join('');
}
export function unpackRecipe(s) {
  const [head = '', w = '', t = ''] = String(s).split('.'), r = {};
  ORDER.forEach(([k, l], i) => { r[k] = l[AB.indexOf(head[i])]; });
  r.works = [...w].map((c) => WORKS[AB.indexOf(c)]).filter(Boolean);
  r.trophies = [...t].map((c) => TROPHIES[AB.indexOf(c)]).filter(Boolean);
  return r;
}

// where a hall stands in its system (hall-site.js draws it there): beside the sun, between it and the one big planet
// of a lonely system (choice); a mothership this near is at its heart, where treasures are analysed (step 3a, 4b)
export const hallSpot = (g) => ({ x: g.sys.R * 0.3, y: -g.sys.R * 0.12, r: 420 * g.sys.k });
export const nearHall = (g, x, y) => { const s = hallSpot(g); return Math.hypot(x - s.x, y - s.y) <= s.r * 1.6; };
