// The Character designer inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/designer.html?in=studio.
// What a tool offers is written at the top of interior.js. A character here is somebody of the cast with what they wear, how each piece sits on
// them, the colours of the suit and its glow, and how far the arms hang off.
//   X, what the page lends: state, undos, CAST, POSES, MOVES (ids), titleOf, secsOf, CM, WHERE, tell(find), worn(), outfits, remember, filed(who), keepFile(who, file), text(outfit, fits),
//   apply({ outfit, fits }), wear(id), hold(id), let(), put(fit), changed(), fileFit(), putArms([l, r]), show(who), picture, mode(tab), pose(id), setMove(id, at), look(find), test(what),
//   tale (designer/tale.js: the story, in the preview), eye(yaw, pitch), whole(), onBody(x, y), testing()
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { cleanOutfit, GEAR, gearFor, GLOWS, SCHEMES, SLOT_TABS, slotsOf } from '../../src/chars/gear/gear.js';
import { LIMITS, tidyArms, tidyFit } from '../../src/chars/gear/fits-file.js';
import { markNew, taleOf } from '../../src/story/tale.js';
import { characterFile, readCharacter } from '../../src/chars/gear/character-file.js';

const plain = (t) => String(t ?? '').replace(/[<>]/g, '').trim().slice(0, 4000), copyOf = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), list = (T, what) => Object.entries(T).map(([id, x]) => ({ id: `${what} ${id}`, title: x.name })), r1 = (x) => Math.round(x * 10) / 10;

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false, line = Promise.resolve(), want = null, busy = 0; // want: what is being put on, while it loads
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const outfit = () => want?.outfit ?? X.worn() ?? cleanOutfit(state.who, X.outfits()[state.who]), fits = () => want?.fits ?? state.fits[state.who] ?? {}, file = () => own?.file ?? X.filed(state.who) ?? {}, snap = () => ({ fits: copyOf({ ...state.fits, [state.who]: fits() }), who: state.who, outfit: copyOf(outfit()), file: X.filed(state.who) });
  const held = () => (state.ring && state.piece && outfit().gear.includes(state.piece) ? state.piece : null), fit = (id = state.piece) => fits()[id] ?? {}, sign = (id) => JSON.stringify([id, tidyFit(fits()[id])]), place = (id) => String(SLOT_TABS[GEAR[id].slot][0]);
  const later = (fn) => { busy++; line = line.then(fn).catch((e) => T.say(String(e?.message ?? e), true)).then(() => { busy--; tell(); }); return line; }; // one after the other: what is put on may have to load
  const wear = (o, f) => { const w = want = { outfit: o, fits: f }; tell(); return later(async () => { if (want !== w) return; await X.apply(w); if (want === w) want = null; if (!held()) state.ring = null; }); };
  const change = (n, live) => { if (T.looking || want || !held()) return tell(); was ??= snap(); X.put({ ...copyOf(fit()), ...n }); if (live) return tell(); const first = was; was = null; if (!same(first.fits, state.fits)) { X.remember(first); X.changed(); } tell(); };
  const finds = () => state.found ?? [], check = (f, k) => ({ how: 'look', what: X.tell(f), id: `find ${k}` }), colours = (n) => { X.remember(snap()); wear(cleanOutfit(state.who, { ...outfit(), ...n }), fits()); };
  const telling = () => state.tab === 'story', tales = () => X.tale.found().map((f, k) => ({ how: f.how, what: f.what, id: `tale ${k}` }));
  heard.push(() => { if (telling()) X.tale.show(); });
  const T = {
    get file() { return file(); },
    kind: 'character', brush: 'scheme ember', way: 'pick', said: null, asks: null, adding: false, tell,
    get ready() { return state.ready || !!state.error; }, get title() { return file().title ?? RIGGED[state.who].title; }, get story() { return file().story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; }, get busy() { return busy > 0 || !state.ready; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree: () => [{ id: 'who', title: T.title, icon: 'people', depth: 0, place: true, on: !held() }, ...outfit().gear.map((id) => ({ id: `gear ${id}`, title: GEAR[id].name, icon: GEAR[id].icon, depth: 1, on: held() === id, fresh: fresh.has(sign(id)), how: finds().some((f) => f.id === id) ? 'look' : '' }))],
    go(id) { const [what, x] = id.split(' '); if (what === 'tale') { const f = X.tale.found()[+x]; X.mode('story'); if (f?.at) X.tale.go(f.at.chapter, f.at.line ?? null); return tell(); } if (what === 'find' && finds()[+x]) { X.hold(finds()[+x].id); X.look(finds()[+x]); } else if (what === 'gear' && outfit().gear.includes(x) && state.ready) { fresh.delete(sign(x)); X.hold(x); } else X.let(); tell(); },
    let() { X.let(); tell(); },
    where() { const id = held(), o = outfit(); return { ...(telling() ? { more: `The preview shows the story: ${X.tale.at === 'core' ? 'who they are (tale.core)' : `chapter ${X.tale.at + 1} (tale.chapters[${X.tale.at}])`}.` } : {}), here: `${T.title} (base.who "${state.who}") wears ${o.gear.map((x) => GEAR[x].name).join(', ') || 'nothing'}; suit ${SCHEMES[o.scheme].name}, glow ${GLOWS[o.glow].name}.`, picked: id ? `${GEAR[id].name}, ${place(id).toLowerCase()} (character.gear "${id}"; how it sits: character.fits.${id})` : null }; },
    picked() {
      const id = held(), o = outfit(), f = fit(), a = tidyArms(fits().arms) ?? [0, 0], F = finds().map(check).filter((_, k) => !id || finds()[k].id === id), base = { story: T.story, checks: id ? F : [...F, ...tales()] };
      if (id) return { ...base, title: String(GEAR[id].name), about: `${place(id)}. ${GEAR[id].slot === 'hand' ? 'In the hand: palm, handle, forward' : 'To the left, up, forward'}. ${same(tidyFit(f), tidyFit(X.fileFit())) ? 'It sits as in the file' : 'Set by hand'}. The story below is the person's`, thing: true,
        values: [{ key: 'piece', word: 'Piece', kind: 'pick', value: id, list: gearFor(state.who).filter((x) => GEAR[x].slot === GEAR[id].slot).map((x) => ({ id: x, title: GEAR[x].name })) }, { key: 'move', word: 'Off by', kind: 'numbers', names: GEAR[id].slot === 'hand' ? ['palm', 'handle', 'forward'] : ['left', 'up', 'forward'], unit: 'cm', step: 1, min: -LIMITS.move * X.CM, max: LIMITS.move * X.CM, value: [0, 1, 2].map((i) => r1((f.move?.[i] ?? 0) * X.CM)) }, { key: 'turn', word: 'Turn', kind: 'numbers', names: ['nod', 'swing', 'lean'], unit: '°', step: 5, min: -180, max: 180, value: [0, 1, 2].map((i) => r1(f.turn?.[i] ?? 0)) }, { key: 'size', word: 'Size', kind: 'number', unit: '%', step: 5, min: LIMITS.size[0] * 100, max: LIMITS.size[1] * 100, value: r1((f.size ?? 1) * 100) }] };
      return { ...base, title: T.title, about: `${o.gear.length} of ${slotsOf(state.who).length} places have something on. Check all, over the picture, plays every move and lists what goes through the body`, thing: false,
        values: [{ key: 'scheme', word: 'Suit', kind: 'pick', value: o.scheme, list: Object.entries(SCHEMES).map(([k, x]) => ({ id: k, title: x.name })) }, { key: 'glow', word: 'Glow', kind: 'pick', value: o.glow, list: Object.entries(GLOWS).map(([k, x]) => ({ id: k, title: x.name })) }, { key: 'arms', word: 'Arms off', kind: 'numbers', names: ['left', 'right'], unit: '°', step: 1, min: LIMITS.arms[0], max: LIMITS.arms[1], value: a }, ...(X.testing() ? [{ key: 'moment', word: 'Moment', kind: 'number', unit: 's', step: 0.1, min: 0, max: r1(X.secsOf(state.move)), value: r1(state.at) }] : [])] };
    },
    set(key, value, live = false) {
      if (T.looking || !state.ready) return tell();
      if (key === 'story') { if (live) return; const f = characterFile(state.who, outfit(), fits(), { title: RIGGED[state.who].title }, file()), text = plain(value); if (text === (f.story ?? '')) return; X.remember(snap()); if (text) f.story = text; else delete f.story; X.keepFile(state.who, f); return tell(); }
      if (key === 'moment') { X.setMove(state.move, Math.max(0, Math.min(X.secsOf(state.move), +value || 0))); return tell(); } if (key === 'scheme' || key === 'glow') return live ? null : value === outfit()[key] ? null : colours({ [key]: value });
      const v = [value].flat(); if (key === 'arms') { if (!v.every(Number.isFinite)) return tell(); if (want) return; was ??= snap(); X.putArms(v); if (live) return tell(); const first = was; was = null; if (!same(first.fits, state.fits)) { X.remember(first); X.changed(); } return tell(); }
      if (!held()) return; if (key === 'piece') return live || value === state.piece ? null : T.add(value); if (!v.every(Number.isFinite)) return tell(); change({ [key]: key === 'move' ? v.map((x) => x / X.CM) : key === 'turn' ? v : v[0] / 100 }, live);
    },
    held,
    setWay(way) { T.way = way; if (state.playing) X.test('play'); tell(); }, brushes: () => [{ title: 'Suit', list: list(SCHEMES, 'scheme') }, { title: 'Glow', list: list(GLOWS, 'glow') }],
    paint() { if (T.looking || !state.ready) return; const [what, id] = T.brush.split(' '); if (outfit()[what] === id) return T.say('It has that already'); colours({ [what]: id }); T.say(what === 'glow' ? `The lights glow: ${GLOWS[id].name}` : `The suit: ${SCHEMES[id].name}`); },
    can: (id) => id !== 'double' && !!held(), canAdd: () => state.ready, double() { /* one piece in a place */ },
    add(id) { if (T.looking || !state.ready) return; if (outfit().gear.includes(id)) { X.hold(id); T.say(`${GEAR[id].name} is on already`); return tell(); } later(async () => { await X.wear(id); if (X.worn()?.gear.includes(id)) X.hold(id); }); },
    remove() { const id = held(); if (T.looking || !id) return; later(async () => { await X.wear(id); X.let(); }); },
    kinds: () => slotsOf(state.who).map((s) => ({ id: s, title: SLOT_TABS[s][0] })), picture: X.picture, kit: (slot) => gearFor(state.who).filter((id) => GEAR[id].slot === slot).map((id) => ({ id, title: GEAR[id].name, about: GEAR[id].only ? `Only ${RIGGED[state.who].title} has it` : 'Goes where it belongs; what was there comes off', n: +outfit().gear.includes(id) })),
    lift: (id, x, y) => !T.looking && X.onBody(x, y), drop(id, good) { if (good) T.add(id); else T.say('Let go over the body, or just tap it'); },
    options() { const id = held(), on = X.testing(), off = !state.ready; return [{ id: 'who', word: 'Who', kind: 'pick', value: state.who, list: X.CAST.map((x) => ({ id: x, title: RIGGED[x].title })) }, { id: 'pose', word: 'Pose', kind: 'pick', value: on ? `move ${state.move}` : state.pose, list: [...Object.entries(X.POSES).map(([k, [title]]) => ({ id: k, title })), ...X.MOVES.map((m) => ({ id: `move ${m}`, title: `Move: ${X.titleOf(m)}` }))] }, { id: 'play', word: 'Play', icon: 'hear', on: !!state.playing, off }, { id: 'run', word: state.checking ? 'Stop' : 'Check all', icon: 'search', on: !!state.checking, off }, { id: 'raw', word: 'Recorded', icon: 'film', on: !!state.raw, off }, { id: 'green', word: 'Green test', icon: 'greentest', on: !!state.green, off }, { id: 'reset', word: 'As in the file', icon: 'reset', off: !id || same(tidyFit(fit()), tidyFit(X.fileFit())) }, { id: 'tale', word: 'Their story', icon: 'chat', on: telling() }, { id: 'face', word: 'Face', icon: 'face' }]; },
    option(id, value) {
      if (id === 'tale') { X.mode(telling() ? 'build' : 'story'); tell(); return null; } if (T.looking) return null; if (id === 'who') { fresh.clear(); want = null; later(() => X.show(value)); return null; } if (id === 'face') return { piece: 'face', at: `who=${state.who}` }; if (!state.ready) return null;
      if (id === 'pose') { if (value.startsWith('move ')) { X.mode('check'); X.setMove(value.slice(5), 0); } else { X.mode('build'); X.pose(value); } } else if (id === 'reset') { const f = X.fileFit(); X.remember(snap()); X.put(f); X.changed(); T.say('Back to where the file has it. Undo brings yours back'); } else { X.mode('check'); X.test(id); } tell(); return null;
    },
    views: () => telling() ? [] : [{ id: 'front', word: 'From the front', icon: 'people' }, { id: 'side', word: 'From the side', icon: 'around' }, { id: 'back', word: 'From behind', icon: 'jetpack' }, { id: 'near', word: 'Go to what is picked', icon: 'closeup', on: !!state.near && !!held() }, { id: 'whole', word: 'The whole body', icon: 'whole' }],
    view(id) { if (id === 'near') { state.near = !!held() && !state.near; X.again(); } else if (id === 'whole') X.whole(); else X.eye({ front: 0, side: Math.PI / 2, back: Math.PI }[id], 0.08); tell(); },
    checks: () => [...finds().map(check), ...tales()], text: () => X.text(outfit(), fits(), file()),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = readCharacter(text); if (r.error) return r.error; if (!X.CAST.includes(r.who)) return 'This character is not here'; const f = r.file, had = outfit().gear.map(sign); if (by === 'ai' && f.tale && r.who === state.who) f.tale = markNew(taleOf(r.who, f), taleOf(r.who, file()));
      if (r.who !== state.who) { fresh.clear(); want = null; later(() => X.show(r.who, r)); return null; } X.remember(snap()); if (by === 'ai') f.id = file().id ?? state.who; X.keepFile(r.who, f); const k = held(); wear(r.outfit, r.fits); if (by === 'ai') { for (const id of r.outfit.gear) if (!had.includes(sign(id))) fresh.add(sign(id)); if (k) fresh.delete(sign(k)); } else fresh.clear(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; X.let(); wear(o.outfit, o.fits); } return null; }
      const r = readCharacter(text); if (r.error) return r.error; if (r.who !== state.who) return `This one is ${RIGGED[r.who]?.title ?? 'somebody else'}`; own = { outfit: own?.outfit ?? copyOf(outfit()), fits: own?.fits ?? copyOf(fits()), file: r.file }; X.let(); wear(r.outfit, r.fits); return null;
    },
    undo() { T.look(null); const u = X.undos.pop(); if (!u) return; X.keepFile(state.who, u.file); state.fits = { ...u.fits }; wear(u.outfit, u.fits[state.who] ?? {}); },
  };
  return T;
}
