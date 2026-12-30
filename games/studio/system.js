// The System designer inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/system-designer.html?in=studio.
// What a tool offers is written at the top of interior.js. Here everything goes round one star: planets with their moons, belts, the comet, and
// the things that sit on them or lie in the open.
//   X, what the page lends: state, undos, now, remember, keep, setDesign, setRing, hold, show, load, put, picture, KIT, KINDS, sys, systems, whereIs, zone, find,
//   near(id, close), eye(pitch), pitch(), whole(), aim(id, x, y), letGo(id, good), nextName, lapAt, speed, nextSpeed, text, undo, reset
import { BELTS, BELT_FORM, COMETS, COMET_FORM, LIMITS, LOOKS, R, THINGS, beltOf, changed, changesOf, checkSystem, cometOf, fixed, freeId, markedBy, nameOf, partOf, roomFor, tidySystem, without } from '../lms/system-design.js';
import { SKIES, SKY_FORM as S, SKY_SEEDS, skyForm } from '../lms/system-looks.js';
import { STARS } from '../lms/galaxy.js';
import { open as openFile } from '../../src/studio/file.js';

const ICON = { sun: 'system', planet: 'planet', moon: 'orbit', belt: 'belt', comet: 'orbit', sky: 'nebula' }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = (t) => String(t ?? '').replace(/[<>]/g, ''), names = (table) => Object.entries(table).map(([id, t]) => ({ id, title: t.name ?? t.title ?? t }));
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const part100 = (key, word, [lo, hi], step = 5) => ({ key, word, unit: '%', step, min: Math.round(lo * 100), max: Math.round(hi * 100), get: (o) => Math.round(o[key] * 1000) / 10, put: (v) => ({ [key]: v / 100 }) });
const round = (key, word) => ({ key, word, unit: '°', step: 5, get: (o) => Math.round(o[key] * 360), put: (v) => ({ [key]: ((v / 360) % 1 + 1) % 1 }) }), whole = (key, word, [min, max], step = 10) => ({ key, word, step, min, max, get: (o) => Math.round(o[key]), put: (v) => ({ [key]: v }) });
const time = ([min, max]) => ({ key: 'lap', word: 'A round', unit: 'min', step: 1, min, max, get: (o) => Math.round(Math.abs(o.lap) * 10) / 10, put: (v, o) => ({ lap: Math.max(min, Math.min(max, Math.abs(v))) * Math.sign(o.lap) }) }); // the other way round is a key over the picture
const skyHue = (k, own, word) => ({ ...round(k, word), put: (v, o) => { const h = ((v / 360) % 1 + 1) % 1; return { [k]: Math.abs(h - o[own]) < 0.002 ? null : h }; } }); // at its star's colour it follows the star
const OUT = part100('orb', 'Out', LIMITS.orb, 1), F = BELT_FORM, C = COMET_FORM, VALUES = {
  sun: [part100('size', 'Size', LIMITS.starSize)], planet: [whole('r', 'Size', LIMITS.r), OUT, round('at', 'Round'), time(LIMITS.lap)], moon: [whole('r', 'Size', LIMITS.moonR, 5), whole('d', 'Out', LIMITS.d), round('at', 'Round'), time(LIMITS.moonLap)],
  belt: [OUT, part100('wide', 'Width', F.wide), part100('high', 'Height', F.high), whole('gaps', 'Gaps', F.gaps, 1), part100('gap', 'Gap', F.gap), part100('full', 'Amount', F.full), part100('size', 'Rocks', F.size), part100('clump', 'Bunches', F.clump), { key: 'lean', word: 'Lean', unit: '°', step: 1, min: F.lean[0], max: F.lean[1], get: (o) => Math.round(o.lean * 10) / 10, put: (v) => ({ lean: v }) }, round('to', 'Toward')],
  comet: [part100('size', 'Size', C.size), part100('tail', 'Tail', C.tail), part100('a', 'Way', C.a, 1), part100('e', 'Egg', C.e), round('turn', 'Turn'), round('at', 'Round'), time(C.lap)], sky: [skyHue('hue', 'own', 'Colour'), skyHue('hue2', 'own2', 'Second'), ...[['much', 'Strength'], ['size', 'Size'], ['full', 'Amount'], ['dark', 'Dark dust'], ['swirl', 'Swirl']].map(([k, word]) => part100(k, word, S[k])), round('turn', 'Turn'), ...[['grain', 'Grain'], ['stars', 'Stars'], ['dots', 'Dots']].map(([k, word]) => part100(k, word, S[k])), whole('seed', 'Another', SKY_SEEDS, 1)], thing: [part100('orb', 'Out', [0.02, 0.98], 1), round('at', 'Round')] };
const BRUSHES = [['world', 'Planets and moons', LOOKS], ['star', 'The star', STARS], ['belt', 'Belts', BELTS], ['comet', 'The comet', COMETS], ['thing', 'Things', THINGS]], FITS = { sun: 'star', planet: 'world', moon: 'world', belt: 'belt', comet: 'comet', thing: 'thing' };

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false;
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const w = () => (state.sel ? partOf(state.design, state.sel) : null), form = (p = w()) => (p.type === 'sun' ? state.design.star : p.type === 'belt' ? beltOf(p.o, p.main) : p.type === 'comet' ? cometOf(p.o) : p.type === 'sky' ? skyForm(p.o, state.design.star.kind) : p.o), fixes = () => state.found.find((f) => f.at === state.sel && f.fix);
  const isFresh = (id) => fresh.has(id) && partOf(state.design, id)?.o?.by === 'ai', worst = (id) => { const l = found().filter((f) => f.at === id); return l.some((f) => f.how === 'wrong') ? 'wrong' : l.length ? 'look' : ''; }, found = () => state.found.filter((f) => !/from the AI/.test(f.what) || [...fresh].some(isFresh)), check = (f) => ({ how: f.how, what: f.what, id: f.at && f.at !== 'system' ? f.at : 'system' });
  const step = (next, live = false, story = state.story) => { const first = was ?? X.now(); state.story = story; if (live) { was = first; X.setDesign(next, { live: true }); return tell(); } was = null; X.setDesign(next); if (!same(first.design, state.design) || first.story !== state.story) X.remember(first); X.keep(); tell(); };
  const set = (n, live) => step(changed(state.design, state.sel, { ...n, ...(w().type !== 'sun' && { by: 'person' }) }), live), movable = (p) => !!p && p.type !== 'sun' && !p.main && p.type !== 'comet' && p.type !== 'sky';
  const T = {
    kind: 'system', brush: 'world mint', way: 'pick', said: null, tell, isFresh, see() { if (state.sel) fresh.delete(state.sel); tell(); },
    get ready() { return state.ready; }, get title() { return X.sys().name; }, get story() { return state.story; }, get steps() { return X.undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree() {
      const d = state.design, node = (id, depth, icon) => { const p = partOf(d, id); return { id, title: nameOf(d, id), icon: icon ?? (p.type === 'thing' ? THINGS[p.o.what].icon : ICON[p.type]), depth, on: id === state.sel, how: worst(id), fresh: isFresh(id) }; }, sits = (on, depth) => d.things.filter((t) => t.on === on).map((t) => node(t.id, depth));
      return [{ id: 'system', title: T.title, icon: 'system', depth: 0, on: !state.sel, place: true, how: worst('system') }, node('sun', 1), ...[...d.planets].sort((a, b) => a.orb - b.orb).flatMap((p) => [node(p.id, 1), ...sits(p.id, 2), ...p.moons.flatMap((m) => [{ ...node(m.id, 2), title: 'Moon' }, ...sits(m.id, 3)])]),
        ...d.belts.flatMap((b, i) => [node(b.id, 1), ...(i ? [] : sits('belt', 2))]), node('comet', 1), ...sits('comet', 2), node('sky', 1), ...sits('open', 1)];
    },
    go(id) { if (id === 'system' || !partOf(state.design, id)) T.let(); else { X.hold(id); X.near(id); } tell(); },
    let() { state.sel = null; X.setRing(null); tell(); },
    where() { const p = w(), s = X.sys(); return { here: `It is system ${s.id} of Galaxy ${state.seed}, ${X.zone()}.`, picked: p ? `${nameOf(state.design, state.sel)} (${p.type === 'sun' ? 'star' : p.type === 'comet' || p.type === 'sky' ? p.type : `the ${p.type} with id ${state.sel}`})` : null }; },
    picked() {
      const p = w(), d = state.design; if (!p) return { title: T.title, about: `${X.zone()}. ${count(d.planets.length, 'planet')}, ${count(d.planets.reduce((n, x) => n + x.moons.length, 0), 'moon')}, ${count(d.things.length, 'thing')}. The players' system stays as it is`, thing: false, story: state.story, checks: found().map(check), values: [] };
      const o = form(p), kind = p.type === 'sun' ? ['kind', 'Kind', STARS] : p.type === 'belt' ? ['kind', 'Made of', BELTS] : p.type === 'comet' ? ['kind', 'Kind', COMETS] : p.type === 'sky' ? ['kind', 'Kind', SKIES] : p.type === 'thing' ? ['what', 'What', Object.fromEntries(Object.entries(THINGS).filter(([, x]) => x.kind === THINGS[o.what].kind))] : ['look', 'Look', LOOKS];
      const nums = VALUES[p.type].filter((v) => !(p.type === 'thing' && (o.on === 'open' ? false : o.on === 'belt' ? v.key === 'orb' : true)) && !(p.main && ['lean', 'to'].includes(v.key))); // the main belt lies flat; what sits on a body has no way of its own
      return { title: nameOf(d, state.sel), about: p.type === 'thing' ? `${THINGS[o.what].about}. ${X.whereIs(state.sel)}` : X.whereIs(state.sel), thing: true, by: p.o?.by, story: ['sun', 'comet'].includes(p.type) ? d.stories[state.sel] ?? '' : p.o.story ?? '', checks: found().filter((f) => f.at === state.sel).map(check),
        values: [...(p.type === 'planet' ? [{ key: 'name', word: 'Name', kind: 'text', value: o.name, max: LIMITS.name }] : []), { key: kind[0], word: kind[1], kind: 'pick', value: o[kind[0]], list: names(kind[2]) }, ...nums.map(({ get, put, ...v }) => ({ ...v, kind: 'number', value: get(o) }))] };
    },
    set(key, value, live = false) {
      if (T.looking) return; const p = w(), d = state.design; if (key === 'story') { if (live) return; const text = plain(value); if (!p) return step(d, false, text); return ['sun', 'comet'].includes(p.type) ? step({ ...d, stories: { ...d.stories, [state.sel]: text } }) : set({ story: text }); }
      if (!p) return; if (key === 'name') { if (!live && value.trim()) set({ name: value.trim() }); return tell(); } const V = VALUES[p.type].find((v) => v.key === key); if (!V) return set({ [key]: value }, live); if (Number.isFinite(+value)) set(V.put(+value, form(p)), live);
    },
    setWay(way) { T.way = way; tell(); }, brushes: () => BRUSHES.map(([k, title, table]) => ({ title, list: names(table).map((x) => ({ id: `${k} ${x.id}`, title: x.title })) })),
    paint(id) { const [k, v] = T.brush.split(' '), p = partOf(state.design, id); X.hold(id); if (FITS[p.type] !== k) return T.say(`The brush holds something for ${BRUSHES.find((b) => b[0] === k)[1].toLowerCase()}. Pick another one over the picture`, true); set({ [k === 'world' ? 'look' : k === 'thing' ? 'what' : 'kind']: v }); },
    can: () => movable(w()), canAdd: () => true, add(id) { if (!T.looking) X.put(id); tell(); },
    double() {
      const p = w(), d = state.design; if (T.looking || !movable(p)) return; let n = null, id = null; const more = (l, o) => ({ ...d, [l]: [...d[l], o] });
      if (p.type === 'planet') { if (d.planets.length >= LIMITS.planets) return T.say(`A system has at most ${LIMITS.planets} planets`, true); id = freeId(d, 'p'); const o = { ...p.o, id, name: X.nextName(d), by: 'person', moons: p.o.moons.map((m, i) => ({ ...m, id: `${id}m${i + 1}`, by: 'person' })) }; let free = roomFor(d, o); if (free === null) { o.moons = []; free = roomFor(d, o); } if (free === null) return T.say('No way round the star is free for one of its size', true); Object.assign(o, { orb: free, at: (o.at + 0.38) % 1, lap: X.lapAt(free) * Math.sign(o.lap) }); n = more('planets', o); }
      else if (p.type === 'moon') { const l = p.p.moons; if (l.length >= LIMITS.moons) return T.say(`${p.p.name} has ${LIMITS.moons} moons already`, true); id = freeId(d, `${p.p.id}m`); n = changed(d, p.p.id, { moons: [...l, { ...p.o, id, d: Math.min(LIMITS.d[1], Math.max(...l.map((m) => m.d + m.r)) + p.o.r + 60), at: (p.o.at + 0.38) % 1, by: 'person' }] }); }
      else if (p.type === 'belt') { if (d.belts.length >= LIMITS.belts) return T.say(`A system has at most ${LIMITS.belts} belts`, true); id = freeId(d, 'b'); n = more('belts', { ...p.o, id, by: 'person', orb: roomFor(d, { id: '', r: 150, orb: p.o.orb, moons: [] }) ?? Math.min(LIMITS.orb[1], p.o.orb + 0.06) }); }
      else { if (d.things.length >= LIMITS.things) return T.say(`A system has at most ${LIMITS.things} things`, true); id = freeId(d, 't'); n = more('things', { ...p.o, id, by: 'person', ...(p.o.at !== undefined && { at: (p.o.at + 0.04) % 1 }) }); }
      X.remember(); X.setDesign(n, { sel: id }); X.hold(id); T.say(`One more: ${nameOf(state.design, id)}`);
    },
    remove() { const p = w(); if (T.looking || !movable(p)) return; const name = nameOf(state.design, state.sel), n = without(state.design, state.sel); X.remember(); state.sel = null; X.setRing(null); X.setDesign(n); T.say(`${name} is gone. Undo brings it back`); },
    kinds: () => Object.entries(X.KINDS).map(([id, [title]]) => ({ id, title })), picture: X.picture,
    kit: (kind) => { const d = state.design, here = (id) => { const [k, v] = id.split(' '); return k === 'world' ? d.planets.filter((p) => p.look === v).length : k === 'belt' ? d.belts.filter((b) => (b.kind ?? 'stone') === v).length : k === 'sky' ? +(d.sky.kind === v) : k === 'moon' ? d.planets.reduce((s, p) => s + p.moons.length, 0) : k === 'thing' ? d.things.filter((t) => t.what === v).length : 0; }; return Object.entries(X.KIT).filter(([id, K]) => id !== 'icon nebula' && (K.kind === kind || (kind === 'space' && K.kind === 'belt'))).map(([id, K]) => ({ id, title: K.title, about: K.note ?? THINGS[id.split(' ')[1]]?.about ?? 'Tap it, or drag it into the system', n: here(id) })); },
    lift: (id, x, y) => !T.looking && X.aim(id, x, y), drop(id, good) { X.letGo(id, good && !T.looking); tell(); },
    options() { const p = w(), o = p && form(p), [, word, icon] = X.speed(); return [{ id: 'find', word: 'System', kind: 'find', value: T.title, list: X.systems() }, { id: 'galaxy', word: 'Galaxy', icon: 'galaxy' }, { id: 'time', word, icon, on: state.speed > 0 }, { id: 'nebula', word: 'Haze', icon: 'nebula', on: state.design.nebula }, { id: 'ring', word: 'Ring', icon: 'planet', on: !!o?.ringed, off: p?.type !== 'planet' }, { id: 'back', word: 'Other way', icon: 'around', off: !o?.lap }, { id: 'fix', word: 'Fix', icon: 'repair', off: !fixes() }, { id: 'reset', word: 'Start over', icon: 'reset' }]; },
    option(id, value) {
      if (T.looking) return null; if (id === 'galaxy') return { piece: 'galaxy', at: `seed=${state.seed}&system=${state.id}` }; const o = w() && form();
      if (id === 'find') { const s = X.find(value); if (s < 0) T.say('No system has that name or number', true); else if (s !== state.id) { fresh.clear(); X.show(s); } } else if (id === 'time') X.nextSpeed(); else if (id === 'nebula') step({ ...state.design, nebula: !state.design.nebula }); else if (id === 'ring') set({ ringed: !o.ringed }); else if (id === 'back') set({ lap: -o.lap }); else if (id === 'fix') { step(fixed(state.design, fixes())); T.say('Moved to the nearest free place'); } else if (id === 'reset') { fresh.clear(); X.reset(); } tell(); return null;
    },
    views: () => [{ id: 'side', word: 'From the side', icon: 'around', on: X.pitch() < 1.2 }, { id: 'above', word: 'From above', icon: 'map', on: X.pitch() >= 1.2 }, { id: 'near', word: 'Go to what is picked', icon: 'closeup' }, { id: 'whole', word: 'Whole system', icon: 'whole' }],
    view(id) { if (id === 'whole') X.whole(); else if (id === 'near') { if (state.sel) X.near(state.sel, true); } else X.eye(id === 'above' ? 1.5 : 0.8); tell(); },
    checks: () => found().map(check), text: () => X.text(),
    read(text) { const r = openFile(text, 'system'), d = r.error ? null : tidySystem(r.content), b = r.file?.base ?? {}, s = X.sys(); return !d ? { error: r.error ?? 'There is no star system in this file' } : { file: r.file, design: d, mine: (Number(b.seed) || 1) === state.seed && (s.added ? b.systemSeed === s.seed : Number(b.system) === s.id && !b.systemSeed) }; },
    take(text, { by = 'person' } = {}) {
      T.look(null); if (by !== 'ai') { const e = X.load(text); if (!e) fresh.clear(); tell(); return e; } const r = T.read(text); if (r.error) return r.error; if (!r.mine) return `It is another system: ${r.file.title}`;
      const old = X.now(), n = markedBy(old.design, r.design, 'ai'); for (const c of changesOf(old.design, n)) if (c.id && c.id !== 'system') fresh.add(c.id); state.extra = { ...r.file, id: JSON.parse(X.text()).id }; X.remember(old); state.story = plain(r.file.story); X.setDesign(n); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; state.story = o.story; state.sel = null; X.setDesign(o.design, { live: true }); X.setRing(null); tell(); } return null; }
      const r = T.read(text); if (r.error) return r.error; if (!r.mine) return `It is another system: ${r.file.title}`; own ??= X.now(); state.sel = null; X.setRing(null); state.story = plain(r.file.story); X.setDesign(r.design, { live: true }); tell(); return null;
    },
    undo() { T.look(null); X.undo(); tell(); },
  };
  return T;
}
