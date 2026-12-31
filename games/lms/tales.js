// Last Man Standing: who of the crew has told how much of their story (docs/lms/crew.md). Phex: "Unlocking features will happen at first
// login per day by random. One crew member will tell", and "you still have to manually talk to them. its just limited to one per day who contacts you".
// No DOM: the server (match.js 'tales') and a phone without one use the same rules.
//   cleanTales(o)              { day, called: { who: chapters }, told: { who: chapters }, talked }, only what exists
//                              day: when somebody last contacted you; called: up to which chapter they asked for a talk; told: up to which you had it;
//                              talked: the day you last talked to somebody, for a daily mission (docs/lms/roadmap.md, 8). Days are 'YYYY-MM-DD' or null
//   mergeTales(a, b, today)    both together: nothing is lost, a day is the later one, none lies after today
//   contactToday(s, day, rand) the day's first time: one of the crew, by chance, wants to talk: someone with a chapter left who is not waiting
//                              already; is there nobody, one who waits asks again. Changes s; who, or null: somebody did today, or all is told
//   talkedTo(s, who, n, day)   you heard chapter n to its end. Changes s
//   waiting(s)                 who wants to talk to you      levelOf(s, who)  the friend level: how many chapters they have told you
//   dayOf(ms)                  the day, the same for everybody (UTC)
import { CREW_STORIES, TELLERS } from '../../src/story/crew-stories.js';

const chapters = (who) => CREW_STORIES[who].length, obj = (o) => (o && typeof o === 'object' ? o : {}), date = (d) => (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) ? d : null);
export const dayOf = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export const levelOf = (s, who) => s.told[who] ?? 0;
export const waiting = (s) => TELLERS.filter((who) => (s.called[who] ?? 0) > levelOf(s, who));
export function cleanTales(o) {
  const count = (from, most) => Object.fromEntries(TELLERS.flatMap((who) => { const n = Object.hasOwn(obj(from), who) ? from[who] : 0, k = Number.isInteger(n) ? Math.min(n, most(who)) : 0; return k > 0 ? [[who, k]] : []; }));
  const called = count(o?.called, chapters);
  return { day: date(o?.day), called, told: count(o?.told, (who) => called[who] ?? 0), talked: date(o?.talked) };
}
export function mergeTales(a, b, today = '9999-99-99') {
  const both = (k) => Object.fromEntries(TELLERS.map((who) => [who, Math.max(a[k][who] ?? 0, b[k][who] ?? 0)]).filter(([, n]) => n));
  const late = (k) => [a[k], b[k]].filter((d) => d && d <= today).sort().at(-1) ?? null;
  return { day: late('day'), called: both('called'), told: both('told'), talked: late('talked') };
}
export function contactToday(s, day, rand = Math.random) {
  if (s.day === day) return null;
  const wait = waiting(s), fresh = TELLERS.filter((who) => !wait.includes(who) && levelOf(s, who) < chapters(who)), from = fresh.length ? fresh : wait; if (!from.length) return null;
  const who = from[Math.min(from.length - 1, Math.floor(rand() * from.length))];
  s.day = day; s.called[who] = levelOf(s, who) + 1;
  return who;
}
export function talkedTo(s, who, n, day) {
  if (!(n >= 1 && n <= (s.called[who] ?? 0))) return;
  s.told[who] = Math.max(levelOf(s, who), n); s.talked = day;
}
