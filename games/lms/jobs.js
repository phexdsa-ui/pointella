// Last Man Standing: missions for points (docs/lms/missions.md): monsters you call for mission points. Phex: "paying is right. i want people to
// pay in or join to help", "maybe we need also a daily elite and a weekly legendary mission". No DOM, no drawing; the same for the server and a
// phone without one. In the code such a mission is a job.
//
//   TIERS[tier]                { icon, cost (mission points), xp, n (treasures), key (what kind of treasure: null, the monster's), name }
//   offersOf(who, day, level)  a day's four: [{ id, tier, kind, lv }]      legendOf(who, week)   the week's one      weekOf(day)
//   titleOf(job)               its name                                    strengthOf(job)       { hp, dps }: times a monster's own in Chill
//   cleanJobs(list)            from a copy or the phone, rebuilt
//   WHY, dear(cost, have)      why one can't be had
//   jobsIn(g)                  the monsters called into this system, alive
//   installJobs(g, tools)      g.job(pid, { id, tier, kind, lv, hp }) calls it into this system, hp: what was left of it (0..1);
//                              g.jobOff(pid, id) takes it away when nobody fights it. Both are the server's commands, never a phone's
// A target's strength comes from its level alone, never from who takes part (Phex: "no. get your team organised").
import { t as txt } from '../../ui/text.js';

// all numbers here are choices. A monster beaten leaves its own treasure for everyone who fought it, as always; these come on top
export const TIERS = Object.freeze({
  simple: Object.freeze({ icon: 'monster', cost: 4, xp: 60, n: 1, key: null, name: txt('Simple') }),
  hard: Object.freeze({ icon: 'monster', cost: 8, xp: 120, n: 2, key: null, name: txt('Hard') }),
  elite: Object.freeze({ icon: 'monster', cost: 12, xp: 200, n: 1, key: 'epic', name: txt('Elite') }),
  legend: Object.freeze({ icon: 'crown', cost: 24, xp: 600, n: 1, key: 'legend', name: txt('Legendary') }),
});
// why not, for the server and the phone
export const WHY = Object.freeze({ over: txt('That mission is over'), paid: txt('You paid for it already'), start: txt('Start it first') });
export const dear = (cost, have) => txt('It takes {cost} mission points, you have {have}', { cost, have });
export const MOST_HERE = 6;   // called into one system at once
const BEASTS = Object.freeze(['kraken', 'maw', 'wyrm', 'hive', 'spider', 'watcher']);
const NAMES = Object.freeze({
  simple: { kraken: txt('Tangled in the belt'), maw: txt('A small appetite'), wyrm: txt('Wyrm with a crown'), hive: txt('The lost swarm'), spider: txt('Webs on the lane'), watcher: txt('Somebody is staring') },
  hard: { kraken: txt('Eight arms, one hoard'), maw: txt('Teeth in the dust'), wyrm: txt('Smoke without fire'), hive: txt('A nest too close'), spider: txt('Frost on the hull'), watcher: txt('It never blinks') },
  elite: { kraken: txt('The deep one'), maw: txt('The hungry hole'), wyrm: txt('Old smoke'), hive: txt('The second queen'), spider: txt('The one that got away'), watcher: txt('The ninth eye') },
  legend: { kraken: txt('Grandfather of the deep'), maw: txt('The world eater'), wyrm: txt('The first wyrm'), hive: txt('Mother of the Hive'), spider: txt('The glass widow'), watcher: txt('The eye of the core') },
});
export const titleOf = (job) => NAMES[job.tier][job.kind];

// Strength, measured (docs/lms/missions.md): at level 10 all five fleets of a new player just beat it; twice the players beat four times as much.
// A maw and a watcher hit harder than the others, so theirs have less health and a level means the same for all
const EVEN = Object.freeze({ maw: 0.78, watcher: 0.55 });
export function strengthOf({ lv, kind, tier }) { const k = Math.exp((lv - 10) / 14); return { hp: 0.55 * k * (EVEN[kind] ?? 1) * (tier === 'legend' ? 4 : 1), dps: k }; }
const LEVELS = { simple: 0, hard: 6, elite: 16 };
const levelOf = (tier, ship) => (tier === 'legend' ? 30 : 3 + Math.ceil(Math.max(1, Math.min(15, ship || 1)) * 0.6) + LEVELS[tier]);

const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const idOf = (who, when, i) => `${hash(`job:${who}:${when}:${i}`).toString(36)}${hash(`${i}:${when}:${who}`).toString(36)}`.slice(0, 14);
export const weekOf = (day) => Math.floor((day + 3) / 7);   // from Monday, 00:00 UTC
export function offersOf(who, day, level) {
  const week = weekOf(day), kinds = BEASTS.filter((_, i) => i !== week % BEASTS.length); let h = hash(`kinds:${who}:${day}`); for (let i = kinds.length - 1; i > 0; i--) { const k = h % (i + 1); h = hash(h); [kinds[i], kinds[k]] = [kinds[k], kinds[i]]; }
  return ['elite', 'simple', 'hard', 'hard'].map((tier, i) => ({ id: idOf(who, day, i), tier, kind: kinds[i], lv: levelOf(tier, level) }));
}
export const legendOf = (who, week) => ({ id: idOf(who, `w${week}`, 9), tier: 'legend', kind: BEASTS[week % BEASTS.length], lv: levelOf('legend') });   // the same monster for everybody that week

// paid: yours to call, as often as it takes; done: beaten; due: its reward waits until you are in the galaxy; k: what is left of a legend (0..1)
export function cleanJobs(list) {
  const out = []; for (const j of Array.isArray(list) ? list.slice(-40) : []) {
    if (!j || typeof j.id !== 'string' || !/^[a-z0-9]{1,14}$/.test(j.id) || !Object.hasOwn(TIERS, j.tier) || !BEASTS.includes(j.kind) || !Number.isInteger(j.lv) || j.lv < 1 || j.lv > 40 || !Number.isFinite(j.until) || out.some((o) => o.id === j.id)) continue;
    const q = { id: j.id, tier: j.tier, kind: j.kind, lv: j.lv, until: j.until }; for (const f of ['paid', 'done', 'due']) if (j[f] === true) q[f] = true;
    if (j.k > 0 && j.k < 1) q.k = j.k; if (Number.isInteger(j.at)) q.at = j.at; out.push(q);
  }
  return out;
}
export const jobsIn = (g) => (g?.monsters ?? []).filter((m) => m.job && m.alive);
const fought = (g, m) => g.fleets.some((f) => f.state === 'monster' && f.mon === m.id && f.ships > 0);

export function installJobs(g, { ev, openSpot, R, newId }) {
  const no = (why) => ({ ok: false, why });
  g.job = (pid, job) => {
    const p = g.P(pid), [q] = cleanJobs([{ ...job, until: 1 }]); if (!p?.pts || p.away || !q) return no('?');
    if (g.fair != null || g.dock != null) return no(txt('Monsters keep away from here: call it in another system'));
    if (jobsIn(g).some((m) => m.job.id === q.id)) return no(txt('It is here already'));
    if (jobsIn(g).length >= MOST_HERE) return no(txt('Too many monsters were called here: beat one, or go to another system'));
    // near who calls it, where nothing else is
    const at = openSpot(700, R - 600, (x, y, k) => { const d = Math.hypot(p.x - x, p.y - y); return d > 900 && d < 2200 + k * 4 && g.players.every((o) => o.away || Math.hypot(o.x - x, o.y - y) > 900) && g.monsters.every((m) => Math.hypot(m.x - x, m.y - y) > 600); });
    const m = { id: newId(), kind: q.kind, x: at.x, y: at.y, alive: true, back: 0, by: null, phase: 0, rage: false, kin: [], job: { id: q.id, tier: q.tier, kind: q.kind, lv: q.lv, pid } };
    const left = job.hp > 0 && job.hp < 1 ? job.hp : 1; m.hp = g.monHp(m.kind, m) * left; m.phase = left <= 1 / 3 ? 2 : left <= 2 / 3 ? 1 : 0;
    g.monsters.push(m); ev({ type: 'jobHere', pid, team: p.team, mid: m.id, kind: m.kind, job: q.id, tier: q.tier, x: m.x, y: m.y });
    return { ok: true, mid: m.id, x: m.x, y: m.y };
  };
  g.jobOff = (pid, id) => {
    const m = jobsIn(g).find((o) => o.job.id === id); if (!m) return no('?'); if (fought(g, m)) return no(txt('Somebody is fighting it right now'));
    m.alive = false; m.back = g.T + 8; m.kin = []; return { ok: true, k: m.hp / g.monHp(m.kind, m) };
  };
  g.jobFought = (id) => { const m = jobsIn(g).find((o) => o.job.id === id); return !!m && fought(g, m); };
  g.jobsTick = () => { if (g.monsters.some((m) => m.job && !m.alive && g.T >= m.back)) g.monsters = g.monsters.filter((m) => !m.job || m.alive || g.T < m.back); };   // beaten: gone soon after
}
