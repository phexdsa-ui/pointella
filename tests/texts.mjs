// Every text of Last Man Standing that a player reads, and what a language misses (docs/lms/languages.md).
//   node tests/texts.mjs              what is missing or left over in each language, and calls whose text can't be read here
//   node tests/texts.mjs --list       every text, as JSON: { text: null, or 2 for one with a number: it has plural forms }
//   node tests/texts.mjs --missing de as JSON, what German still needs
// tests/check-lists.mjs uses it: GitHub fails while a language misses a text (Phex: "Korean, Polish, French, German, Russian and
// Vietnamese as first"; every new text comes in all of them).
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EXTRA } from '../games/lms/lang/extra.js';
import { REPAIR_LINES } from '../src/story/repair-lines.js';
import { CREW_STORIES } from '../src/story/crew-stories.js';
import { callLines } from '../src/story/future-calls.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');
const js = (dir) => readdirSync(ROOT + dir).filter((f) => f.endsWith('.js')).map((f) => `${dir}/${f}`);
export const LANGS = readdirSync(`${ROOT}games/lms/lang`).filter((f) => /^[a-z]{2}\.js$/.test(f)).map((f) => f.slice(0, 2));
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' };
const plain = (s) => s.replace(/&(\w+);/g, (all, k) => ENTITIES[k] ?? all);
const wordy = (s) => /[A-Za-z]{2}/.test(s.replace(/\{\w+\}|:\w+:/g, '')) || /^[a-z]$/i.test(s);
const unquote = (s) => s.slice(1, -1).replace(/\\(u\{?([0-9a-f]+)\}?|n|[^])/gi, (all, c, hex) => (hex && c[0] === 'u' ? String.fromCodePoint(parseInt(hex, 16)) : c === 'n' ? '\n' : c));

// where a string or template that starts at i ends
function past(s, i) {
  const q = s[i]; i++;
  while (i < s.length && s[i] !== q) {
    if (s[i] === '\\') i++;
    else if (q === '`' && s[i] === '$' && s[i + 1] === '{') { i += 2; for (let d = 1; d && i < s.length; i++) { if ('\'"`'.includes(s[i])) i = past(s, i) - 1; else if (s[i] === '{') d++; else if (s[i] === '}') d--; } continue; }
    i++;
  }
  return i + 1;
}
// the arguments of a call, from behind its bracket
function args(s, i) {
  const out = []; let from = i, d = 0;
  for (; i < s.length; i++) {
    if ('\'"`'.includes(s[i])) { i = past(s, i) - 1; continue; }
    if ('([{'.includes(s[i])) d++;
    else if (')]}'.includes(s[i])) { if (!d) break; d--; } else if (s[i] === ',' && !d) { out.push(s.slice(from, i).trim()); from = i + 1; }
  }
  out.push(s.slice(from, i).trim()); return out;
}
const literal = (a) => /^(['"])/.test(a ?? '') && past(a, 0) === a.length;
const uncomment = (s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/^\s*\/\*[^]*?\*\//gm, '');

// a page's or a window's fixed words: between its tags, and its titles, hints and placeholders
export function inHtml(html) {
  html = html.replace(/<!--[^]*?-->/g, '').replace(/<(script|style)\b[^]*?<\/\1>/g, '');
  const out = [...html.matchAll(/\b(?:title|aria-label|placeholder|alt)="([^"$]+)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/>([^<>]+)</g)) if (!/[$`{}]|=>/.test(m[1])) out.push(m[1].trim());
  return out.map(plain).filter(wordy);
}
// the texts of a file's t() and tn() calls; odd: calls whose text isn't written there
export function inCode(src) {
  const out = new Map(), odd = []; src = uncomment(src);
  const names = { t: [], tn: [] };
  for (const m of src.matchAll(/import \{([^}]*)\} from '[^']*text\.js'/g)) for (const x of m[1].split(',')) { const [a, b = a] = x.trim().split(' as '); names[a]?.push(b); }
  for (const kind of ['t', 'tn']) for (const name of names[kind]) for (const m of src.matchAll(new RegExp(`(?<![\\w.$'])${name}\\(`, 'g'))) {
    const a = args(src, m.index + m[0].length), one = kind === 't' ? a[0] : a[1];
    if (literal(one)) { const k = unquote(one); if (kind === 'tn') out.set(k, 2); else if (!out.has(k)) out.set(k, null); } else odd.push(src.slice(m.index, m.index + 60).split('\n')[0]);
  }
  for (let i = 0; i < src.length; i++) if (src[i] === '\'' || src[i] === '"') i = past(src, i) - 1; else if (src[i] === '`') { const e = past(src, i), s = src.slice(i, e); if (/<\w+[\s>]/.test(s)) for (const k of inHtml(s)) if (!out.has(k)) out.set(k, null); i = e - 1; }
  return { out, odd };
}
// what the server says: its answers, its lines in mails and chats. A gap is {a}, {b} ... in the order they stand
export function inServer(src) {
  const out = []; src = uncomment(src);
  const take = (a) => { if (literal(a)) out.push(unquote(a)); else if (a?.[0] === '`' && past(a, 0) === a.length) { let n = 0, s = '', i = 1; while (i < a.length - 1) if (a[i] === '$' && a[i + 1] === '{') { let d = 1, j = i + 2; for (; d; j++) { if ('\'"`'.includes(a[j])) j = past(a, j) - 1; else if (a[j] === '{') d++; else if (a[j] === '}') d--; } s += `{${'abcdef'[n++]}}`; i = j; } else s += a[i++]; out.push(s); } };
  for (const m of src.matchAll(/\bno\(/g)) take(args(src, m.index + 3)[0]);
  for (const m of src.matchAll(/\baway\(/g)) take(args(src, m.index + 5)[1]);
  for (const m of src.matchAll(/\btellThing\(/g)) take(args(src, m.index + 10)[2]);
  for (const m of src.matchAll(/\bmail\.event\(/g)) take(args(src, m.index + 11)[2]);
  for (const m of src.matchAll(/\b(?:why|said|text|title):\s*(?=['`])/g)) { const i = m.index + m[0].length; take(src.slice(i, past(src, i))); }
  return out.filter(wordy);
}

export const CODE = () => [...js('games/lms'), 'ui/text.js', 'ui/window.js', 'src/chars/gear/gear.js', 'src/audio/music.js'].filter((f) => !/\/(galaxy-shape|brawl-door)\.js$/.test(f));
export function texts() {
  const all = new Map(), odd = [], add = (k, v = null) => { if (v || !all.has(k)) all.set(k, v); };
  for (const f of CODE()) { const { out, odd: o } = inCode(read(f)); for (const [k, v] of out) add(k, v); odd.push(...o.map((x) => `${f}: ${x}`)); }
  for (const k of inHtml(read('games/lms.html'))) add(k);
  for (const f of js('server/lms')) for (const k of inServer(read(f))) add(k);
  for (const k of EXTRA) add(k);
  for (const [, line, task] of Object.values(REPAIR_LINES)) { add(line); add(task); }   // the crew at the start, shown with t(line)
  for (const c of Object.values(CREW_STORIES).flat()) { add(c.title); c.lines.forEach((l) => add(l)); }   // the crew's stories, too
  callLines('future').forEach((l) => add(l));   // and who points you to them
  return { all, odd };
}
// a language's table, read as data
export const table = (id) => { const src = read(`games/lms/lang/${id}.js`); return JSON.parse(src.slice(src.indexOf('{', src.indexOf('words')), src.lastIndexOf('}', src.lastIndexOf('}') - 1) + 1)); };

const gaps = (s) => [...new Set(String(s).match(/\{\w+\}/g) ?? [])].sort().join(' ');
const icons = (s) => [...new Set(String(s).match(/:[a-z]\w*:/g) ?? [])].sort().join(' ');
export function textProblems(id, words, all) {
  const out = [], forms = new Intl.PluralRules(id).resolvedOptions().pluralCategories;
  for (const [k, kind] of all) {
    const w = words[k]; if (w === undefined) { out.push(`${id}: no "${k}"`); continue; }
    if (kind === 2) { for (const f of forms) if (typeof w?.[f] !== 'string') out.push(`${id}: "${k}" has no form "${f}"`); } else if (typeof w !== 'string') { out.push(`${id}: "${k}" is no text`); continue; }
    for (const s of kind === 2 ? Object.values(w ?? {}) : [w]) {
      const g = gaps(s).split(' ').filter((x) => x), have = gaps(k).split(' ');
      if (g.some((x) => !have.includes(x)) || (kind !== 2 && g.join(' ') !== gaps(k))) out.push(`${id}: "${k}" has other gaps: "${s}"`);
      if (icons(s) !== icons(k)) out.push(`${id}: "${k}" has other icons: "${s}"`);
    }
  }
  for (const k of Object.keys(words)) if (!all.has(k)) out.push(`${id}: "${k}" is no text of the game any more`);
  return out;
}
export const allProblems = () => { const { all } = texts(); return LANGS.flatMap((id) => textProblems(id, table(id), all)); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { all, odd } = texts(), [how, id] = process.argv.slice(2);
  if (how === '--list') console.log(JSON.stringify(Object.fromEntries(all), null, 1));
  else if (how === '--missing') { const have = LANGS.includes(id) ? table(id) : {}; console.log(JSON.stringify(Object.fromEntries([...all].filter(([k]) => have[k] === undefined)), null, 1)); } else {
    const bad = allProblems(); console.log(`${all.size} texts, ${LANGS.length} languages, ${bad.length} problems`); for (const b of bad.slice(0, 60)) console.log(b);
    console.log(`Calls whose text is in games/lms/lang/extra.js or in a list: ${odd.length}`); for (const o of odd) console.log(`  ${o}`);
  }
}
