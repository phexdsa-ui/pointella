// The Character designer's Story (docs/designer.md, "The story"): who somebody is, their chapters, each line with its mood and its voice, and what
// Future says before a chapter. What a story is, its check and its words for an AI: src/story/tale.js. It lives in the character's file.
//   createTale({ box, who, file, save, remember, locked, tip, told })
//     who() the character's id   file() their file, or undefined   save(file) keeps it   remember() one step for Undo   locked() only to look at
//     tip(text, bad)   told(): something changed
//   .show() draws it when it differs from what stands there   .go(chapter | 'core', line)   .sum() a few words on it   .close() no voice any more   .found() its check
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { moodOf } from '../../src/chars/talk.js';
import { createVoice, hasVoice } from '../../src/chars/voice.js';
import { PRESETS } from '../../src/plugins/presets.js';
import { CORE, LIMITS, MOODS, briefTale, checkTale, madeTale, notThis, readAnswer, sameTale, taleOf, toDo, withTale } from '../../src/story/tale.js';
import { dotIcon } from '../../ui/icons.js';
import { moodFace } from '../../ui/mood-face.js';
import { disc, tile } from '../../ui/workshop.js';
import { lit } from '../../ui/viewer.js';
import { CANT_COPY, copyText, recall } from '../../ui/desk.js';

const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const grow = (a) => { a.style.height = 'auto'; a.style.height = `${a.scrollHeight}px`; }, clean = (x) => x.replace(/[<>\n]/g, ' '), some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function createTale({ box, who, file, save, remember, locked, tip, told }) {
  const voice = createVoice({ base: '../', shapes: false }), before = new Map(); // before: each one's story before an AI's answer, for "Not this"
  let at = 'core', open = null, is = '', turn = 0, tale = null; // at: what is open, 'core' or a chapter's number; open: the line whose shelf is open
  const name = () => RIGGED[who()].title, now = () => taleOf(who(), file()), chapter = () => tale.chapters[at], made = () => madeTale(who());
  const sign = () => JSON.stringify([who(), at, open, locked(), tale]), keep = () => { save(withTale(file(), who(), tale)); is = sign(); told(); };
  const put = (next, line = open) => { if (locked()) return; hush(); remember(); tale = next; open = line; keep(); draw(); };
  const chapters = (fn) => ({ ...tale, chapters: fn(tale.chapters.slice()) }), lines = (fn) => chapters((C) => { C[at] = { ...C[at], lines: fn(C[at].lines.slice()) }; return C; });
  const part = (n) => box.querySelector(`[data-line="${n}"] textarea`);

  // ---- hearing it
  function hush() { turn++; voice.stop(); for (const r of box.querySelectorAll('.now')) r.classList.remove('now'); lit(box.querySelector('[data-do="hear"]') ?? el('i'), false); }
  async function say(list) { // [{ id, text, row }], one after the other
    hush(); voice.unlock(); const mine = turn, all = list.filter((x) => hasVoice(x.id, x.text)); if (!all.length) return tip('New words have no voice until they are in the game', true);
    if (list.length > 1) lit(box.querySelector('[data-do="hear"]'), true);
    for (const x of all) {
      const line = await voice.play(x.id, x.text); if (mine !== turn) { line?.stop(); return; } if (!line) { tip('This voice could not be played here', true); break; }
      const row = x.row(); row?.classList.add('now'); while (mine === turn && !line.done()) await new Promise((r) => setTimeout(r, 60)); row?.classList.remove('now'); if (mine !== turn) return;
    }
    hush();
  }
  const rowOf = (n) => () => box.querySelector(`[data-line="${n}"]`);

  // ---- a field: one step back for all that is written in one go
  function field({ value, word, hint, most, set, enter, empty }) {
    const a = el('textarea'); a.rows = 1; a.value = value; a.maxLength = most; a.placeholder = hint ?? ''; a.setAttribute('aria-label', word); a.readOnly = locked(); let first = true;
    a.onfocus = () => { first = true; };
    a.oninput = () => { if (locked()) return; if (first) { remember(); first = false; } grow(a); set(clean(a.value)); keep(); notes(); };
    a.onkeydown = (e) => { if (e.isComposing || locked()) return; if (e.key === 'Enter') { e.preventDefault(); if (enter) enter(); else a.blur(); } else if (e.key === 'Backspace' && !a.value && empty) { e.preventDefault(); empty(); } };
    return a;
  }
  const labelled = (word, ...all) => { const r = el('div', 'say'); r.append(el('span', '', word), ...all); return r; };
  const ear = (id, text, row) => { const b = el('button', 'ear'); b.type = 'button'; b.setAttribute('aria-label', 'Hear it'); dotIcon(b, 'hear'); b.onclick = () => say([{ id, text: text(), row }]); return b; };

  // ---- what is open
  function drawCore() {
    const out = Object.entries(CORE).map(([k, word]) => labelled(word, field({ value: tale.core[k], word, most: LIMITS.core, hint: 'In a few words', set: (v) => { tale.core = { ...tale.core, [k]: v }; } })));
    if (tale.chapters.length) for (const k of [0, 1]) { const r = labelled('Future, when they wait', field({ value: tale.again[k] ?? '', word: `Future, when they wait, ${k + 1}`, most: LIMITS.text, hint: 'No hurry, and no push', set: (v) => { const A = [tale.again[0] ?? '', tale.again[1] ?? '', ...tale.again.slice(2)]; A[k] = v; tale.again = A; } }), ear('future', () => (tale.again[k] ?? '').trim(), () => r)); out.push(r); }
    else out.push(el('p', '', `${name()} tells no story yet. Tap the plus for the first chapter`));
    return out;
  }
  function drawLine(l, n) {
    const r = el('div', `line${open === n ? ' on' : ''}`), m = el('button', 'mood'), c = el('canvas'), mood = l.mood ?? moodOf(l.text); r.dataset.line = n; m.type = 'button'; m.setAttribute('aria-label', `Line ${n + 1}: mood, ${PRESETS[mood].label}`); m.setAttribute('aria-expanded', open === n); moodFace(c, mood); m.append(c);
    m.onclick = () => { if (locked()) return; open = open === n ? null : n; draw(); rowOf(n)()?.scrollIntoView({ block: 'nearest' }); };
    const a = field({ value: l.text, word: `Line ${n + 1}`, most: LIMITS.text, hint: `What ${name()} says`, set: (v) => { const { by, ...was } = chapter().lines[n]; chapter().lines[n] = { ...was, text: v }; if (!was.mood) moodFace(c, moodOf(v)); }, enter: () => add(n), empty: chapter().lines.length > 1 ? () => { drop(n); part(Math.max(0, n - 1))?.focus(); } : null });
    const mid = el('div'); mid.append(a, el('em')); r.append(mid, ear(who(), () => chapter().lines[n].text.trim(), rowOf(n)), m); if (open === n) r.append(shelf(l, n, mood)); return r;
  }
  function shelf(l, n, mood) { // the line's moods, and where it goes
    const s = el('div', 'tiles'), L = chapter().lines, pic = (b, icon) => { const i = el('span', 'ic'); dotIcon(i, icon); b.firstChild.replaceWith(i); return b; };
    const t = (word, data, go) => { const b = tile('tile', word, data, go); b.lastChild.remove(); return b; }, swap = (k) => put(lines((A) => { [A[n], A[k]] = [A[k], A[n]]; return A; }), k);
    if (l.by) s.append(pic(t('Keep', { act: 'keep' }, () => put(lines((A) => { const { by, ...x } = A[n]; A[n] = x; return A; }), null)), 'ok'), pic(t('Not this', { act: 'not' }, () => put(notThis(tale, at, n, before.get(who())), null)), 'nope'));
    for (const id of MOODS) { const b = t(PRESETS[id].label, { mood: id }, () => put(lines((A) => { A[n] = { ...A[n], mood: id }; return A; }), null)); moodFace(b.firstChild, id); lit(b, id === mood); s.append(b); }
    if (n) s.append(pic(t('Earlier', { act: 'up' }, () => swap(n - 1)), 'raise')); if (n < L.length - 1) s.append(pic(t('Later', { act: 'down' }, () => swap(n + 1)), 'lower')); s.append(pic(t('Take out', { act: 'out' }, () => drop(n)), 'takedown')); return s;
  }
  function add(n) { if (chapter().lines.length >= LIMITS.lines) return tip(`A chapter has at most ${LIMITS.lines} lines`, true); put(lines((A) => { A.splice(n + 1, 0, { text: '' }); return A; }), null); part(n + 1)?.focus(); }
  const drop = (n) => { put(lines((A) => A.filter((_, k) => k !== n)), null); tip('The line is out. Undo brings it back'); };
  function inScene() { // the scene that stands in the scene editor on this device (docs/story-scene.md, "Chapters in a scene")
    const f = recall('pointella.scene-editor'), s = f?.shows, n = (Array.isArray(f?.scene?.lines) ? f.scene.lines : []).filter((l) => l?.from?.who === who() && l.from.chapter === at).length, shows = s?.who === who() && s.chapter === at;
    return shows || n ? [el('p', 'scene', `The scene "${f.title}" ${shows ? 'shows this chapter' : `has ${n === 1 ? 'a line' : `${n} lines`} of it`}`)] : [];
  }
  function drawChapter() {
    const C = chapter(), next = el('button', 'next', 'Write the next line'); next.type = 'button'; next.onclick = () => add(C.lines.length - 1);
    const call = labelled('Future says before it', field({ value: C.call, word: 'Future says before it', most: LIMITS.text, hint: 'What she noticed, never the story itself', set: (v) => { chapter().call = v; } }), ear('future', () => chapter().call.trim(), () => call));
    return [labelled('Title', field({ value: C.title, word: 'Title', most: LIMITS.title, hint: 'A short name', set: (v) => { chapter().title = v; box.querySelector(`[data-go="${at}"] span`).textContent = v || 'No title'; } })), call, ...C.lines.map(drawLine), ...(locked() ? [] : [next]), ...inScene()];
  }
  function drawWay() { // who they are, the chapters, one more
    const way = el('div', 'tiles way'), key = (big, small, go, data) => { const b = el('button', 'tile'); b.type = 'button'; b.append(el('b', '', big), el('span', '', small)); b.onclick = go; Object.assign(b.dataset, data); way.append(b); return b; };
    lit(key(name(), 'Who they are', () => T.go('core'), { go: 'core' }), at === 'core'); tale.chapters.forEach((c, i) => lit(key(String(i + 1), c.title || 'No title', () => T.go(i), { go: i }), at === i));
    if (!locked() && tale.chapters.length < LIMITS.chapters) key('+', 'One more', () => { at = tale.chapters.length; put({ ...tale, chapters: [...tale.chapters, { title: '', call: '', lines: [{ text: '' }] }] }, null); box.querySelector('.say textarea')?.focus(); }, { act: 'chapter' }); return way;
  }
  const DO = {
    hear: ['Hear it', 'hear', () => { if (box.querySelector('[data-do="hear"]').classList.contains('on')) return hush(); return say(chapter().lines.map((l, n) => ({ id: who(), text: l.text.trim(), row: rowOf(n) }))); }],
    brief: ['Copy for AI', 'copy', async () => { const text = T.brief = briefTale(who(), tale); if (await copyText(text)) tip('Copied with our rules. Give it to Claude, copy the answer, then tap Paste'); else tip(CANT_COPY, true); }],
    paste: ['Paste', 'mail', async () => { let text; try { text = await navigator.clipboard.readText(); } catch { return tip('This browser does not let the page read what you copied', true); } T.answer(text); }],
    reset: ['As in the game', 'reset', () => { if (sameTale(tale, made())) return tip('It is as in the game: nothing to take back'); put(made(), null); tip('As in the game again. Undo brings yours back'); }],
    out: ['Take out', 'takedown', () => { const c = at; at = Math.max(0, c - 1); if (tale.chapters.length === 1) at = 'core'; put(chapters((C) => C.filter((_, k) => k !== c)), null); tip('The chapter is out. Undo brings it back'); }],
  };
  function drawDo() { const d = el('div', 'discs'); for (const id of locked() ? (at === 'core' ? [] : ['hear']) : at === 'core' ? ['brief', 'paste', 'reset'] : ['hear', 'brief', 'paste', 'reset', 'out']) { const b = el('button', 'pt-disc'), [word, icon, go] = DO[id]; d.append(disc(b, word, icon, go, { do: id })); } return d; }
  function notes() { // under each line what the check says; what has no voice yet
    const F = T.found(), voices = new Set(toDo(who(), tale).record.map((r) => `${r.chapter} ${r.line}`));
    for (const r of box.querySelectorAll('[data-line]')) { const n = +r.dataset.line, l = chapter().lines[n], f = F.find((x) => x.at?.chapter === at && x.at.line === n), mute = voices.has(`${at} ${n}`), em = r.querySelector('em'); em.textContent = [l.by && 'From Claude', f && (l.text.trim() ? `long, ${l.text.length} letters` : 'no words yet'), mute && 'new: no voice yet'].filter(Boolean).join(' · '); em.className = f ? 'bad' : l.by ? 'ai' : ''; r.querySelector('.ear').classList.toggle('none', mute || !l.text.trim()); }
    const d = el('p', 'sum', T.sum(true)); box.querySelector('.sum')?.replaceWith(d); d.classList.toggle('bad', F.length > 0);
  }
  function draw() {
    if (at !== 'core' && !tale.chapters[at]) at = 'core'; const body = el('div', 'body'), had = box.querySelector('.body'), top = had?.dataset.at === `${who()} ${at}` ? had.scrollTop : 0, left = box.querySelector('.way')?.scrollLeft ?? 0; body.dataset.at = `${who()} ${at}`;
    body.append(...(at === 'core' ? drawCore() : drawChapter()), el('p', 'sum'), drawDo()); const way = drawWay(); box.replaceChildren(way, body); for (const a of box.querySelectorAll('textarea')) grow(a); body.scrollTop = top; way.scrollLeft = left; way.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); notes(); is = sign();
  }
  let wide = 0; new ResizeObserver(() => { if (box.clientWidth === wide) return; wide = box.clientWidth; for (const a of box.querySelectorAll('textarea')) grow(a); }).observe(box); // other lines break: other heights
  const T = {
    get at() { return at; }, get tale() { return tale; }, get hearing() { return voice.playing?.text ?? null; }, brief: null,
    show() { if (!who()) return; tale = now(); if (sign() !== is || !box.firstChild) { hush(); if (open !== null && !tale.chapters[at]?.lines[open]) open = null; draw(); } },
    go(to, line = null) { hush(); at = to; open = null; tale = now(); draw(); box.querySelector('.body').scrollTop = 0; if (line !== null) part(line)?.focus(); },
    answer(text) { const r = readAnswer(text, tale); if (r.error) return tip(r.error, true); before.set(who(), structuredClone(tale)); put(r.tale, null); const n = tale.chapters.reduce((k, c) => k + c.lines.filter((l) => l.by).length, 0); return tip(n ? `${some(n, 'line')} from Claude. Tap a line's mood to keep it, or not` : 'Nothing new in it'); },
    found: () => checkTale(who(), now()), close() { hush(); },
    sum(all = false) { const t = now(), F = T.found(); return F.length ? (all ? F.map((f) => f.what).join('. ') : F[0].what) : sameTale(t, made()) ? (t.chapters.length ? `${some(t.chapters.length, 'chapter')}, as in the game` : 'No story yet') : 'Changed, and ready for the game'; },
  };
  return T;
}
