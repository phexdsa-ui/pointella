// Last Man Standing: Dot Coins and the three kinds of points, your badges and your power (docs/lms/profile.md). Chill only. No drawing,
// no page: the rules count, so every phone and the server agree, and it all goes along with you like your bank (travel.js carryOf).
// Phex: mission and exploration points begin at 24, fill up to 48, one comes back every 60 minutes; team points "awarded based on the
// event day"; Dot Coins "earnable from treasures or by Ivans sales".
//
//   freshPoints()          { coins, mp, ep, tp, mpIn, epIn }   mpIn, epIn: seconds until the next one comes
//   passPoints(pts, s)     s seconds go by: what comes back (48 and more: none)
//   cleanPoints(o) / cleanDeeds(o) / cleanShow(list, deeds)    from the network or a copy, rebuilt
//   deedsOf(e)             what an event of the game counts for: [[pid, deed, n]]
//   badgeOf(id, deeds)     { id, level, n, next, k }   next: what the next level needs (null at the top), k: 0..1 of the way there
//   powerOf({ ships, level, built })   { ships, level, built, total }
//   installPoints(g)       g.grant(pid, kind, n): gives (n > 0) or takes (n < 0), the server's command, never a phone's; taking more than
//                          there is changes nothing. g.showBadges(pid, ids): up to three badges the others see
import { t as txt } from '../../ui/text.js';

export const KINDS = Object.freeze(['coins', 'mp', 'ep', 'tp']);
export const BACK = Object.freeze({ start: 24, full: 48, every: 3600 });
const TIMED = Object.freeze(['mp', 'ep']), MAX = 1e9;
export const COINS = Object.freeze({ common: 10, rare: 25, epic: 60, legend: 150, junk: 0 });   // for opening a treasure (choice). Junk: Ivan sells it (docs/lms/market.md)

export const freshPoints = () => ({ coins: 0, mp: BACK.start, ep: BACK.start, tp: 0, mpIn: BACK.every, epIn: BACK.every });
export function passPoints(q, s, mpK = 1, epK = 1) {   // mpK, epK: how much faster they come back (gear)
  for (const k of TIMED) {
    const at = `${k}In`; if (q[k] >= BACK.full) { q[at] = BACK.every; continue; }
    q[at] -= s * (k === 'mp' ? mpK : epK);
    if (q[at] > 0) continue;
    const n = Math.min(BACK.full - q[k], 1 + Math.floor(-q[at] / BACK.every)); q[k] += n;
    q[at] = q[k] >= BACK.full ? BACK.every : q[at] + n * BACK.every;
  }
  return q;
}
const whole = (v, top = MAX) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), top) : 0);
export function cleanPoints(o) {
  if (!o || typeof o !== 'object') return freshPoints();
  const left = (v) => (typeof v === 'number' && v > 0 && v <= BACK.every ? v : BACK.every);
  return { coins: whole(o.coins), mp: whole(o.mp), ep: whole(o.ep), tp: whole(o.tp), mpIn: left(o.mpIn), epIn: left(o.epIn) };
}

// The badges (names, icons and steps are choices). steps: what each level needs; a longer list later gives more levels.
export const BADGES = Object.freeze({
  hunter: { icon: 'monster', name: txt('Monster hunter'), about: txt('Monsters beaten'), steps: [3, 15, 60, 200, 600] },
  pirates: { icon: 'pirates', name: txt('Pirate bane'), about: txt('Pirates shot down'), steps: [10, 60, 250, 1000, 3000] },
  ace: { icon: 'attack', name: txt('Ace'), about: txt('Ships beaten in fights with players'), steps: [50, 400, 2000, 8000, 25000] },
  giants: { icon: 'breaker', name: txt('Giant slayer'), about: txt('Motherships beaten'), steps: [1, 5, 20, 60, 200] },
  miner: { icon: 'ore', name: txt('Miner'), about: txt('Resources brought home'), steps: [1000, 10000, 50000, 200000, 800000] },
  finder: { icon: 'treasure', name: txt('Treasure finder'), about: txt('Treasures opened'), steps: [3, 15, 60, 200, 500] },
  builder: { icon: 'built', name: txt('Builder'), about: txt('Structures built or raised a level'), steps: [3, 15, 50, 150, 400] },
  restorer: { icon: 'repair', name: txt('Restorer'), about: txt('Ancient ruins repaired'), steps: [1, 4, 12, 40, 100] },
  traveller: { icon: 'jump', name: txt('Traveller'), about: txt('Jumps to another system'), steps: [5, 30, 120, 400, 1200] },
  pathfinder: { icon: 'galaxy', name: txt('Pathfinder'), about: txt('Systems discovered for your team'), steps: [1, 5, 20, 60, 150] },
  leader: { icon: 'leader', name: txt('Rally leader'), about: txt('Rallies led into a fight'), steps: [1, 5, 25, 80, 250] },
});
export const BADGE_IDS = Object.freeze(Object.keys(BADGES)), SHOWN = 3;
export function deedsOf(e) {
  switch (e.type) {
    case 'monsterDown': return (e.who ?? []).map((pid) => [pid, 'hunter', 1]);
    case 'pirateDown': return [[e.pid, 'pirates', 1]];
    case 'kill': return [[e.pid, 'ace', e.ships]];
    case 'msDown': return [[e.by, 'giants', 1]];
    case 'unload': return [[e.pid, 'miner', e.n]];
    case 'built': case 'upgraded': return [[e.pid, 'builder', 1]];
    case 'repaired': return [[e.pid, 'restorer', 1]];
    case 'rallyStart': return e.players > 1 ? [[e.by, 'leader', 1]] : [];
    default: return [];
  }
}
export function addDeed(p, id, n) { if (p.deeds && n > 0) p.deeds[id] = Math.min(MAX, (p.deeds[id] ?? 0) + n); }
export function cleanDeeds(o) { const out = {}; if (o && typeof o === 'object') for (const id of BADGE_IDS) { const n = whole(o[id]); if (n) out[id] = n; } return out; }
export function badgeOf(id, deeds) {
  const S = BADGES[id].steps, n = Math.floor(deeds?.[id] ?? 0); let level = 0; while (level < S.length && n >= S[level]) level++;
  const next = S[level] ?? null, from = level ? S[level - 1] : 0;
  return { id, level, n, next, k: next === null ? 1 : (n - from) / (next - from) };
}
export const cleanShow = (list, deeds) => (Array.isArray(list) ? [...new Set(list)].filter((id) => BADGE_IDS.includes(id) && badgeOf(id, deeds).level > 0).slice(0, SHOWN) : []);

// Power: one number to compare before a fight (Phex: "a level and a power indicator"). What counts how much is a choice; gear: what is fitted, by its points and its level (staff.js gearPower).
export const POWER = Object.freeze({ level: 200, built: 60 });
export function powerOf({ ships = 0, level = 1, built = 0, gear = 0 }) {
  const a = { ships: Math.floor(ships), level: level * POWER.level, built: built * POWER.built, gear: Math.floor(gear) };
  return { ...a, total: a.ships + a.level + a.built + a.gear };
}

export function installPoints(g) {
  g.grant = (pid, kind, n, key = 'wyrm') => {   // kind 'treasure': key says whose (treasure.js), like one a monster leaves
    const p = g.P(pid); n = Math.trunc(n);
    if (kind === 'treasure') { if (!p?.pts || p.away || !(n > 0)) return { ok: false, why: '?' }; p.treasures += n; p.found = { ...p.found, [key]: (p.found[key] ?? 0) + n }; return { ok: true, n: p.treasures }; }
    if (!p?.pts || p.away || !KINDS.includes(kind) || !n) return { ok: false, why: '?' };
    if (p.pts[kind] + n < 0) return { ok: false, why: txt('You have only {n}', { n: p.pts[kind] }) };
    p.pts[kind] = Math.min(MAX, p.pts[kind] + n);
    return { ok: true, n: p.pts[kind] };
  };
  g.showBadges = (pid, ids) => {
    const p = g.P(pid); if (!p?.deeds || p.away) return { ok: false, why: txt('not here') };
    p.show = cleanShow(ids, p.deeds); return { ok: true };
  };
}
