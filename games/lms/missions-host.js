// Last Man Standing: your daily missions on this phone (docs/lms/missions.md). Online the server counts and gives (server/lms/match.js) and this
// shows what it says; without a server the phone counts by the same rules (missions.js) and keeps them.
//
//   const ms = createMissions({ game, me, online, hint, store, now })
//     online()      in the galaxy of a server; hint(text, ms)
//   ms.take(m)      the server's { sets: [{ day, left, draw, n, got }], news: { done, gifts } }
//   ms.read()       each frame, before the events go; ms.tick() now and then: the day's set, a fair you are at
//   ms.talked()     a talk aboard is through
//   ms.sets         [{ day, until, ... }] still open, the oldest first      ms.groups()   the Overview's rows for them
import { REWARDS, TASKS, cleanMissions, count, deedsFor, doneOf, giftKind, tasksOf, visit } from './missions.js';
import { countdown, t as txt } from '../../ui/text.js';

export const MISSIONS_KEY = 'lms.missions';
const giftText = (r) => (r.treasure ? txt('a treasure and {n} Dot Coins', { n: r.coins }) : txt('{n} Dot Coins', { n: r.coins }));
const big = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function createMissions({ game, me, online, hint, store = globalThis.localStorage, now = Date.now }) {
  const load = () => { try { return cleanMissions(JSON.parse(store.getItem(MISSIONS_KEY))); } catch { return cleanMissions(null); } };
  let own = null, far = null, seen = new WeakSet(), was = null, fair = null;   // own: without a server; far: the server's
  const keep = () => { try { store.setItem(MISSIONS_KEY, JSON.stringify(own)); } catch { /* private mode: until the game closes */ } };
  const alone = () => !online() && game()?.mode === 'chill' && !!game().P(me())?.pts;
  function say({ done = [], gifts = [] }) {
    for (const r of gifts) { hint(r.need >= 5 ? txt('All five daily missions done: {what}', { what: giftText(r) }) : txt('Three daily missions done: {what}', { what: giftText(r) }), 4500); return; }
    for (const id of done) hint(txt('Daily mission done: {what}', { what: TASKS[id].name(TASKS[id].goal) }), 3000);
  }
  function add(task, n) {
    if (!alone()) return; own ??= load(); const r = count(own, task, n, now()); if (!r) return; keep();
    for (const q of r.gifts) { game().grant(me(), 'coins', q.coins); if (q.treasure) game().grant(me(), 'treasure', q.treasure, giftKind('me', q.day)); }
    say(r);
  }
  const api = {
    get sets() { const m = online() ? far : own; return m ? m.sets.filter((s) => s.until > now()) : []; },
    take(m) { far = cleanMissions({ sets: (m.sets ?? []).map((s) => ({ ...s, until: now() + s.left * 1000 })) }); if (m.news) say(m.news); },
    read() {
      const g = game(); if (!g || g.mode !== 'chill') return; const fresh = g === was; if (!fresh) { was = g; seen = new WeakSet(); }
      for (const e of g.events) if (!seen.has(e)) { seen.add(e); if (fresh && !online()) for (const [pid, task, n] of deedsFor(e)) if (pid === me()) add(task, n); }
    },
    tick() {
      if (!alone()) return; own ??= load(); if (visit(own, 'me', now())) keep();
      const g = game(), at = g.fair == null ? null : g; if (at && at !== fair) add('fair', 1); fair = at;
    },
    talked() { add('talk', 1); },
    groups() {
      const sets = api.sets; return sets.map((s, i) => ({
        title: sets.length < 2 ? txt('Daily missions') : i ? txt('The new set') : txt('The older set'), icon: 'mp', tab: 'missions', count: countdown((s.until - now()) / 1000),
        rows: [...tasksOf(s).map((q) => ({ id: `d${s.day}${q.id}`, icon: TASKS[q.id].icon, text: TASKS[q.id].name(q.goal), sub: q.done ? '' : TASKS[q.id].about(), prog: q, done: q.done, idle: true, left: null })),
          ...REWARDS.map((r, k) => ({ id: `d${s.day}got${k}`, icon: r.treasure ? 'treasure' : 'credit', text: big(giftText(r)), sub: s.got > k ? '' : r.need >= 5 ? txt('For all five') : txt('For any three'), prog: { n: Math.min(r.need, doneOf(s)), goal: r.need }, done: s.got > k, idle: true, left: null, gift: true }))],
      }));
    },
  };
  return api;
}
