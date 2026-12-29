// The Pointella studio (games/studio.html, docs/studio.md): a preview, one set of tools for every piece, the world as a tree, the values of what
// is picked, and Claude's console. ?piece=interior|galaxy|...   Tests read window.__studio.
// A tool that has moved in (moved: true) is opened with ?in=studio and offers window.studioTool (what it is asked for: games/studio/interior.js);
// the others open as they are, with their own keys, until they move in too.
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { fullKey } from '../../ui/fullscreen.js';
import { CANT_COPY, copyText, onFile, recall, saveText, store } from '../../ui/desk.js';
import { createLift } from '../../ui/workshop.js';
import { connect } from './bridge.js';

const PIECES = [
  { id: 'galaxy', title: 'Galaxy', icon: 'galaxy', page: 'galaxy-designer.html', moved: true }, { id: 'system', title: 'Star system', icon: 'planet', page: 'system-designer.html', moved: true },
  { id: 'interior', title: 'Station', icon: 'station', page: 'interior-designer.html', moved: true }, { id: 'ship', title: 'Ship', icon: 'ships', page: 'ship-designer.html', moved: true },
  { id: 'character', title: 'Character', icon: 'people', page: 'designer.html', moved: true }, { id: 'face', title: 'Face', icon: 'face', page: 'face.html' },
  { id: 'scene', title: 'Scene', icon: 'film', page: 'scene-editor.html', moved: true }, { id: 'battle', title: 'Battle', icon: 'attack', page: 'battle-sim.html', moved: true }];
// the same nine for everything; a way is what a finger does in the picture, the others act at once
const TOOLS = [{ id: 'pick', word: 'Pick', icon: 'target', key: 'v', way: true }, { id: 'move', word: 'Move', icon: 'moves', key: 'g', way: true }, { id: 'turn', word: 'Turn', icon: 'turn', key: 'r', way: true }, { id: 'size', word: 'Size', icon: 'range', key: 's', way: true }, { id: 'paint', word: 'Paint', icon: 'paint', key: 'p', way: true }, null,
  { id: 'add', word: 'Add', icon: 'plus', key: 'a' }, { id: 'double', word: 'Double', icon: 'copy', key: 'd' }, { id: 'remove', word: 'Remove', icon: 'takedown', key: 'delete' }, null, { id: 'story', word: 'Story', icon: 'chat', key: 't' }];
const $ = (id) => document.getElementById(id), app = $('app'), frame = $('frame'), q = new URLSearchParams(location.search), KEEP = 'pointella.studio', kept = recall(KEEP, {}), phone = matchMedia('(max-width: 859px), (max-height: 480px) and (orientation: landscape)');
const S = window.__studio = { piece: null, tool: null, ready: false, bridge: null, mocks: [], mock: null, shelf: false, claude: 'none', told: null }, keep = () => store(KEEP, { piece: S.piece.id, talk: app.classList.contains('talk'), side: app.classList.contains('side') });

// ---- small makers
const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; e.append(...kids); return e; };
function key(icon, word, go, { on, shown = false, title = word, off = false, id } = {}) { const b = el('button', on ? 'on' : ''); if (icon) dotIcon(b, icon); if (shown) b.append(el('span', 'word', word)); b.title = title; b.setAttribute('aria-label', word); if (on !== undefined) b.setAttribute('aria-pressed', !!on); b.disabled = off; if (id) b.dataset.key = id; b.onclick = go; return b; }
const sep = () => el('i', 'sep'), one = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// a bar is only built anew when it says something else: a key under a finger stays the same key
const drawn = new Map(); function fill(box, is, make) { const s = JSON.stringify(is); if (drawn.get(box) === s) return; const had = box.contains(document.activeElement) ? document.activeElement.dataset.key : null, x = box.scrollLeft, y = box.scrollTop; drawn.set(box, s); box.replaceChildren(...make()); box.scrollLeft = x; box.scrollTop = y; if (had) [...box.querySelectorAll('[data-key]')].find((b) => b.dataset.key === had)?.focus({ preventScroll: true }); }

// ---- a line for people, gone after a while unless something is wrong
let sayEnd = 0; function say(text, bad = false) { clearTimeout(sayEnd); $('said').textContent = text ?? ''; $('said').classList.toggle('bad', bad); $('said').hidden = !text || !$('mocks').hidden; if (text && !bad) sayEnd = setTimeout(() => { $('said').hidden = true; }, 4200); }

// ---- the preview: one piece at a time
let turn = 0; const PASS = ['room', 'seed', 'galaxy', 'system', 'region', 'style', 'ship', 'mode', 'voice', 'full', 'test', 'ships', 'team', 'who', 'gear', 'pose']; // what the studio's address may say about the piece it opens with
function openPiece(id, at = '') { // at: more for its address, as another piece says it
  const P = PIECES.find((p) => p.id === id) ?? PIECES[2], me = ++turn; if (S.piece === P && !at) return; S.piece = P; S.tool = null; S.ready = false; S.mock = null; S.shelf = false; sheet(null); say(null); keep();
  const extra = q.get('px') ? `px=${q.get('px')}&crew=0` : ''; frame.src = `${P.page}?${P.moved ? 'in=studio&' : ''}${me === 1 && P.id === q.get('piece') ? PASS.filter((k) => q.has(k)).map((k) => `${k}=${encodeURIComponent(q.get(k))}&`).join('') : ''}${at && `${at}&`}${extra}`; draw();
  frame.onload = () => { if (me !== turn) return; const w = frame.contentWindow; w.addEventListener('keydown', onKey); if (!P.moved) { S.ready = true; return draw(); }
    const wait = () => { if (me !== turn) return; const t = w.studioTool; if (!t?.ready) return void setTimeout(wait, 60); S.tool = t; S.ready = true; let last = null; t.on(() => { if (me !== turn) return; if (t.asks) { S.shelf = t.asks === 'add'; t.asks = null; } if (t.said !== last) { last = t.said; say(last?.text, last?.bad); } draw(); send(); }); draw(); send(true); showMocks(); }; wait(); };
}

// ---- the tools
function use(id) {
  const t = S.tool, T = TOOLS.find((x) => x?.id === id); if (!t || !can(id)) return; if (T.way) { t.setWay(id); if (S.shelf) S.shelf = false; } else if (id === 'add') S.shelf = !S.shelf; else if (id === 'double') t.double(); else if (id === 'remove') t.remove(); else { if (phone.matches) sheet('props', true); draw(); $('story')?.focus(); return; } draw();
}
const can = (id) => { const t = S.tool; if (!t || t.looking) return false; return id === 'add' ? t.canAdd() : id === 'double' || id === 'remove' ? t.can(id) : true; };
function onKey(e) {
  const at = e.target, typing = at?.closest?.('input, textarea, select, .xterm'); if (e.isComposing || typing) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && !e.altKey) { if (k === 'z' && !e.shiftKey) { e.preventDefault(); S.tool?.undo(); } else if (k === 's' && S.tool) { e.preventDefault(); save(); } return; } if (e.altKey || !S.tool) return;
  if (k === 'escape') { if (S.shelf) { S.shelf = false; draw(); } else S.tool.let(); return; } const T = TOOLS.find((x) => x && (x.key === k || (x.id === 'remove' && k === 'backspace'))); if (T) { e.preventDefault(); use(T.id); }
}
addEventListener('keydown', onKey);
const save = () => { const t = S.tool.text(), f = JSON.parse(t); S.saved = t; say(`Saved as ${saveText(`${f.id}-${S.piece.id}.json`, t)}`); };
onFile($('open'), async (text, name) => { const e = S.tool?.take(text); if (e) say(`${name}: ${e}`, true); });

// ---- the sheets of a phone
function sheet(id, stay = false) { if (!id || (app.dataset.sheet === id && !stay)) delete app.dataset.sheet; else app.dataset.sheet = id; if (id === 'con') app.classList.add('talk'); if (S.piece) { draw(); fit(); } }

// ---- drawing all of it from what the tool says
function draw() {
  const t = S.tool, P = S.piece, looking = !!t?.looking, p = t?.picked(), way = t?.way;
  document.title = `${t?.title ?? P.title} · Pointella studio`; $('name').children[0].textContent = t?.title ?? P.title; $('name').children[1].textContent = t ? (t.tree().find((n) => n.open)?.title ?? '') : S.ready ? 'with its own keys for now' : 'opening…';
  fill($('file'), [!!t, t?.steps > 0], () => [key('store', 'Open', () => $('open').click(), { off: !t, title: 'Open a file', id: 'open' }), key('save', 'Save', save, { off: !t, title: 'Save as a file (Ctrl+S)', id: 'save' }), Object.assign(key('copy', 'Copy', async () => say(await copyText(S.tool.text()) ? 'Copied: paste it anywhere' : CANT_COPY), { off: !t, title: 'Copy the piece as text', id: 'copy' }), { className: 'pc' }), key('undo', 'Undo', () => S.tool.undo(), { off: !(t?.steps > 0), title: 'One step back (Ctrl+Z)', id: 'undo' })]);
  fill($('tools'), [way, S.shelf, TOOLS.map((x) => x && can(x.id))], () => TOOLS.map((x) => (x ? key(x.icon, x.word, () => use(x.id), { shown: true, on: x.way ? !S.shelf && way === x.id : x.id === 'add' ? S.shelf : undefined, off: !can(x.id), title: `${x.word} (${x.key === 'delete' ? 'Del' : x.key.toUpperCase()})`, id: x.id }) : sep())));
  const nodes = t?.tree() ?? []; fill($('tree').querySelector('.body'), [P.id, nodes], () => PIECES.flatMap((x) => { const mine = x === P && t; return mine ? nodes.map((n) => node(n, () => { t.go(n.id); if (phone.matches && !n.place) sheet(null); })) : [node({ id: x.id, title: x.title, icon: x.icon, depth: 0, on: x === P }, () => openPiece(x.id))]; }));
  { const on = nodes.find((n) => n.on)?.id; if (on !== S.at) { S.at = on; $('tree').querySelector('.node.on')?.scrollIntoView({ block: 'nearest' }); } }
  const O = t && !looking ? t.options() : []; fill($('opts'), [O, way === 'paint' && [t.brush, !!t.brushes], !!t, S.ready], () => (t ? [...(way === 'paint' ? [brush(t), sep()] : []), ...O.map((o) => option(t, o))] : [el('label', '', S.ready ? 'This tool has not moved in yet: its keys are in the picture' : 'Opening…')]));
  const V = t?.views() ?? []; $('cam').hidden = !V.length; fill($('cam'), V, () => V.map((v) => key(v.icon, v.word, () => t.view(v.id), { on: v.on, id: v.id })));
  drawShelf(t); drawProps(p, looking); drawMocks(); const C = t?.checks() ?? [], bad = C.filter((c) => c.how === 'wrong').length, fresh = nodes.filter((n) => n.fresh).length;
  fill($('foot'), [C.length, bad, fresh, S.claude, t?.steps, !!t], () => { const f = (c, x) => { const s = el('span', '', x); s.style.setProperty('--c', `var(--${c})`); return s; }; return [...(t ? [f(bad ? 'mood-coral' : C.length ? 'mood-amber' : 'mood-mint', C.length ? `${one(C.length, 'thing')} to look at` : 'All fits together'), ...(fresh ? [f('mood-lilac', `${fresh} new from Claude`)] : [])] : []), f(S.claude === 'running' ? 'mood-mint' : 'rim-strong', { running: 'Claude is here', ended: 'Claude has left', none: 'Claude: on the PC' }[S.claude]), el('em', '', 'Kept on this device')]; });
  fill($('dock'), app.dataset.sheet ?? '', () => [['tree', 'World', 'galaxy'], ['props', 'Values', 'modifier'], ['con', 'Claude', 'chat']].map(([id, w, ic]) => key(ic, w, () => sheet(id), { on: app.dataset.sheet === id, shown: true, id })));
  $('with').textContent = !t || S.claude === 'none' ? '' : `knows what is picked: ${p.title}`;
}
function node(n, go) { const b = key(n.icon, n.title, go, { shown: true, title: n.shut ? `${n.title}: opens at level ${n.shut}` : n.title, id: n.id }); b.className = `node${n.depth < 2 ? ' up' : ''}${n.on ? ' on' : ''}`; b.style.paddingLeft = `${8 + n.depth * 14}px`; if (n.on) b.setAttribute('aria-current', 'true'); if (n.shut) b.append(el('small', '', `level ${n.shut}`)); if (n.how) b.append(Object.assign(el('i', n.how), { title: 'To look at' })); if (n.fresh) b.append(Object.assign(el('i', 'fresh'), { title: 'New from Claude: nobody looked at it yet' })); return b; }
function option(t, o) {
  if (o.kind === 'steps') { const l = el('label', '', o.word), out = el('output', '', String(o.value)), step = (d) => { const b = key(d < 0 ? 'lower' : 'raise', `${o.word} ${d < 0 ? 'down' : 'up'}`, () => t.option(o.id, o.value + d), { off: d < 0 ? o.value <= o.min : o.value >= o.max, id: `${o.id} ${d}` }); return b; }; const g = el('div', 'tb', l, step(-1), out, step(1)); g.style.flex = 'none'; return g; }
  if (o.kind === 'pick') { const s = el('select'), l = el('label', '', o.word, s); s.dataset.key = o.id; for (const x of o.list) s.append(Object.assign(el('option', '', x.title), { value: x.id })); s.value = o.value; s.onchange = () => t.option(o.id, s.value); return l; }
  if (o.kind === 'find') { const i = el('input'), l = el('datalist'); i.type = 'text'; i.value = o.value; i.autocomplete = 'off'; i.dataset.key = o.id; i.setAttribute('aria-label', `${o.word}, by name or number`); l.id = 'found-names'; l.append(...o.list.map((x) => Object.assign(el('option'), { value: x }))); i.setAttribute('list', l.id); i.onfocus = () => i.select(); i.onchange = () => { t.option(o.id, i.value); i.value = t.options().find((x) => x.id === o.id).value; i.blur(); }; return el('label', '', o.word, i, l); }
  return key(o.icon, o.word, () => { const to = t.option(o.id); if (to) openPiece(to.piece, to.at); }, { on: o.on, off: !!o.off, shown: true, id: o.id });
}
function brush(t) {
  if (t.brushes) { const s = el('select'); s.id = 'brush'; for (const g of t.brushes()) { const o = el('optgroup'); o.label = g.title; o.append(...g.list.map((x) => Object.assign(el('option', '', x.title), { value: x.id }))); s.append(o); } s.value = t.brush; s.onchange = () => { t.brush = s.value; draw(); }; s.setAttribute('aria-label', 'What Paint gives'); return el('label', '', 'Brush', s); }
  const i = el('input'), l = el('label', '', 'Brush', i); i.type = 'color'; i.value = t.brush; i.id = 'brush'; i.setAttribute('aria-label', 'The colour Paint gives'); i.oninput = () => { t.brush = i.value; drawn.set($('opts'), JSON.stringify([t.options(), [t.brush, false], true, true])); }; l.append(el('span', '', t.hint ?? 'Tap a thing or the floor')); return l; }

// the shelf of things to add: tap, or drag one into the picture
let kind = null; const lift = createLift({ shelf: $('kit'), sheet: $('shelf'), ghost: $('ghost'), ready: () => !!S.tool, pick: (b) => b.dataset.key, begin: (id, c) => S.tool.picture(c, id), move: (id, x, y) => { const r = frame.getBoundingClientRect(); return S.tool.lift(id, x - r.left, y - r.top); }, drop: (id, good) => S.tool.drop(id, good) });
function drawShelf(t) {
  const on = S.shelf && !!t?.canAdd() && !t.looking; S.shelf = on; if (t) t.adding = on; $('shelf').hidden = !on; if (!on) return; const K = t.kinds(); if (!K.some((k) => k.id === kind)) kind = K[0].id; const kit = t.kit(kind);
  fill($('kinds'), [K, kind], () => K.map((k) => { const b = key(null, k.title, () => { kind = k.id; draw(); }, { shown: true, on: k.id === kind, id: k.id }); return b; }));
  fill($('kit'), kit, () => kit.map((k) => { const c = el('canvas'), b = el('button', '', c, el('b', '', k.title), ...(k.n ? [el('em', '', `${k.n} here`)] : [])); b.title = k.about; b.dataset.key = k.id; b.onclick = () => { if (!lift.just) t.add(k.id); }; t.picture(c, k.id); return b; }));
}

// the values of what is picked: a field somebody types in is left alone
let fields = [], shapeIs = '';
function drawProps(p, looking) {
  const box = $('props').querySelector('.body'); $('props').querySelector('h2').textContent = p?.title ?? S.piece.title; const is = JSON.stringify([S.piece.id, p && [p.title, p.thing, p.values.map((v) => [v.key, v.max])], S.tool?.tree().find((n) => n.on)?.id, looking]);
  if (is !== shapeIs) { shapeIs = is; fields = []; if (!p) { box.replaceChildren(el('p', 'about', S.ready ? 'This tool still has its values in the picture. It moves in later.' : '')); return; }
    const story = el('textarea'); story.id = 'story'; story.placeholder = 'What should people know about it?'; story.setAttribute('aria-label', 'Story'); story.disabled = looking; story.onchange = () => S.tool.set('story', story.value); fields.push({ i: story, get: (x) => x.story });
    box.replaceChildren(el('p', 'about', p.about), ...p.values.map((v) => { if (v.kind === 'text' || v.kind === 'pick') return wordy(v, looking); const all = v.kind === 'numbers' ? v.value.map((_, k) => k) : [null], row = el('div'), ins = all.map((k) => { const i = el('input'); i.setAttribute('aria-label', v.names ? `${v.word}, ${v.names[k]}` : v.word); i.dataset.key = v.key; i.disabled = looking; if (v.kind === 'colour') i.type = 'color'; else { i.type = 'number'; i.step = 'any'; i.inputMode = 'decimal'; if (v.min !== undefined) i.min = v.min; if (v.max !== undefined) i.max = v.max; } if (v.names) i.title = v.names[k];
      const give = (live) => { if (i.value === '') return live ? null : draw(); S.tool.set(v.key, k === null ? (v.kind === 'colour' ? i.value : +i.value) : ins.map((x) => +x.value), live); }; i.oninput = () => give(true); i.onchange = () => { give(false); i.value = String(k === null ? now(v.key).value : now(v.key).value[k]); }; i.onkeydown = (e) => { if (v.step && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); i.value = String(Math.round((+i.value + (e.key === 'ArrowUp' ? v.step : -v.step)) * 100) / 100); give(false); i.value = String(k === null ? now(v.key).value : now(v.key).value[k]); } else if (e.key === 'Enter') i.blur(); };
      fields.push({ i, get: (x) => { const y = x.values.find((z) => z.key === v.key).value; return k === null ? y : y[k]; } }); return i; }); row.append(...ins); if (v.unit) row.append(el('span', '', v.unit)); if (v.kind === 'colour') { const s = el('span'); row.append(s); fields.push({ i: s, words: true, get: (x) => x.values.find((z) => z.key === v.key).value }); } return el('div', 'f', v.word, row); }), el('div', 'sub', 'Story'), story, el('div', 'sub', 'Checks'), el('div', 'checks')); drawn.delete(box); }
  if (!p) return; for (const f of fields) { const v = String(f.get(p)); if (f.words) f.i.textContent = v; else if (f.i !== document.activeElement && f.i.value !== v) f.i.value = v; }
  const c = box.querySelector('.checks'), key_ = JSON.stringify(p.checks); if (c.dataset.is !== key_) { c.dataset.is = key_; c.replaceChildren(...(p.checks.length ? p.checks.map((x) => { const b = el('button', 'chk', x.what); b.style.setProperty('--c', x.how === 'wrong' ? 'var(--mood-coral)' : 'var(--mood-amber)'); b.onclick = () => S.tool.go(x.id); return b; }) : [Object.assign(el('p', 'chk', 'All fits together'), { style: '--c: var(--mood-mint)' })])); }
}
function wordy(v, looking) { // a name, or one of a list
  const i = el(v.kind === 'pick' ? 'select' : 'input'); i.setAttribute('aria-label', v.word); i.dataset.key = v.key; i.disabled = looking; if (v.kind === 'pick') i.append(...v.list.map((x) => Object.assign(el('option', '', x.title), { value: x.id }))); else { i.maxLength = v.max; i.autocomplete = 'off'; i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); }; }
  i.onchange = () => { S.tool.set(v.key, i.value); const n = now(v.key); if (n) i.value = n.value; }; fields.push({ i, get: (x) => x.values.find((z) => z.key === v.key).value }); return el('div', 'f', v.word, el('div', '', i));
}
const now = (k) => S.tool.picked().values.find((v) => v.key === k);

// ---- Claude's mock-ups: whole pieces, looked at in the picture itself
function drawMocks() {
  const M = S.mocks, on = M.length > 0 && !!S.tool; $('mocks').hidden = !on; if (on) $('said').hidden = true; if (!on) return;
  fill($('mocks'), [M.map((m) => [m.id, m.title]), S.mock], () => [...M.map((m, k) => { const b = key(null, m.title, () => lookAt(m.id), { on: S.mock === m.id, id: m.id }); b.append(el('b', '', String.fromCharCode(65 + k)), el('span', '', m.title)); return b; }), key(null, 'Yours', () => lookAt(null), { shown: true, on: S.mock === null, id: 'yours' }), sep(), ...(S.mock ? [Object.assign(key(null, 'Take this one', takeMock, { shown: true, id: 'take' }), { className: 'take' })] : []), key('close', 'Put the mock-ups away', () => { lookAt(null); S.bridge?.away(); S.mocks = []; draw(); }, { id: 'away' })]);
}
function lookAt(id) { const m = S.mocks.find((x) => x.id === id), e = S.tool.look(m?.text ?? null); if (e) return say(`Mock-up ${m.title}: ${e}`, true); S.mock = m ? id : null; draw(); }
function takeMock() { const m = S.mocks.find((x) => x.id === S.mock), title = S.tool.look(null) ?? S.tool.title, f = JSON.parse(m.text); f.title = title; S.mock = null; S.tool.take(JSON.stringify(f), { by: 'ai' }); S.bridge?.away(); S.mocks = []; draw(); say(`${m.title} is in. Undo brings yours back`); }
function showMocks() { if (!S.tool) return; S.mocks = S.mocks.filter((m) => m.kind === `pointella-${S.piece.id}`); if (S.mock && !S.mocks.some((m) => m.id === S.mock)) lookAt(null); draw(); }

// ---- the console: the real Claude Code, in a terminal of the program on the PC
let term = null, fitter = null; const early = [];
const fit = () => { if (!fitter || !$('term').offsetHeight) return; fitter.fit(); };
new ResizeObserver(() => fit()).observe($('term'));
function talk(on = !app.classList.contains('talk')) { app.classList.toggle('talk', on); keep(); drawKeys(); fit(); if (on) term?.focus(); }
const drawKeys = () => { const open = app.classList.contains('talk'); fill($('conkeys'), [open, app.classList.contains('side'), S.claude], () => [...(S.bridge && S.claude === 'ended' ? [key('reset', 'Start Claude again', () => { term.reset(); S.bridge.start(); term.focus(); }, { shown: true, id: 'again' })] : []), Object.assign(key('split', 'Console at the side or below', () => { app.classList.toggle('side'); keep(); drawKeys(); }, { on: app.classList.contains('side'), id: 'side' }), { id: 'side' }), Object.assign(key(open ? 'lower' : 'raise', open ? 'Fold the console' : 'Open the console', () => talk(), { id: 'fold' }), { id: 'fold' })]); };
function noConsole(why) {
  const code = (x) => el('code', '', x), kids = why ? [el('p', '', why)] : [el('p', '', 'Here Claude itself works: the real Claude Code, signed in with your own subscription. It runs on a PC, so it is there when the studio is started on one:'), el('p', '', code('node tools/studio/start.mjs')), el('p', '', 'in the folder of the Pointella repo. All the tools work without it. To work with Claude somewhere else, copy the piece, and open or paste what comes back.')];
  const paste = async () => { let t = null; try { t = await navigator.clipboard.readText(); } catch { return say('This browser does not let the page paste. Use Open.', true); } const e = S.tool?.take(t, { by: 'ai' }); say(e ?? 'Claude\'s piece is in. Undo brings yours back', !!e); }; $('none').replaceChildren(...kids, el('div', 'tb', key('copy', 'Copy the piece', async () => say(S.tool && await copyText(S.tool.text()) ? 'Copied: give it to Claude' : CANT_COPY), { shown: true }), key('store', 'Paste what came back', paste, { shown: true })));
}
let sent = '', pause = 0; // the piece goes to its file a moment after the last change, and what is picked with it
function send(at_once = false) { if (!S.bridge || !S.tool) return; clearTimeout(pause); pause = setTimeout(async () => {
  const t = S.tool; if (!t || t.looking) return; const { here, picked, more } = t.where(), words = `In the studio now: the ${S.piece.id} "${t.title}" is open (.studio/piece.json). ${here} Picked: ${picked ?? 'nothing'}. ${more ? `${more} ` : ''}Checks: ${t.checks().slice(0, 12).map((c) => c.what).join('; ') || 'all fits together'}.\n`;
  if (words !== S.told) { S.told = words; S.bridge.now(words); } const text = t.text(); if (text === sent) return; sent = text; const theirs = await S.bridge.piece(text); if (theirs) fromClaude(theirs); }, at_once ? 0 : 300); }
function fromClaude(text) { const t = S.tool; if (!t || text === t.text()) return; if (S.mock) lookAt(null); const e = t.take(text, { by: 'ai' }); if (e) return say(`Claude's file: ${e}`, true); say('Claude changed it. Undo brings yours back'); }
async function console_() {
  drawKeys(); noConsole(); S.bridge = await connect({
    onOut: (b) => { if (term) term.write(b); else early.push(b); }, onState: (s) => { S.claude = s; drawKeys(); draw(); }, onPiece: (t) => { sent = t; fromClaude(t); },
    onMocks: (list) => { S.mocks = list.map((m) => { const f = JSON.parse(m.text); return { ...m, title: String(f.title ?? m.id).slice(0, 40), kind: f.kind }; }); if (S.mock) { const id = S.mock; lookAt(null); if (S.mocks.some((m) => m.id === id)) lookAt(id); } showMocks(); if (S.mocks.length && phone.matches) sheet(null); },
    onLost: () => { S.bridge = null; S.claude = 'none'; $('term').hidden = true; $('none').hidden = false; noConsole('The studio\'s program on the PC was closed. What you made is kept. Start it again and open the address it prints.'); drawKeys(); draw(); } });
  if (!S.bridge) return; S.claude = 'ended'; $('none').hidden = true; $('term').hidden = false; app.classList.add('talk'); drawKeys();
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../tools/studio/xterm/xterm.css', import.meta.url); document.head.append(css); const [{ Terminal }, { FitAddon }] = await Promise.all([import('../../tools/studio/xterm/xterm.js'), import('../../tools/studio/xterm/fit.js')]);
  term = S.term = new Terminal({ fontFamily: 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace', fontSize: 14, cursorBlink: true, scrollback: 5000, theme: { background: '#060913', foreground: '#eaf0ff', cursor: '#408cff', selectionBackground: '#2a4a86' } }); fitter = new FitAddon(); term.loadAddon(fitter); term.open($('term')); term.onData((t) => S.bridge?.keys(t)); term.onResize(({ cols, rows }) => S.bridge?.size(cols, rows)); fit(); for (const b of early.splice(0)) term.write(b); await S.bridge?.size(term.cols, term.rows); await S.bridge?.start(); send(true); draw();
}

// ---- start
dotIcons($('right')); $('alone').onclick = () => { const on = app.classList.toggle('alone'); $('alone').classList.toggle('on', on); $('alone').setAttribute('aria-pressed', on); fit(); }; fullKey($('full'), 'on');
app.classList.toggle('talk', kept.talk ?? false); app.classList.toggle('side', !!kept.side); openPiece(q.get('piece') ?? kept.piece ?? 'interior'); console_();
