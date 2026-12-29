// The Interior designer inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/interior-designer.html?in=studio.
// The page keeps its picture, its fingers and its rules; its own keys are away, the studio's toolbars, tree and values do their work through this.
//
//   plug(X)   X: what the page lends (games/interior-designer.html) -> window.studioTool:
//     kind, title, story             what the open piece is
//     ready                          it can be used
//     tree()                         [{ id, title, icon, depth, on, open?, place?, shut?, how?, fresh? }]   what there is, the open place's things under it
//     go(id), let()                  open that place, or take that thing in hand; let go of it
//     where()                        { here, picked, more? }   the same in words for Claude, with where it stands in the file
//     picked()                       { title, about, thing, values: [{ key, word, kind, value, ... }], story, checks }   kind: numbers, number, colour, text, pick (with a list)
//     set(key, value, live)          change one of those values (or 'story'); live: a finger still slides, one step to take back at the end
//     way, setWay('move')            what a finger does with the thing in hand: pick, move, turn, size, paint;  brush: the colour Paint gives, or one of brushes() [{ title, list }]
//     can(id)                        whether Double and Remove have something to do
//     hint                           what to tap with Paint, where it is a colour
//     adding                         the studio says so: the shelf is open;  asks: 'add' opens it (a free spot was tapped)
//     add(id), double(), remove()    lift(id, x, y) -> can it stand there, drop(id, good)     kinds(), kit(kind), picture(canvas, id)     the shelf
//     options(), views()             the keys over and in the picture that are this tool's own; option(id, value) may return { piece, at }: open that one
//     checks()                       [{ how, what, id }]
//     text(), take(text, { by })     the piece as its file; by 'ai': what changed is marked fresh until somebody looks at it. take returns an error or null
//     look(text)                     only show another version (a mock-up); look(null): the own one again
//     undo(), steps                  one step back; how many there are
//     on(fn)                         told, once a frame at most, that something changed; said: the last line for people { text, bad }
import { KINDS, PARTS } from '../../src/station/parts.js';
import { AREAS, HALL, LEVELS, LIMITS, ROOMS, findPlace, layer, settle, tidyInterior } from '../../src/station/rooms.js';
import { INTERIORS } from '../../src/station/interiors.js';
import { UPGRADES } from '../../src/station/upgrades.js';
import { open as openFile } from '../../src/studio/file.js';

const ICON = { bridge: 'command', hangar: 'ships', refinery: 'crystal', engine: 'st-reactor', observ: 'planet', seat: 'crown', desk: 'grid', dock: 'dart', machine: 'st-reactor', extra: 'lantern' };
const WORDS = { floor: 'Floor', walls: 'Walls', trim: 'Trim', light: 'Lights' }, SHIELD = +Object.keys(UPGRADES).find((l) => UPGRADES[l].shield);
const words = (t) => String(t ?? '').replace(/[<>]/g, '').slice(0, 1200), sign = (it) => JSON.stringify(it), copyOf = (x) => JSON.parse(JSON.stringify(x)), num = (v, or) => (Number.isFinite(+v) ? +v : or);

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false;
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const items = (room = state.room) => state.it.rooms[room].items, item = () => (state.room && state.sel !== null ? items()[state.sel] : null), done = (first) => { if (first && sign(first) !== sign(state.it)) { X.remember(first); X.keep(); } X.showAll(); tell(); };
  const place = (n) => (state.room ? { ...state.it, rooms: { ...state.it.rooms, [state.room]: { ...state.it.rooms[state.room], ...n } } } : { ...state.it, hall: { ...state.it.hall, ...n } });
  const at = (id) => { const [what, room, i] = id.split(' '); return { what, room, i: i === undefined ? null : +i }; }, idOf = (f) => (f.at.i === null ? `room ${f.at.room}` : `thing ${f.at.room} ${f.at.i}`), worst = (list) => (list.some((f) => f.how === 'wrong') ? 'wrong' : list.length ? 'look' : '');
  const see = () => { const it = item(); if (it && fresh.delete(sign(it))) tell(); };
  const T = {
    kind: 'interior', brush: '#408cff', way: 'move', said: null, tell,
    get ready() { return state.ready; }, get title() { return X.asFile().title; }, get story() { return X.asFile().story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree() {
      const f = (room, i) => worst(state.finds.filter((x) => x.at.room === room && (i === undefined || x.at.i === i)));
      return [{ id: 'ship', title: T.title, icon: 'station', depth: 0, on: !state.room, place: true }, ...Object.entries(ROOMS).flatMap(([id, R]) => { const open = id === state.room;
        return [{ id: `room ${id}`, title: R.title, icon: ICON[id], depth: 1, on: open && state.sel === null, open, place: true, shut: X.closed(id) ? R.opens : 0, how: f(id), fresh: !open && items(id).some((it) => fresh.has(sign(it))) },
          ...(open ? items(id).map((it, i) => ({ id: `thing ${id} ${i}`, title: PARTS[it.part].title, icon: ICON[PARTS[it.part].kind], depth: 2, on: i === state.sel, how: f(id, i), fresh: fresh.has(sign(it)) })) : [])]; })];
    },
    go(id) {
      const { what, room, i } = at(id); if (what === 'ship') return state.room ? X.goTo(null) : T.let(); if (X.closed(room)) T.option('level', ROOMS[room].opens);
      if (state.room !== room) X.goTo(room); if (i === null) T.let(); else if (items(room)[i]) X.hold(i); see(); tell();
    },
    where() { const it = item(), r = state.room; return { here: r ? `The person is in the ${ROOMS[r].title} (rooms.${r}).` : 'The person looks at the whole of it.', picked: it ? `${PARTS[it.part].title} (rooms.${r}.items[${state.sel}])` : null }; },
    let() { state.sel = null; X.setRing(null); X.showAll(); tell(); },
    picked() {
      const it = item(), checks = state.finds.filter((f) => (it ? f.at.room === state.room && f.at.i === state.sel : !state.room || f.at.room === state.room)).map((f) => ({ how: f.how, what: f.what, id: idOf(f) }));
      if (!it) { const R = state.room ? ROOMS[state.room] : HALL, now = state.room ? state.it.rooms[state.room] : state.it.hall; return { title: state.room ? R.title : T.title, about: state.room ? R.about : 'Five rooms round a lift. Open one to furnish it', thing: false, checks, story: state.room ? now.story ?? '' : T.story, values: AREAS.map((a) => ({ key: a, word: WORDS[a], kind: 'colour', value: now.paint[a] ?? R.paint[a] })) }; }
      const P = PARTS[it.part], wall = P.on === 'wall', turn = it.turn ?? 0;
      return { title: P.title, about: P.about, thing: true, by: it.by, checks, story: it.story ?? '', values: [{ key: 'at', word: 'Place', kind: 'numbers', value: it.at, names: ['across', 'along'], step: 0.1 }, ...(wall ? [] : [{ key: 'turn', word: 'Turn', kind: 'number', value: turn, unit: '°', step: 5 }]),
        { key: 'size', word: 'Size', kind: 'number', value: Math.round((it.size ?? 1) * 100), unit: '%', step: 5, min: LIMITS.size[0] * 100, max: LIMITS.size[1] * 100 }, { key: 'level', word: 'From level', kind: 'number', value: it.level ?? 1, step: 1, min: 1, max: LEVELS }, { key: 'colour', word: 'Colour', kind: 'colour', value: it.colour ?? P.own }] };
    },
    set(key, value, live = false) {
      if (T.looking) return; const first = was ?? copyOf(state.it), it = item(); was = live ? first : null;
      if (key === 'story' && !it && !state.room) { if (!live && words(value) !== T.story) { X.remember(first); state.file = { ...X.asFile(), interior: null, story: words(value) }; if (!words(value)) delete state.file.story; X.keep(); } tell(); return; }
      if (key === 'story') { const n = { story: words(value) || undefined }; if (it) X.change(n, true); else X.setIt(place(n), { live: true }); }
      else if (!it) X.setIt(place({ paint: { ...(state.room ? state.it.rooms[state.room] : state.it.hall).paint, [key]: value } }), { live: true });
      else if (key === 'at') { const s = settle(state.room, { ...it, at: value.map((v, k) => num(v, it.at[k])) }); X.change({ at: s.at, turn: s.turn }, true); }
      else { X.change({ [key]: key === 'colour' ? value : key === 'size' ? num(value, 100) / 100 : num(value, it[key] ?? 0) }, true); if (layer(it) === 'wall') X.change(settle(state.room, item()), true); }
      if (!live) { done(first); X.judge(); } else tell();
    },
    setWay(way) { T.way = way; tell(); },
    paint(what) { if (what === 'floor') { const s = state.sel; state.sel = null; T.set('floor', T.brush); state.sel = s; } else { X.hold(what); T.set('colour', T.brush); } },
    add(id) { if (!T.looking) X.put(id); see(); tell(); },
    double() { const it = item(); if (!it || T.looking) return; if (items().length >= LIMITS.items) return T.say(`A room holds at most ${LIMITS.items} things`, true); const n = findPlace(state.room, items(), copyOf(it)); if (!n) return T.say('There is no room for one more', true); X.remember(); X.setItems([...items(), { ...n, by: 'person' }], { sel: items().length }); X.setRing('tools'); T.say('One more, beside it'); },
    remove() { const it = item(); if (!it || T.looking) return; const i = state.sel; X.remember(); state.sel = null; X.setRing(null); X.setItems(items().filter((_, k) => k !== i), { sel: null }); T.say(`${PARTS[it.part].title} is out. Undo brings it back`); },
    can: () => !!item(), canAdd: () => !!state.room, kinds: () => Object.entries(KINDS).map(([id, title]) => ({ id, title })), picture: X.picture,
    kit: (kind) => Object.entries(PARTS).filter(([, P]) => P.kind === kind).map(([id, P]) => ({ id, title: P.title, about: P.about, n: state.room ? items().filter((it) => it.part === id).length : 0 })),
    lift: X.lift, drop: X.drop,
    options: () => [{ id: 'from', word: 'Interior', kind: 'pick', value: state.id, list: Object.entries(INTERIORS).map(([id, I]) => ({ id, title: I.title })) }, { id: 'level', word: 'Level', kind: 'steps', value: state.level, min: 1, max: LEVELS },
      { id: 'crew', word: 'Crew', icon: 'people', on: X.crew() }, ...(state.level >= SHIELD && !state.room ? [{ id: 'shield', word: 'Shield', icon: 'shield' }] : []), { id: 'reset', word: 'Start over', icon: 'reset' }],
    option(id, value) {
      if (T.looking) return; if (id === 'level') { state.level = Math.max(1, Math.min(LEVELS, value)); if (state.room && X.closed(state.room)) X.goTo(null); X.showAll(); } else if (id === 'crew') X.setCrew(!X.crew()); else if (id === 'shield') X.shield(); else if (id === 'from') { X.undos.length = 0; fresh.clear(); X.show(value); X.goTo(null); } else if (id === 'reset') { fresh.clear(); X.reset(); } tell();
    },
    views: () => [{ id: 'side', word: 'Turn round', icon: 'around', on: state.orbit.pitch < 1.35 }, { id: 'above', word: 'From above', icon: 'map', on: state.orbit.pitch >= 1.35 }, { id: 'ship', word: 'Whole ship', icon: 'station' }],
    view(id) { if (id === 'ship') X.goTo(null); else X.eye(id === 'above'); tell(); },
    checks: () => state.finds.map((f) => ({ how: f.how, what: `${ROOMS[f.at.room].title}: ${f.what}`, id: idOf(f) })),
    text: () => X.text(),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = openFile(text, 'interior'), it = r.error ? null : tidyInterior(r.content); if (!it) return r.error ?? 'There is nothing in this file'; if (by !== 'ai') { fresh.clear(); X.take(text); tell(); return null; }
      for (const id of Object.keys(ROOMS)) { const had = items(id).map(sign); it.rooms[id].items = it.rooms[id].items.map((x) => { const k = had.indexOf(sign(x)); if (k >= 0) { had.splice(k, 1); return x; } const n = tidyInterior({ rooms: { [id]: { items: [{ ...x, by: 'ai' }] } } }).rooms[id].items[0]; fresh.add(sign(n)); return n; }); }
      const held = item(), { interior, ...head } = r.file; X.remember(); state.file = { ...head, id: X.asFile().id, interior: null }; const sel = held ? items().findIndex((x) => x === held) : -1, same = sel >= 0 ? it.rooms[state.room].items.findIndex((x) => sign(x) === sign(held)) : -1; if (same < 0) X.setRing(null); X.setIt(it, { sel: same < 0 ? null : same }); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const it = own; own = null; X.setIt(it, { sel: null, live: true }); X.showAll(); tell(); } return null; }
      const r = openFile(text, 'interior'), it = r.error ? null : tidyInterior(r.content); if (!it) return r.error ?? 'There is nothing in this file'; own ??= state.it; state.sel = null; X.setRing(null); X.setIt(it, { sel: null, live: true }); tell(); return null;
    },
    undo() { T.look(null); X.undo(); tell(); },
  };
  return T;
}
