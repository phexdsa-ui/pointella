// The Face tool inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/face.html?in=studio.
// What a tool offers is written at the top of interior.js. A face here is the points it moves by (eyes, lips, the face's lines), how strong each
// mood is on it, and how far it opens in talk.
//   X, what the page lends: state, undos, CAST, TRIES, snap(), back(snap), changed({ rig }), titleOf(), text(), savedTune(), tuneOf(who), setTab(tab), setMood(m), setRing(zone),
//   setTry(id), setTalk(on), voice, points(), alike(on), shape(tab, point, { k, a }), sliders(tab), ZONES, show(who, read), settle(tune), shoot(canvas, tab, params), look(yaw)
import { MOODS, MOOD_PARTS, marksProblems, moodParams, tidyTune } from '../../src/chars/face-tune.js';
import { readFace } from '../../src/chars/face-file.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { PRESETS } from '../../src/plugins/presets.js';

const plain = (t) => String(t ?? '').replace(/[<>]/g, '').trim().slice(0, 4000), copyOf = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), r1 = (x) => Math.round(x * 10) / 10;
const PLACES = { eyes: ['Eyes', 'look'], mouth: ['Mouth', 'mouth'], face: ['Lines', 'face'], moods: ['Moods', 'mood'] }, ZONE = { brows: 'Brows', eyes: 'Eyes', mouth: 'Mouth', all: 'All of it' };
const LINES = { brow: 'Brows', eye: 'Middle of the eyes', chin: 'Bottom of the chin', jawWidth: 'Side of the jaw' }, LIPS = ['Corner', 'Lip', 'Middle of the lips', 'Lip', 'Corner'], LID = { inner: 'inner corner', outer: 'outer corner', upper: 'upper lid', lower: 'lower lid' };
const nameOf = ({ id, x }) => LINES[id] ?? (id.startsWith('lip') ? `${LIPS[+id.slice(3)] ?? 'Lip'}${+id.slice(3) === 2 ? '' : +id.slice(3) < 2 ? ', left' : ', right'}` : `${x > 0 ? 'Right' : 'Left'} eye, ${LID[id.slice(0, -1)]}`); // left and right as in the picture
const PART = { eyes: ['eyes', 'lidSkin'], mouth: ['seamLine'], face: ['chin', 'eye', 'brow', 'jawWidth', 'depth', 'chinFade'] };

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false, pics = 0, timer = 0;
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { pics++; tell(); }, 700); }; // the shelf's pictures are of this face: taken again once it rests
  const moods = () => state.tab === 'moods', held = () => (moods() ? state.ring : state.held), rest = () => !state.ready || T.looking, ownOf = (m = state.mood) => tidyTune(state.tune).moods?.[m] ?? {}, tuned = (id) => { const t = tidyTune(state.tune), [what, x] = id.split(' '); return JSON.stringify([id, what === 'mood' ? t.moods?.[x] ?? null : [PART[x].map((k) => t.marks[k] ?? null), x === 'mouth' ? t.talk ?? null : null]]); };
  const IDS = [...Object.keys(PART).map((x) => `tab ${x}`), ...MOODS.map((m) => `mood ${m}`)], signs = () => IDS.map(tuned), isFresh = (id) => fresh.has(tuned(id));
  const end = (first, rig) => { was = null; if (!same(first.tune, state.tune)) { X.undos.push(first); X.changed({ rig }); later(); } tell(); };
  const step = (fn, rig = true) => { if (rest()) return; const first = X.snap(); fn(); end(first, rig); };
  const bad = () => (state.ready ? marksProblems(state.tune.marks).map((what) => ({ how: 'wrong', what: `These points do not fit together: ${what}`, id: what.includes('eye:') || what.startsWith('one eye') ? 'tab eyes' : what.startsWith('the lips') ? 'tab mouth' : 'tab face' })) : []);
  const sliders = () => X.sliders(moods() ? 'moods' : state.tab).filter(([id]) => !moods() || !state.ring || X.ZONES[state.ring].includes(id)), value = ([key, word, a, b, get]) => ({ key, word, kind: 'number', unit: '%', step: 5, min: Math.round(a * 100), max: Math.round(b * 100), value: r1(get() * 100) });
  const all = () => ['mouth', 'face', 'eyes'].flatMap((tab) => X.sliders(tab));
  const T = {
    kind: 'face', brush: 'plain', way: 'move', said: null, asks: null, adding: false, root: false, tell,
    get ready() { return state.ready || !!state.error; }, get title() { return state.file?.title ?? X.titleOf(); }, get story() { return state.file?.story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; }, get busy() { return !state.ready || X.shooting(); },
    on(fn) { heard.push(fn); }, say(text, how) { T.said = text ? { text, bad: how } : null; tell(); },
    tree() {
      if (!state.ready) return [{ id: 'who', title: T.title, icon: 'face', depth: 0, place: true, on: true }]; const B = bad(), here = !T.root && state.tab;
      return [{ id: 'who', title: T.title, icon: 'face', depth: 0, place: true, on: T.root }, ...Object.entries(PLACES).flatMap(([tab, [title, icon]]) => { const open = here === tab, one = { id: `tab ${tab}`, title, icon, depth: 1, place: true, open, on: open && (tab === 'moods' ? false : !state.held), how: B.some((f) => f.id === `tab ${tab}`) ? 'wrong' : '', fresh: tab === 'moods' ? !open && MOODS.some((m) => isFresh(`mood ${m}`)) : isFresh(`tab ${tab}`) };
        if (!open) return [one]; if (tab !== 'moods') return [one, ...X.points().map((p) => ({ id: `point ${p.id}`, title: nameOf(p), icon: 'target', depth: 2, on: state.held === p.id }))];
        return [one, ...MOODS.flatMap((m) => { const on = m === state.mood; return [{ id: `mood ${m}`, title: PRESETS[m].label, icon: 'mood', depth: 2, place: true, on: on && !state.ring, fresh: isFresh(`mood ${m}`) }, ...(on ? Object.entries(ZONE).map(([z, word]) => ({ id: `zone ${z}`, title: word, icon: 'range', depth: 3, on: state.ring === z })) : [])]; })]; })];
    },
    go(id) {
      if (!state.ready) return; const [what, x] = id.split(' '); T.root = what === 'who'; if (what === 'who') T.let(true); else if (what === 'tab') { X.setTab(x); } else if (what === 'point') { if (state.held !== x) state.held = X.points().some((p) => p.id === x) ? x : null; } else if (what === 'mood') { if (!moods()) X.setTab('moods'); X.setRing(null); X.setMood(x); } else if (what === 'zone') { if (!moods()) X.setTab('moods'); X.setRing(x); }
      if (what === 'tab' || what === 'mood') fresh.delete(tuned(id)); tell();
    },
    let(root = false) { T.root = root; if (moods()) X.setRing(null); else state.held = null; tell(); },
    hold(id) { T.root = false; if (moods()) X.setRing(id); else state.held = id; tell(); },
    where() {
      const x = held(), m = state.mood, at = T.root ? 'the whole face' : moods() ? `the mood ${PRESETS[m].label} (face.moods.${m})` : `${PLACES[state.tab][0].toLowerCase()} (face.marks.${PART[state.tab][0] === 'chin' ? 'chin, eye, brow, jawWidth' : PART[state.tab][0]})`;
      return { here: `${X.titleOf()}'s face (base.who "${state.who}"). The person looks at ${at}.`, picked: !x || T.root ? null : moods() ? `${ZONE[x]} in ${PRESETS[m].label} (face.moods.${m}: ${X.ZONES[x].join(', ')})` : `${nameOf(X.points().find((o) => o.id === x))} (face.marks.${LINES[x] ? x : x.startsWith('lip') ? `seamLine[${x.slice(3)}]` : `eyes[${state.tune.marks.eyes.length === 1 ? 0 : x.at(-1)}]`})` };
    },
    picked() {
      const base = { story: T.story, checks: bad() }; if (!state.ready) return { ...base, title: T.title, about: 'Loading…', thing: false, values: [] }; const x = held();
      if (T.root) return { ...base, title: T.title, about: 'A face: the points it moves by, how strong each mood is on it, and how it talks', thing: false, values: all().map(value) };
      if (moods()) { const n = Object.keys(ownOf()).length; return { ...base, title: `${PRESETS[state.mood].label}${x ? `, ${ZONE[x].toLowerCase()}` : ''}`, about: `${n ? `${n} of its values ${n === 1 ? 'is' : 'are'} this face's own` : 'As for everyone'}. The story below is the face's`, thing: !!x, values: sliders().map(value) }; }
      const p = x && X.points().find((o) => o.id === x); if (p) return { ...base, title: nameOf(p), about: `${p.up ? 'It goes up and down' : p.side ? 'It goes sideways' : 'Drag it to where it belongs'}. The numbers count from the nose`, thing: true, values: [{ key: 'at', word: 'Place', kind: 'numbers', names: ['across', 'up'], step: 0.1, min: -150, max: 150, value: [r1(p.x * 100), r1(p.y * 100)] }] };
      return { ...base, title: PLACES[state.tab][0], about: { eyes: 'The corners of the eyes and the edges of the lids', mouth: 'The line where the lips meet', face: 'Brows, eyes, chin and the jaw\'s side' }[state.tab], thing: false, values: sliders().map(value) };
    },
    set(key, v, live = false) {
      if (rest()) return tell();
      if (key === 'story') { if (live) return; const text = plain(v); if (text === T.story) return; const first = X.snap(), f = JSON.parse(X.text()); if (text) f.story = text; else delete f.story; X.undos.push(first); state.file = f; X.changed(); return tell(); }
      if (![v].flat().every(Number.isFinite)) return tell(); was ??= X.snap(); const first = was;
      if (key === 'at') { const p = X.points().find((o) => o.id === state.held); if (!p) { was = null; return; } p.to(v[0] / 100, v[1] / 100); if (live) return tell(); return end(first, true); }
      const S = (T.root ? all() : sliders()).find(([id]) => id === key); if (!S) { was = null; return tell(); } const [, , a, b, , put] = S; put(Math.max(a, Math.min(b, v / 100))); if (live) return tell(); end(first, !!S[7]);
    },
    held,
    setWay(way) { T.way = way; tell(); },
    brushes: () => [{ title: 'A mood', list: [{ id: 'plain', title: 'As for everyone' }, { id: 'file', title: 'As in the file' }] }, { title: 'A mood like', list: X.CAST.filter((id) => id !== state.who).map((id) => ({ id, title: `${RIGGED[id].title}'s` })) }],
    paint() { // the open mood as the brush has it; the points of a face are its own, only the file's can come back
      if (rest()) return; const m = state.mood, from = T.brush === 'plain' ? {} : T.brush === 'file' ? X.savedTune() : X.tuneOf(T.brush); if (!moods() && T.brush !== 'file') return T.say('The points of a face are its own. Only "As in the file" works on them; the others are for its moods', true); const before = JSON.stringify(state.tune);
      step(() => { if (moods()) { const o = from.moods?.[m]; if (o && Object.keys(o).length) state.tune.moods[m] = copyOf(o); else delete state.tune.moods[m]; } else for (const k of PART[state.tab]) { if (from.marks[k] === undefined) delete state.tune.marks[k]; else state.tune.marks[k] = copyOf(from.marks[k]); } });
      T.say(JSON.stringify(state.tune) === before ? 'It is like that already' : moods() ? `${PRESETS[m].label}: ${T.brush === 'plain' ? 'as for everyone' : T.brush === 'file' ? 'as in the file' : `like ${RIGGED[T.brush].title}'s`}` : `${PLACES[state.tab][0]}: as in the file`);
    },
    can(id) { if (!state.ready || T.root) return false; return id === 'double' ? state.tab === 'eyes' && !!state.held && state.tune.marks.eyes.length === 2 : moods() && (state.ring ? X.ZONES[state.ring] : ['strength', ...MOOD_PARTS.map((p) => p[0])]).some((k) => k in ownOf()); },
    double() { if (!T.can('double')) return; const n = +state.held.at(-1), E = state.tune.marks.eyes; step(() => { E[1 - n] = E[n].map((v, i) => (i === 0 || i === 2 ? -v : v)); }); T.say('The other eye is the same now'); },
    remove() { if (rest() || !T.can('remove')) return; const m = state.mood, keys = state.ring ? X.ZONES[state.ring] : null; step(() => { if (keys) for (const k of keys) delete state.tune.moods[m]?.[k]; else delete state.tune.moods[m]; }, false); T.say(`${PRESETS[m].label}: as for everyone again`); },
    canAdd: () => state.ready, kinds: () => [{ id: 'moods', title: 'Moods' }, ...Object.keys(X.TRIES).map((id) => ({ id, title: { eyes: 'Eyes, tried', mouth: 'Mouth, tried', face: 'Jaw and brows, tried' }[id] }))],
    kit: (k) => (k === 'moods' ? MOODS.map((m) => ({ id: `mood ${m}`, title: PRESETS[m].label, about: 'This face in that mood', at: pics })) : X.TRIES[k].map(([id, title]) => ({ id: `try ${k} ${id}`, title, about: 'This face held in that shape, so a point in the wrong place shows', at: pics }))),
    picture(cv, id) { const [what, a, b] = id.split(' '); X.shoot(cv, what === 'mood' ? 'moods' : a, () => (what === 'mood' ? Object.fromEntries(Object.entries(moodParams(a, state.tune)).map(([k, v]) => [k, v * (k === 'jawOpen' ? 0.34 : 0.85)])) : X.TRIES[a].find((t) => t[0] === b)[2])); },
    add(id) { const [what, a, b] = id.split(' '); if (rest()) return; T.root = false; if (what === 'mood') return T.go(id); const on = state.tab === a && state.try === b; if (state.tab !== a) X.setTab(a); X.setTry(on ? null : b); T.say(on ? 'The face at rest' : 'Held like that. Tap it again to let go'); },
    lift: () => state.ready, drop(id, good) { if (good) T.add(id); },
    options() {
      const off = !state.ready, tries = X.TRIES[state.tab]; return [{ id: 'who', word: 'Who', kind: 'pick', value: state.who, list: X.CAST.map((x) => ({ id: x, title: RIGGED[x].title })) },
        ...(moods() ? [{ id: 'talk', word: 'Talk', icon: 'chat', on: !!state.talking, off }, { id: 'voice', word: 'Voice', icon: 'sound', on: X.voice.on, off }] : [{ id: 'try', word: 'Held', kind: 'pick', value: state.try ?? 'rest', list: [{ id: 'rest', title: 'At rest' }, ...tries.map(([id, title]) => ({ id, title }))] }]), ...(state.tab === 'eyes' ? [{ id: 'alike', word: 'Both alike', icon: 'split', on: state.tune?.marks.eyes.length === 1, off }] : []),
        { id: 'reset', word: 'As in the file', icon: 'reset', off: off || same(tidyTune(state.tune), tidyTune(X.savedTune())) }, { id: 'gear', word: 'Character', icon: 'people' }];
    },
    option(id, v) {
      if (id === 'gear') return { piece: 'character', at: `who=${state.who}` }; if (T.looking) return null; if (id === 'who') { fresh.clear(); X.show(v); return null; } if (!state.ready) return null;
      if (id === 'talk') X.setTalk(!state.talking); else if (id === 'voice') X.setVoice(!X.voice.on); else if (id === 'try') X.setTry(v === 'rest' ? null : v); else if (id === 'alike') step(() => X.alike(state.tune.marks.eyes.length === 2)); else if (id === 'reset') { step(() => { state.tune = copyOf(X.savedTune()); state.held = null; }); T.say('The saved face. Undo brings yours back'); } tell(); return null;
    },
    views: () => [...Object.entries(PLACES).map(([id, [word, icon]]) => ({ id, word: `Go to: ${word.toLowerCase()}`, icon, on: !T.root && state.tab === id })), ...(moods() ? [{ id: 'front', word: 'From the front', icon: 'people' }, { id: 'side', word: 'From the side', icon: 'around' }] : [])],
    view(id) { if (id === 'front' || id === 'side') X.look(id === 'side' ? -1.2 : 0); else T.go(`tab ${id}`); tell(); },
    checks: bad, text: () => X.text(),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = readFace(text); if (r.error) return r.error; const who = r.who ?? state.who; if (!X.CAST.includes(who)) return 'This face is not here';
      if (who !== state.who) { fresh.clear(); X.show(who, r); return null; } const t = X.settle(r.tune), no = marksProblems(t.marks); if (no.length) return `these points do not fit together: ${no[0]}`;
      const had = signs(), first = X.snap(), k = state.held, id = state.file?.id; if (same(first.tune, t) && same(first.file ?? null, r.file)) return null; X.undos.push(first); state.tune = t; state.file = by === 'ai' && r.file ? { ...r.file, id: id ?? r.file.id } : r.file; X.changed({ rig: true }); state.held = X.points().some((p) => p.id === k) ? k : null; if (by === 'ai') { for (const s of signs()) if (!had.includes(s)) fresh.add(s); } else fresh.clear(); later(); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; X.back(o); later(); tell(); } return null; }
      const r = readFace(text); if (r.error) return r.error; if (r.who && r.who !== state.who) return `This one is ${RIGGED[r.who].title}'s`; const t = X.settle(r.tune), no = marksProblems(t.marks); if (no.length) return `these points do not fit together: ${no[0]}`;
      own ??= X.snap(); X.back({ tune: t, file: r.file }); later(); tell(); return null;
    },
    undo() { T.look(null); if (!X.undos.length) return; X.back(X.undos.pop()); later(); tell(); },
    // a finger on the picture, from the page: what Move, Turn and Size do with the point in hand
    pull(start, id, dx, dy) { // Turn: sideways; Size: up is larger. A lone line has neither
      if (moods()) { const S = sliders()[0], [, , a, b, , put] = S; put(Math.max(a, Math.min(b, start + dy / 160 * (b - a)))); return tell(); } X.shape(id, start, T.way === 'turn' ? { a: dx * 0.004 } : { k: Math.exp(dy / 160) }); tell();
    },
    start: () => (moods() ? sliders()[0][4]() : copyOf(state.tune.marks)), end,
  };
  return T;
}
