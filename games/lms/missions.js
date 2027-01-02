// Last Man Standing: the daily missions (docs/lms/missions.md), the same rules for the server and a phone without one. No DOM, no drawing.
// Phex: "i always hated hard caps for daily missions. they should start from the first login and last 24 hours. at 00:00 the next set can
// arive. so players arent forced to finish the first set before 00:00".
//
//   freshMissions()            { sets: [{ day, until, draw: [two tasks], n: { task: how much }, got: how many of its rewards }], jobs: [missions for points, jobs.js] }
//   visit(m, who, now, level)  somebody is here at now (ms): what ran out goes, today's (UTC) and this week's come if they were not there; true: m changed.
//                              level: their ship's, for how strong the monsters are
//   count(m, task, n, now)     something done: for the oldest set that still needs it, what is over for the next
//                              -> null, or { done: [task], gifts: [REWARDS entries], day }
//   tasksOf(set)               its five: [{ id, n, goal, done }]        doneOf(set)   how many are done
//   deedsFor(e)                what an event of the game counts for: [[pid, task, n]]
//   giftKind(who, day)         whose treasure the last reward is: a monster's (treasure.js)
//   paysFor(job, where)        what a beaten one brings who paid: { xp, n, key }
//   cleanMissions(o)           from a copy or the phone, rebuilt
import { MONSTERS } from './rules.js';
import { TIERS, cleanJobs, legendOf, offersOf, weekOf } from './jobs.js';
import { t as txt } from '../../ui/text.js';

export const DAY = 86400000, MOST = 3;   // sets at once: one of the evening before and today's; three only by a clock that jumps
// goal, and the words for a list. All numbers are choices
export const TASKS = Object.freeze({
  feed: { icon: 'whale', goal: 2, name: (n) => txt('Feed {n} whales', { n }), about: () => txt('Tap a whale with no fleet selected') },
  haul: { icon: 'ore', goal: 300, name: (n) => txt('Bring home {n} resources', { n }), about: () => txt('Send fleets to mine') },
  talk: { icon: 'team', goal: 1, name: () => txt('Talk to someone aboard'), about: () => txt('A story, or one you want to hear again') },
  pirates: { icon: 'pirates', goal: 3, name: (n) => txt('Beat {n} pirates', { n }), about: () => txt('They raid outside your home zone') },
  scan: { icon: 'scan', goal: 1, name: () => txt('Scan a planet'), about: () => txt('Tap a planet or a moon') },
  build: { icon: 'build', goal: 1, name: () => txt('Build or repair something'), about: () => txt('Anything of yours or your team\'s') },
  fair: { icon: 'jump', goal: 1, name: () => txt('Visit a fair'), about: () => txt('Flying there is free') },
  help: { icon: 'help', goal: 1, name: () => txt('Help a teammate'), about: () => txt('Join a rally, or repair something of theirs') },
});
export const ALWAYS = Object.freeze(['feed', 'haul', 'talk']), DRAWN = Object.freeze(Object.keys(TASKS).filter((k) => !['feed', 'haul', 'talk'].includes(k)));
export const REWARDS = Object.freeze([Object.freeze({ need: 3, coins: 30, treasure: 0, xp: 60 }), Object.freeze({ need: 5, coins: 20, treasure: 1, xp: 90 })]);

const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
function drawOf(who, day) { const h = hash(`${who}:${day}`), a = h % DRAWN.length, b = (a + 1 + Math.floor(h / DRAWN.length) % (DRAWN.length - 1)) % DRAWN.length; return [DRAWN[a], DRAWN[b]]; }
export const giftKind = (who, day) => { const all = Object.keys(MONSTERS); return all[hash(`${day}:${who}`) % all.length]; };

export const paysFor = (job) => { const t = TIERS[job.tier]; return { xp: t.xp, n: t.n, key: t.key ?? job.kind }; };
export const freshMissions = () => ({ sets: [], jobs: [] });
export function visit(m, who, now, level = 1) {
  const day = Math.floor(now / DAY), had = m.sets.length; m.sets = m.sets.filter((s) => s.until > now);
  let changed = m.sets.length !== had;
  const jobs = m.jobs.filter((j) => j.until > now || j.due); if (jobs.length !== m.jobs.length) { m.jobs = jobs; changed = true; }
  // the day of the last set is kept with it: today's comes once, also when it ran out (a clock set back)
  if (day > (m.last ?? -1)) { m.last = day; m.sets.push({ day, until: now + DAY, draw: drawOf(who, day), n: {}, got: 0 }); m.jobs.push(...offersOf(who, day, level).map((j) => ({ ...j, until: now + DAY }))); changed = true; }
  const week = weekOf(day); if (week > (m.week ?? -1)) { m.week = week; m.jobs.push({ ...legendOf(who, week), until: now + 7 * DAY }); changed = true; }
  return changed;
}
export const tasksOf = (s) => [...ALWAYS, ...s.draw].map((id) => { const goal = TASKS[id].goal, n = Math.min(goal, Math.floor(s.n[id] ?? 0)); return { id, n, goal, done: n >= goal }; });
export const doneOf = (s) => tasksOf(s).filter((q) => q.done).length;
export function count(m, task, n, now) {
  if (!(n > 0) || !TASKS[task]) return null; const done = [], gifts = []; let hit = false, day = 0;
  for (const s of m.sets) {
    if (!(n > 0)) break; if (s.until <= now || !(ALWAYS.includes(task) || s.draw.includes(task))) continue;
    const goal = TASKS[task].goal, was = s.n[task] ?? 0; if (was >= goal) continue;
    const use = Math.min(n, goal - was); s.n[task] = was + use; n -= use; hit = true; day = s.day;
    if (was + use >= goal) done.push(task);
    while (s.got < REWARDS.length && doneOf(s) >= REWARDS[s.got].need) gifts.push({ ...REWARDS[s.got++], day: s.day });
  }
  return hit ? { done, gifts, day } : null;
}
export function deedsFor(e) {
  switch (e.type) {
    case 'whaleFed': return [[e.pid, 'feed', 1]];
    case 'unload': return [[e.pid, 'haul', e.n]];
    case 'pirateDown': return [[e.pid, 'pirates', 1]];
    case 'scanned': return [[e.pid, 'scan', 1]];
    case 'mending': return [[e.pid, 'build', 1], ...(e.helps ? [[e.pid, 'help', 1]] : [])];
    case 'built': case 'upgraded': case 'repaired': case 'mended': return [[e.pid, 'build', 1]];
    case 'rallyJoin': return [[e.pid, 'help', 1]];
    default: return [];
  }
}
export function cleanMissions(o) {
  const m = freshMissions(); if (!o || typeof o !== 'object') return m;
  if (Number.isInteger(o.last) && o.last > 0) m.last = o.last; if (Number.isInteger(o.week) && o.week > 0) m.week = o.week; m.jobs = cleanJobs(o.jobs);
  for (const s of Array.isArray(o.sets) ? o.sets.slice(-MOST) : []) {
    if (!s || !Number.isInteger(s.day) || !Number.isFinite(s.until) || !Array.isArray(s.draw) || s.draw.length !== 2 || s.draw[0] === s.draw[1] || !s.draw.every((k) => DRAWN.includes(k))) continue;
    const n = {}; for (const id of [...ALWAYS, ...s.draw]) { const v = Number(s.n?.[id]); if (v > 0) n[id] = Math.min(v, TASKS[id].goal); }
    m.sets.push({ day: s.day, until: s.until, draw: [...s.draw], n, got: Number.isInteger(s.got) ? Math.max(0, Math.min(REWARDS.length, s.got)) : 0 });
  }
  return m;
}
