// Last Man Standing: your daily missions on this phone (docs/lms/missions.md). Online the server counts and gives (server/lms/match.js) and this
// shows what it says; without a server the phone counts by the same rules (missions.js) and keeps them.
//
// Also the missions for points (jobs.js): the same split.
//
//   const ms = createMissions({ game, me, online, hint, send, store, now })
//     online()      in the galaxy of a server; hint(text, ms); send({ do, id }) asks the server for a mission (net.job)
//   ms.take(m)      the server's { sets: [{ day, left, draw, n, got }], jobs: [{ id, tier, kind, lv, left, paid, done, k, at }], news: { done, gifts } or { job } }
//   ms.read()       each frame, before the events go; ms.tick() now and then: the day's set, a fair you are at
//   ms.talked()     a talk aboard is through
//   ms.sets         [{ day, until, ... }] still open, the oldest first      ms.groups()   the Overview's rows for them
//   ms.jobs         your missions for points still open, each with here (its monster in this system) and life (0..1, what is left of it)
//   ms.others()     monsters teammates called into this system: [{ job, here, life, who }]
//   ms.ask(do, id)  'start', 'call' (bring it here) or 'join' (pay in)   -> { ok, why }, online what the server says comes later
//   ms.key()        what a page of them shows, as a text: changed, it draws again
import { REWARDS, TASKS, cleanMissions, count, deedsFor, doneOf, giftKind, paysFor, tasksOf, visit } from './missions.js';
import { TIERS, WHY, dear, jobsIn, titleOf } from './jobs.js';
import { levelAt } from './levels.js';
import { SURE } from './treasure.js';
import { countdown, t as txt, tn as txn } from '../../ui/text.js';

export const MISSIONS_KEY = 'lms.missions';
const giftText = (r) => (r.treasure ? txt('a treasure and {n} Dot Coins', { n: r.coins }) : txt('{n} Dot Coins', { n: r.coins }));
export const prizeText = (job) => { const r = paysFor(job); return SURE[r.key] ?? txn(r.n, '{n} treasure', '{n} treasures', { n: r.n }); };
const big = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function createMissions({ game, me, online, hint, send = () => {}, store = globalThis.localStorage, now = Date.now }) {
  const load = () => { try { return cleanMissions(JSON.parse(store.getItem(MISSIONS_KEY))); } catch { return cleanMissions(null); } };
  let own = null, far = null, seen = new WeakSet(), was = null, fair = null;   // own: without a server; far: the server's
  const keep = () => { try { store.setItem(MISSIONS_KEY, JSON.stringify(own)); } catch { /* private mode: until the game closes */ } };
  const alone = () => !online() && game()?.mode === 'chill' && !!game().P(me())?.pts;
  function say({ done = [], gifts = [], job = null }) {
    if (job) { hint(txt('{title} is beaten: {what}', { title: titleOf(job), what: prizeText(job) }), 5000); return; }
    for (const r of gifts) { hint(r.need >= 5 ? txt('All five daily missions done: {what}', { what: giftText(r) }) : txt('Three daily missions done: {what}', { what: giftText(r) }), 4500); return; }
    for (const id of done) hint(txt('Daily mission done: {what}', { what: TASKS[id].name(TASKS[id].goal) }), 3000);
  }
  function add(task, n) {
    if (!alone()) return; own ??= load(); const r = count(own, task, n, now()); if (!r) return; keep();
    for (const q of r.gifts) { game().grant(me(), 'coins', q.coins); if (q.treasure) game().grant(me(), 'treasure', q.treasure, giftKind('me', q.day)); game().earn(me(), 'job', q.xp); }
    say(r);
  }
  const mine = (m) => (m?.jobs ?? []).filter((j) => j.until > now());
  const here = (id) => jobsIn(game()).find((m) => m.job.id === id) ?? null, life = (m) => Math.max(0, Math.min(1, m.hp / game().monHp(m.kind, m)));
  function beaten(id) {   // without a server: its reward
    const j = own?.jobs.find((q) => q.id === id && q.paid && !q.done); if (!j) return; const r = paysFor(j); j.done = true; delete j.k; keep();
    game().grant(me(), 'treasure', r.n, r.key); game().earn(me(), 'job', r.xp); say({ job: j });
  }
  function alike(what, id) {   // without a server: the same as server/lms/match.js jobAsk
    own ??= load(); const j = mine(own).find((q) => q.id === id), g = game(), no = (why) => ({ ok: false, why }); if (!j || j.done) return no(WHY.over);
    if (what === 'call' ? !j.paid : j.paid) return no(what === 'call' ? WHY.start : WHY.paid); const cost = TIERS[j.tier].cost, have = g.P(me()).pts.mp; if (!j.paid && have < cost) return no(dear(cost, have));
    const r = g.job(me(), { ...j, hp: j.k }); if (!r.ok) return r; if (!j.paid) { g.grant(me(), 'mp', -cost); j.paid = true; } keep(); return r;
  }
  const api = {
    get jobs() { return mine(online() ? far : own).map((j) => { const m = j.paid && !j.done ? here(j.id) : null; return { ...j, here: m, life: m ? life(m) : j.k ?? 1 }; }); },
    others() {
      const g = game(), p = g?.P(me()); if (!p?.pts) return []; const ids = new Set(mine(online() ? far : own).map((j) => j.id));
      return jobsIn(g).filter((m) => !ids.has(m.job.id) && g.P(m.job.pid)?.team === p.team).map((m) => ({ job: m.job, here: m, life: life(m), who: g.P(m.job.pid).name }));
    },
    ask(what, id) { if (online()) { send({ do: what, id }); return { ok: true }; } return alone() ? alike(what, id) : { ok: false, why: WHY.over }; },
    key() { const p = game()?.P(me()); return JSON.stringify([p?.pts?.mp, api.sets.map((s) => [s.day, s.n, s.got]), api.jobs.map((j) => [j.id, j.paid, j.done, !!j.here, j.at, Math.ceil(j.life * 20)]), api.others().map((o) => [o.job.id, Math.ceil(o.life * 20)])]); },
    get sets() { const m = online() ? far : own; return m ? m.sets.filter((s) => s.until > now()) : []; },
    take(m) { far = cleanMissions({ sets: (m.sets ?? []).map((s) => ({ ...s, until: now() + s.left * 1000 })), jobs: (m.jobs ?? []).map((j) => ({ ...j, until: now() + j.left * 1000 })) }); if (m.news) say(m.news); },
    read() {
      const g = game(); if (!g || g.mode !== 'chill') return; const fresh = g === was; if (!fresh) { was = g; seen = new WeakSet(); }
      for (const e of g.events) if (!seen.has(e)) { seen.add(e); if (fresh && !online() && e.type === 'monsterDown' && e.job) beaten(e.job); if (fresh && !online()) for (const [pid, task, n] of deedsFor(e)) if (pid === me()) add(task, n); }
    },
    tick() {
      if (!alone()) return; own ??= load(); if (visit(own, 'me', now(), levelAt(game().P(me()).xp ?? 0))) keep();
      for (const m of jobsIn(game())) { if (m.job.pid !== me()) continue; const j = own.jobs.find((q) => q.id === m.job.id); if (!j || j.until <= now()) game().jobOff(me(), m.job.id); else if (j.tier === 'legend' && life(m) < 1 && j.k !== life(m)) { j.k = life(m); keep(); } }
      const g = game(), at = g.fair == null ? null : g; if (at && at !== fair) add('fair', 1); fair = at;
    },
    talked() { add('talk', 1); },
    groups() {
      const sets = api.sets, jobs = api.jobs, called = [...jobs.filter((j) => j.here).map((j) => ({ id: j.id, job: j, here: j.here, life: j.life })), ...api.others().map((o) => ({ id: o.job.id, ...o }))], open = jobs.filter((j) => !j.done && !j.here);
      const bar = (q) => ({ id: `j${q.id}`, icon: TIERS[q.job.tier].icon, text: titleOf(q.job), sub: q.who ? txt('{who} called it: help, or pay in', { who: q.who }) : txt('Level {n}, called by you', { n: q.job.lv }), idle: true, left: null, life: q.life, key: txt('Go'), ki: 'pin', act: { go: { x: q.here.x, y: q.here.y, wide: 900 } } });
      const list = jobs.length || called.length ? [{ title: txt('Missions for points'), icon: 'mp', tab: 'missions', count: '', rows: [...called.map(bar), { id: 'jobs', icon: 'mp', text: txt('All missions'), sub: open.length ? txt('{n} more for your mission points', { n: open.length }) : '', task: true, idle: true, left: null, key: txt('Open'), ki: 'mp', act: { missions: true } }] }] : [];
      return list.concat(sets.map((s, i) => ({
        title: sets.length < 2 ? txt('Daily missions') : i ? txt('The new set') : txt('The older set'), icon: 'mp', tab: 'missions', count: countdown((s.until - now()) / 1000),
        rows: [...tasksOf(s).map((q) => ({ id: `d${s.day}${q.id}`, icon: TASKS[q.id].icon, text: TASKS[q.id].name(q.goal), sub: q.done ? '' : TASKS[q.id].about(), prog: q, done: q.done, idle: true, left: null })),
          ...REWARDS.map((r, k) => ({ id: `d${s.day}got${k}`, icon: r.treasure ? 'treasure' : 'credit', text: big(giftText(r)), sub: s.got > k ? '' : r.need >= 5 ? txt('For all five') : txt('For any three'), prog: { n: Math.min(r.need, doneOf(s)), goal: r.need }, done: s.got > k, idle: true, left: null, gift: true }))],
      })));
    },
  };
  return api;
}
