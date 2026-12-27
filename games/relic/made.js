// What was made in the workshop (docs/relic.md): kept on this device, put into the game's own lists, passed on as text.
//   const made = loadMade()        { goods: { key: thing }, people: { id: customer } }, and GOODS and PEOPLE (words.js) have them too
//   keepMade(made)                 kept, and put in again; false: this browser keeps nothing
//   textOf({ goods, people })      as text to send; readText(text) -> the same, checked, or null
//   castFor()                      who can be a customer: everyone with a face to read (the raiders are not in the app)
// Things have keys "my-..." and `mine: true` in GOODS, customers `mine: true` in PEOPLE: rules.js lets them turn up more often.
import { GOODS, PEOPLE, TOPICS, TONES, DEALER } from './words.js';
import { KINDS, SKINS } from './forge.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';

export const KEEP = 'pointella.relic.made', LONG = 160, NAME = 40, MOST = 200;
const OWN = structuredClone(PEOPLE); // as they come with the game
export const originalOf = (id) => (OWN[id] ? structuredClone(OWN[id]) : null);
export const castFor = (win = globalThis) => Object.keys(RIGGED).filter((id) => RIGGED[id].texture && !RIGGED[id].stiff && id !== DEALER && (OWN[id] || !win.Android));

const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const line = (s, n = LONG) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const num = (x, a, b, or) => (Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : or);
const typedOf = (x) => (Array.isArray(x) ? x.filter((k) => typeof k === 'string' && k.length < 24).slice(0, 12) : []);
export function tidyGood(g) { // a thing the game can use, or null
  const l = g?.look, tales = Object.entries(g?.tales ?? {}).filter(([k, v]) => has(TOPICS, k) && line(v)).slice(0, 3), colour = (c) => /^#[0-9a-f]{6}$/i.test(c);
  if (!line(g?.name) || tales.length < 3 || !line(g.doubt) || !Object.keys(TONES).every((k) => line(g.answers?.[k])) || !has(KINDS, l?.kind) || !colour(l.a) || !colour(l.b)) return null;
  return { name: line(g.name, NAME), worth: Math.round(num(g.worth, 1, 99, 1)), look: { kind: l.kind, a: l.a, b: l.b, skin: has(SKINS, l.skin) ? l.skin : 'dull', tall: num(l.tall, 0, 1, 0.5), wide: num(l.wide, 0, 1, 0.5), dirt: num(l.dirt, 0, 1, 0) },
    tales: Object.fromEntries(tales.map(([k, v]) => [k, line(v)])), doubt: line(g.doubt), answers: Object.fromEntries(Object.keys(TONES).map((k) => [k, line(g.answers[k])])), typed: typedOf(g.typed) };
}
export function tidyPerson(p) {
  const asks = (Array.isArray(p?.asks) ? p.asks : []).filter((a) => has(TOPICS, a?.topic) && line(a.line)).slice(0, 2);
  if (!has(TOPICS, p?.cold) || !has(TONES, p.falls) || !has(TONES, p.sees) || p.falls === p.sees || asks.length < 2 || asks.some((a) => a.topic === p.cold) || !['sold', 'high', 'walk'].every((k) => line(p[k]))) return null;
  return { cold: p.cold, falls: p.falls, sees: p.sees, purse: num(p.purse, 0.6, 1.5, 1), face: { early: num(p.face?.early, 0, 0.2, 0), slow: num(p.face?.slow, 0, 0.6, 0.1), open: num(p.face?.open, 0.5, 1, 1) },
    asks: asks.map((a) => ({ topic: a.topic, line: line(a.line) })), sold: line(p.sold), high: line(p.high), walk: line(p.walk), typed: typedOf(p.typed) };
}
function tidy(m) {
  const out = { goods: {}, people: {} }, cast = castFor();
  for (const [k, g] of Object.entries(m?.goods ?? {}).slice(0, MOST)) { const t = /^my-[a-z0-9]{1,24}$/.test(k) && tidyGood(g); if (t) out.goods[k] = t; }
  for (const [id, p] of Object.entries(m?.people ?? {})) { const t = cast.includes(id) && tidyPerson(p); if (t) out.people[id] = t; }
  return out;
}
export function putIn(made) { // the game's lists: its own, and these
  for (const k of Object.keys(GOODS)) if (GOODS[k].mine) delete GOODS[k];
  for (const id of Object.keys(PEOPLE)) if (PEOPLE[id].mine) { if (OWN[id]) PEOPLE[id] = structuredClone(OWN[id]); else delete PEOPLE[id]; }
  for (const [k, g] of Object.entries(made.goods)) GOODS[k] = { ...g, mine: true };
  for (const [id, p] of Object.entries(made.people)) PEOPLE[id] = { ...(OWN[id]?.doubts && { doubts: OWN[id].doubts }), ...p, mine: true };
}
export function loadMade() { let m = null; try { m = JSON.parse(localStorage.getItem(KEEP)); } catch { /* nothing kept, or not readable */ } m = tidy(m); putIn(m); return m; }
export function keepMade(made) { putIn(made); try { if (Object.keys(made.goods).length + Object.keys(made.people).length) localStorage.setItem(KEEP, JSON.stringify(made)); else localStorage.removeItem(KEEP); return true; } catch { return false; } }
export const newKey = (made) => { let k; do k = `my-${Math.random().toString(36).slice(2, 8) || 'a'}`; while (made.goods[k]); return k; };

export const textOf = ({ goods = {}, people = {} }) => JSON.stringify({ relic: 1, goods, people }, null, 1);
export function readText(text) { // also when it was sent with words around it
  try { const m = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); if (m.relic !== 1) return null; const out = tidy(m); return Object.keys(out.goods).length + Object.keys(out.people).length ? out : null; } catch { return null; }
}
