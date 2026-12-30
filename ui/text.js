// The game's words, times and numbers in one place (docs/lms/languages.md). The English text is the key: the code stays readable, and a
// text without a translation simply shows in English.
//   setLanguage('de', { 'Fleet {n}': 'Flotte {n}', '{n} ship': { one: '{n} Schiff', other: '{n} Schiffe' } })   'en' needs no table
//   t('Fleet {n}', { n: 2 })                        a text, its gaps filled in
//   tn(n, '{n} ship', '{n} ships')                  with a number: the table's own forms (Polish has three)
//   num(12345) '12,345'    short(12345) '12.3k'     far(1234) '1.2k', a distance
//   clock(75) '1:15'       countdown(s) rounds up   left(s) '1:05 h', '4:10'
//   span(5400) '1.5 h'     wait(s) '2 d 3 h', '4 min 10 s'     ago(s) '5 min ago'
//   when(date) 'Mon, 5 Jan, 18:30'                  esc(text) for text inside HTML
//   inLang(text)                                    a finished English text (from the server, a name in a list) in the player's language
//   lower('Turret') 'turret'                        a name inside a sentence; German keeps its capitals
//   translate(el)                                   the fixed words of a page part: its texts, titles, hints (before names go in)
// A page that sets window.POINTELLA_WORDS = { id, words } before this file loads starts in that language (games/lms/lang/pick.js).
// Plain JS without a page: tests and the server can load it.
let lang = 'en', table = {}, plural = new Intl.PluralRules('en'), whole = new Intl.NumberFormat('en');
let shapes = null, small = null;   // for inLang, made when first asked
const heard = new Set();
export const language = () => lang;
export function setLanguage(id = 'en', words = {}) {
  plural = new Intl.PluralRules(id); whole = new Intl.NumberFormat(id); lang = id; table = words; shapes = null; small = null;
  for (const f of heard) f(id);
}
// call me when the language changes; what comes back stops it
export function onLanguage(f) { heard.add(f); return () => heard.delete(f); }

const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (all, k) => (k in v ? v[k] : all)) : s);
const word = (key) => (Object.hasOwn(table, key) ? table[key] : undefined);
export function t(en, values) { const w = word(en); return fill(typeof w === 'string' ? w : en, values); }
export function tn(n, one, many, values) {
  const w = word(one), v = { n: num(n), ...values };
  if (w && typeof w === 'object') return fill(w[plural.select(n)] ?? w.other ?? many, v);
  return fill(typeof w === 'string' && w ? w : n === 1 ? one : many, v);
}

// The server and the rules on it write English. Here a finished text finds its translation: as it is, in other capitals, or as one of the
// texts with gaps ('Your {a} is ready'), whose gaps are looked up too. What fits nothing stays as it came.
export function inLang(text) {
  if (lang === 'en' || typeof text !== 'string' || !text) return text;
  const w = word(text); if (typeof w === 'string' && w) return w;
  if (!shapes) {
    small = new Map(); shapes = [];
    for (const k of Object.keys(table)) {
      if (!k.includes('{')) { if (!small.has(k.toLowerCase())) small.set(k.toLowerCase(), k); continue; }
      const fixed = k.replace(/\{\w+\}/g, ''); if (fixed.replace(/[^a-z]/gi, '').length < 4) continue;   // '{a}: {b}' would fit everything
      const names = []; const re = k.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? (names.push(x), '([^]+?)') : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
      shapes.push({ k, names, re: new RegExp(`^${re}$`), n: fixed.length });
    }
    shapes.sort((a, b) => b.n - a.n);
  }
  const same = small.get(text.toLowerCase()); if (same) { const v = t(same); return text[0] === text[0].toLowerCase() ? lower(v) : v; }
  for (const { k, names, re } of shapes) {
    const m = re.exec(text); if (!m) continue;
    const v = Object.fromEntries(names.map((x, i) => [x, inLang(m[i + 1])])), n = Number(v.n);
    return typeof table[k] === 'object' && Number.isFinite(n) ? tn(n, k, k, v) : t(k, v);
  }
  return text;
}
export const lower = (s) => (lang === 'de' ? s : String(s).toLowerCase());

// numbers
const point = (x, digits) => { const s = x.toFixed(digits); return lang === 'en' ? s : new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }).format(Number(s)); };
const trim = (x) => point(x, Number.isInteger(Math.round(x * 10) / 10) ? 0 : 1);   // one digit after the point, none when it is 0
export const num = (n) => whole.format(n);
// from: shorter only from here on; fine: below so many thousands with one digit after the point
export function short(n, { from = 1000, fine = 100 } = {}) {
  n = Math.floor(n); if (n < from) return String(n);
  return t('{n}k', { n: n / 1000 < fine ? trim(n / 1000) : String(Math.round(n / 1000)) });
}
export const far = (d) => (d < 1000 ? String(Math.round(d / 10) * 10) : t('{n}k', { n: point(d / 1000, 1) }));

// times, all from seconds
const two = (n) => String(n).padStart(2, '0');
export function clock(s, { hours = true } = {}) {
  s = Math.max(0, Math.floor(s)); const h = hours ? Math.floor(s / 3600) : 0, m = Math.floor(s / 60) - h * 60;
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
// a timer that races down (Phex: "do as timer showing milliseconds and moving rapid down"), so nobody reads it as a time of day:
// its two halves, '7:40' and '.28'; the second is drawn small and changes every frame
export function race(s, how) { s = Math.max(0, s); return [clock(s, how), `.${two(Math.floor(s * 100 + 1e-6) % 100)}`]; }
// a time of day, always 24 hours: on this phone, or in UTC
export function timeOfDay(at, { utc = false } = {}) { const d = new Date(at); return `${two(utc ? d.getUTCHours() : d.getHours())}:${two(utc ? d.getUTCMinutes() : d.getMinutes())}`; }
export const countdown = (s, how) => clock(Math.ceil(s), how);
export function left(s) { s = Math.max(0, Math.ceil(s)); return s >= 3600 ? t('{n} h', { n: `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}` }) : clock(s); }
const unit = (n, u, tight) => t(tight ? `{n}${{ min: 'm' }[u] ?? u}` : `{n} ${u}`, { n });
// one unit: how long something takes. tight: '1.5h' and '25m' where there is little room
export const span = (s, { tight = false } = {}) => (s >= 3600 ? unit(trim(s / 3600), 'h', tight) : unit(Math.round(s / 60), 'min', tight));
// the two biggest units: how long until then. Without seconds the minutes are rounded up
export function wait(s, { tight = false, seconds = true } = {}) {
  s = Math.max(0, Math.ceil(s)); if (!seconds) s = Math.ceil(s / 60) * 60;
  const m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24), u = (n, x) => unit(n, x, tight);
  return d ? `${u(d, 'd')} ${u(h % 24, 'h')}` : h ? `${u(h, 'h')} ${u(m % 60, 'min')}` : !seconds ? u(m, 'min') : m ? `${u(m, 'min')} ${u(s % 60, 's')}` : u(s, 's');
}
export function ago(s) {
  const m = Math.max(0, Math.floor(s / 60));
  return m < 1 ? t('just now') : t('{time} ago', { time: m < 60 ? unit(m, 'min') : m < 1440 ? unit(Math.floor(m / 60), 'h') : unit(Math.floor(m / 1440), 'd') });
}
// in the phone's own way of writing until another language is chosen
export const when = (at) => new Date(at).toLocaleString(lang === 'en' ? [] : lang, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const SAID = ['title', 'aria-label', 'placeholder', 'alt'];
export function translate(el) {
  if (lang === 'en') return el;
  const walk = el.ownerDocument.createTreeWalker(el, 5);   // elements and texts
  for (let n = walk.currentNode; n; n = walk.nextNode()) {
    if (n.nodeType === 3) { const s = n.data.trim(), w = s && t(s); if (w !== s) n.data = n.data.replace(s, () => w); } else for (const a of SAID) if (n.hasAttribute(a)) n.setAttribute(a, t(n.getAttribute(a)));
  }
  return el;
}

if (globalThis.POINTELLA_WORDS) setLanguage(globalThis.POINTELLA_WORDS.id, globalThis.POINTELLA_WORDS.words);
