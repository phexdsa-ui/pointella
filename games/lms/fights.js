// Last Man Standing: the fights going on now (docs/lms/battles.md; Phex: "i want battles to be formed. fleets fighting
// need a clear battle center indicator which can be selected"). Read from the game, no DOM and no rule of its own: the
// marker on the map (view.js), its ring (fight-page.js) and the 3D view (fight-3d.js) share it.
//
//   fightsOf(g)            [{ key, kind, id, x, y, units, ms, m }]   kind 'battle' (fleets, or fleets at a mothership ms:
//                          a siege) or 'monster' (fleets at the monster m); units: the fleets in it
//   fightOf(g, key)        that one, or null when it is over
//   sidesOf(g, fight)      [{ team, ships, k }] by team, so nobody swaps places as ships fall, k its share; a monster's side has team -1 and its health as k
//   targetOf(fight)        what g.send takes to go there
//   headed(fight, f)       that fleet flies there now
//   freeFor(g, fight, fleets)   those that can be sent there: not in it, not on their way, not in another battle, not retreating
//   shotAt(g, fight, f)    whom fleet f shoots at, as the rules pick (rules.js fight()): { f } a fleet, { p } a mothership, { m } the
//                          monster, or null; f may be the mothership's player too: whom its guns shoot at
//   stillThere(g, was, team)   the fight `was` is over, but who team fights is still there: the monster alive, the enemy's mothership,
//                          or enemy fleets where the battle was. Then that place as a fight with nobody in it: { ...was, units: [], quiet:
//                          true, foes }; else null. targetOf, headed, freeFor and sidesOf take it like any other
//   nextAt(g, was)         the fight that goes on there now: the same monster or mothership, or a battle within RULES.battleR; or null
//   createRush(g, pid)     Speed join: .add(fight, ids) sends nothing itself, it speeds those fleets up as soon as they fly there
//                          (online the server's answer takes a moment); .tick() every frame
import { RULES, TYPES } from './rules.js';

const teamOf = (g, f) => g.P(f.owner).team;

export function fightsOf(g) {
  const at = new Map();
  for (const b of g.battles) at.set(`b${b.id}`, { key: `b${b.id}`, kind: 'battle', id: b.id, x: b.x, y: b.y, units: [], ms: b.ms != null ? g.P(b.ms) : null, m: null });
  for (const f of g.fleets) {
    if (f.ships <= 0) continue;
    if (f.battle) { at.get(`b${f.battle}`)?.units.push(f); continue; }
    if (f.state !== 'monster') continue;
    const key = `m${f.mon}`; let q = at.get(key);
    if (!q) { const m = g.M(f.mon); if (!m?.alive) continue; at.set(key, q = { key, kind: 'monster', id: m.id, x: m.x, y: m.y, units: [], ms: null, m }); }
    q.units.push(f);
  }
  return [...at.values()].filter((q) => q.units.length);
}
export const fightOf = (g, key) => fightsOf(g).find((q) => q.key === key) ?? null;

export function sidesOf(g, fight) {
  const n = new Map();
  if (fight.ms && !fight.ms.defeated) n.set(fight.ms.team, 0);
  for (const f of fight.quiet ? fight.foes : fight.units) n.set(teamOf(g, f), (n.get(teamOf(g, f)) ?? 0) + f.ships);
  const all = [...n.values()].reduce((a, b) => a + b, 0) || 1;
  const out = [...n].map(([team, ships]) => ({ team, ships, k: ships / all })).sort((a, b) => a.team - b.team);
  if (fight.m) out.push({ team: -1, ships: 0, k: Math.max(0, Math.min(1, fight.m.hp / g.monHp(fight.m.kind, fight.m))) });
  return out;
}

export const targetOf = (fight) => (fight.quiet && fight.kind === 'battle' ? (fight.ms ? { kind: 'ms', id: fight.ms.id } : { kind: 'fleet', id: fight.foes[0].id }) : fight.kind === 'monster' ? { kind: 'monster', id: fight.id } : { kind: 'battle', id: fight.id });
export const headed = (fight, f) => f.state === 'move' && !!f.order && (fight.kind === 'monster' ? f.order.kind === 'monster' && f.order.id === fight.id
  : (fight.quiet && f.order.kind === 'fleet' && fight.foes.some((q) => q.id === f.order.id)) || (f.order.kind === 'battle' && f.order.id === fight.id) || (f.order.kind === 'ms' && fight.ms?.id === f.order.id));
export const freeFor = (g, fight, fleets) => fleets.filter((f) => f.ships > 0 && !f.battle && f.retreat <= 0 && !headed(fight, f) && !fight.units.includes(f));

const by = (g, p, team) => p && !p.defeated && p.team !== team;
export function stillThere(g, was, team) {
  if (g.over) return null;
  if (was.kind === 'monster') { const m = g.M(was.id); return m?.alive ? { ...was, m, units: [], foes: [], quiet: true } : null; }
  const ms = was.ms && g.P(was.ms.id);
  if (ms) return by(g, ms, team) ? { ...was, ms, units: [], foes: [], quiet: true } : null;
  const foes = g.fleets.filter((f) => f.ships > 0 && f.state !== 'home' && f.retreat <= 0 && !f.battle && teamOf(g, f) !== team && !g.P(f.owner).away && Math.hypot(f.x - was.x, f.y - was.y) <= RULES.battleR).sort((a, b) => b.ships - a.ships || a.id - b.id);
  return foes.length ? { ...was, units: [], foes, quiet: true } : null;
}
export const nextAt = (g, was) => fightsOf(g).find((q) => (was.kind === 'monster' ? q.key === was.key : q.kind === 'battle' && (was.ms ? q.ms?.id === was.ms.id : !q.ms && Math.hypot(q.x - was.x, q.y - was.y) <= RULES.battleR))) ?? null;

export function shotAt(g, fight, f) {
  if (fight.m) return { m: fight.m };
  const gun = !!f.fleets, pid = gun ? f.id : f.owner, foes = fight.units.filter((u) => g.hostile(u.owner, pid)), full = (u) => u.ships / (g.size?.[u.type] ?? 1), most = (list) => list.reduce((a, c) => (full(c) > full(a) ? c : a));
  if (!foes.length) return !gun && fight.ms && !fight.ms.defeated && g.hostile(fight.ms.id, pid) ? { p: fight.ms } : null;
  const good = gun ? [] : foes.filter((u) => TYPES[f.type].beats === u.type);
  return { f: most(good.length ? good : foes) };
}

const RUSH_S = 6;   // seconds it waits for a fleet to be on its way
export function createRush(g, pid) {
  let list = [];
  return {
    get n() { return list.length; },
    add(fight, ids) { list = list.filter((q) => !ids.includes(q.id)); for (const id of ids) list.push({ id, fight, until: g.T + RUSH_S }); },
    tick() {
      if (!list.length) return 0;
      let n = 0;
      list = list.filter((q) => {
        const f = g.F(q.id);
        if (!f || g.T > q.until || g.T < f.boostReady) return false;
        if (!headed(q.fight, f)) return true;
        if (g.boost(pid, q.id).ok) n++;
        return false;
      });
      return n;
    },
  };
}
