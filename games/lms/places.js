// Last Man Standing: where something is, in numbers people can say, type and tap (docs/lms/coordinates.md).
// Phex: "Systems need numbers based on sectors / can be alphanumeric. Long name posts (Name + number) where there is place."
// No page and no drawing in here: ui.js, chat.js, galaxy-view.js and the tests use it.
//
//   sectorCodes(gal)          every system's sector number, by id: ['C00', 'M01', ...]
//   xyText(x, y)              a spot in a system: '512:488'; the map's middle is 500:500, one step is 100 map units
//   shortText(p)              'C25 512:488'          p = { code, name, x, y }; what is missing is left out
//   longText(p)               'Solcae C25 · 512:488'
//   findPlaces(text, codes)   the places written in a text: [{ i, len, sys, code, x, y }]
//                             codes: sectorCodes() in the galaxy, null elsewhere (then only the numbers count);
//                             sys is null when only the numbers were given: the system you are in; x and y are null
//                             when only a system was given
//   createKept(key)           the places this phone keeps: { list, full, has, add, drop, name }

export const MID = 500, STEP = 100;
export const KEEP_MAX = 30, KEEP_NAME = 20;
export const LETTER = 'MRAL';   // the teams: Mint, Rose, Amber, Lilac

const pad = (n) => String(n).padStart(2, '0');

export function sectorCodes(gal) {
  const codes = new Array(gal.systems.length);
  const steps = (from) => {   // lanes from one system to every other
    const d = new Map([[from, 0]]), q = [from];
    for (let i = 0; i < q.length; i++) for (const n of gal.near[q[i]]) if (!d.has(n)) { d.set(n, d.get(q[i]) + 1); q.push(n); }
    return d;
  };
  // the nearest by lanes gets the lowest number; as near as each other: by id, so every page counts the same
  const count = (ids, from, sector) => {
    const d = steps(from);
    [...ids].sort((a, b) => (d.get(a) ?? 1e9) - (d.get(b) ?? 1e9) || a - b).forEach((id, i) => { codes[id] = sector + pad(i + 1); });
  };
  const heart = gal.systems.find((s) => s.heart).id;
  codes[heart] = 'C00';
  count(gal.systems.filter((s) => s.zone === 'core' && s.id !== heart).map((s) => s.id), heart, 'C');
  gal.homes.forEach((home, k) => {
    const L = LETTER[k];
    count(gal.islands[k].ids, home, L);
    count(gal.islands[k].wild, home, `${L}W`);
    count(gal.fronts[k], home, L + LETTER[(k + 1) % LETTER.length]);
    codes[gal.aeries[k]] = `${L}00`;
    codes[gal.owns[k]] = `${L}H00`;
    gal.halls[k].forEach((id, i) => { codes[id] = `${L}H${pad(i + 1)}`; });
  });
  (gal.fairs ?? []).forEach((ids, k) => ids.forEach((id, i) => { codes[id] = `F${'ARMS'[k]}${pad(i)}`; }));   // the fairs: Arena, Racing, Market, Stadium; 00 the hub
  return codes;
}

const grid = (v) => String(Math.max(0, Math.min(999, MID + Math.round(v / STEP)))).padStart(3, '0');
export const xyText = (x, y) => `${grid(x)}:${grid(y)}`;
const hasSpot = (p) => Number.isFinite(p.x) && Number.isFinite(p.y);
export const shortText = (p) => [p.code, hasSpot(p) && xyText(p.x, p.y)].filter(Boolean).join(' ');
export const longText = (p) => [[p.name, p.code].filter(Boolean).join(' '), hasSpot(p) && xyText(p.x, p.y)].filter(Boolean).join(' · ');

const PLACE = /(?:([A-Z]{1,2}\d{2})(?:[ ·,]{1,3}(\d{3}):(\d{3}))?|(\d{3}):(\d{3}))(?![\p{L}\p{N}:])/gu;
const JOINED = /[\p{L}\p{N}:]/u;
export function findPlaces(text, codes = null) {
  const out = [], ids = codes && new Map(codes.map((c, i) => [c, i]));
  for (const m of text.matchAll(PLACE)) {
    let i = m.index, len = m[0].length;
    if (i > 0 && JOINED.test(text[i - 1])) continue;   // the end of a longer word or number
    const gx = m[2] ?? m[4], gy = m[3] ?? m[5];
    const x = gx === undefined ? null : (gx - MID) * STEP, y = gy === undefined ? null : (gy - MID) * STEP;
    let sys = null;
    if (m[1]) {
      if (ids) { if (!ids.has(m[1])) continue; sys = ids.get(m[1]); }
      else if (x === null) continue;                    // no galaxy: a word like B12 is only a word
      else { const at = m[0].search(/\d{3}:/); i += at; len -= at; }
    }
    out.push({ i, len, sys, code: sys === null ? null : m[1], x, y });
  }
  return out;
}

// the places a phone keeps, the newest first
export function createKept(key, store = globalThis.localStorage) {
  let list = [];
  const ok = (p) => p && (p.sys === null || Number.isInteger(p.sys)) && hasSpot(p);
  const same = (a, b) => a.sys === b.sys && xyText(a.x, a.y) === xyText(b.x, b.y);
  try { const got = JSON.parse(store.getItem(key)); if (Array.isArray(got)) list = got.filter(ok).slice(0, KEEP_MAX).map((p) => ({ sys: p.sys, x: p.x, y: p.y, name: String(p.name ?? '').slice(0, KEEP_NAME) })); } catch { /* nothing kept, or private mode */ }
  const save = () => { try { store.setItem(key, JSON.stringify(list)); } catch { /* private mode: until the page closes */ } };
  return {
    get list() { return list; },
    has: (p) => list.some((q) => same(p, q)),
    add(p) { if (list.length >= KEEP_MAX || list.some((q) => same(p, q))) return false; list = [{ sys: p.sys, x: p.x, y: p.y, name: '' }, ...list]; save(); return true; },
    get full() { return list.length >= KEEP_MAX; },
    drop(p) { list = list.filter((q) => !same(p, q)); save(); },
    name(p, name) { const q = list.find((o) => same(p, o)); if (q) { q.name = String(name).trim().slice(0, KEEP_NAME); save(); } },
  };
}
