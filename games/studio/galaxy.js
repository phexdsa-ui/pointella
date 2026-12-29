// The Galaxy designer inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/galaxy-designer.html?in=studio.
// What a tool offers is written at the top of interior.js. Here the places are the 13 regions and the void, the things their systems and what
// drifts between them. All four on: a change goes on every team's side, as in the tool itself.
//   X, what the page lends: state, snap, setShape, edit, remember, hold, holdRegion, holdThing, drop, flyTo, flyAt, whole, eye, setMode, setStyle, setGrid, show, take, wrongFile, text, titleOf, tell the
//   galaxy's own story: write(title, story);  put, make, give, picture, aim(look, x, y), letGo(look, good)
import { LAYOUTS, SPECIALS, STARS } from '../lms/galaxy.js';
import * as G from '../lms/galaxy-shape.js';
import { VOID, VOID_LIMITS, addThing, changeThing, removeThing, thingsOf } from '../lms/galaxy-void.js';

const KINDS = { star: ['Stars', STARS], layout: ['Inside', LAYOUTS], special: ['Special', SPECIALS], void: ['Void', VOID] }, NONE = 'none';
const ICON = { island: 'home', wild: 'danger', front: 'attack', core: 'core' }, SPECIAL = { haven: 'pirates', nest: 'monster', graveyard: 'ships', wormhole: 'rift', comets: 'belt', ruin: 'ruin' };
const HUES = ['Red', 'Orange', 'Yellow', 'Green', 'Mint', 'Teal', 'Sky', 'Blue', 'Violet', 'Purple', 'Pink', 'Rose'], hueOf = (t) => Math.round(t * 12) % 12;
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x), sign = (x) => JSON.stringify(sorted(x ?? null)), same = (a, b) => sign(a) === sign(b);
const list = (table) => Object.entries(table).map(([id, T]) => ({ id, title: T.name })), deg = (r) => Math.round((r ?? 0) * 180 / Math.PI), rad = (d) => { const t = d * Math.PI / 180; return t - Math.round(t / Math.PI / 2) * Math.PI * 2; }, num = (v, or) => (Number.isFinite(+v) ? +v : or), hundred = (v) => Math.round(v * 1000) / 10;

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false, openAt = null, trees = null;
  const tell = () => { trees = null; if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const things = () => thingsOf(state.base, state.shape), sys = () => (state.sel >= 0 ? state.gal.systems[state.sel] : null), thing = () => (state.thing >= 0 ? things()[state.thing] : null), n0 = () => state.base.systems.length;
  const entry = (id) => (id >= n0() ? state.shape.added[id - n0()] : state.shape.systems[id]), opened = () => (state.sel >= 0 ? G.regionOf(sys()) : state.thing >= 0 ? 'void' : state.region ?? openAt);
  const lane = ([a, b]) => `lane ${a} ${b}`, keyOf = { system: (id) => entry(id) && `system ${sign(entry(id))}`, thing: (i) => `thing ${sign(things()[i])}`, region: (id) => state.shape.regions[id] && `region ${id} ${sign(state.shape.regions[id])}` };
  const lanesOf = (id) => [...fresh].filter((k) => k.startsWith('lane ') && k.split(' ').slice(1).includes(String(id))), isNew = (id) => fresh.has(keyOf.system(id)) || lanesOf(id).length > 0;
  const see = () => { if (!fresh.size) return; if (state.sel >= 0) { fresh.delete(keyOf.system(state.sel)); for (const k of lanesOf(state.sel)) fresh.delete(k); } else if (state.thing >= 0) fresh.delete(keyOf.thing(state.thing)); else if (state.region) fresh.delete(keyOf.region(state.region)); };
  const worst = (l) => (l.some((f) => f.how === 'wrong') ? 'wrong' : l.length ? 'look' : ''), idOf = (f) => (f.at.length ? `system ${f.at[0]}` : 'galaxy'), check = (f) => ({ how: f.how, what: f.what, id: idOf(f) });
  const firm = (s) => s.home != null || s.aerie != null || s.hall != null || s.own != null; // the game's own places keep their side
  const step = (next, live) => { const first = was ?? X.snap(); if (live) { was = first; X.setShape(next, { live: true }); return tell(); } was = null; if (!same(next, first.shape)) X.remember(first); X.setShape(next); tell(); };
  const T = {
    kind: 'galaxy', brush: 'star blue', way: 'pick', said: null, tell, see,
    get ready() { return state.ready; }, get title() { return X.titleOf(); }, get story() { return state.file?.story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree() {
      if (trees) return trees; const open = opened(), S = state.gal.systems, bad = new Map(); for (const f of state.finds) for (const i of f.at) if (bad.get(i) !== 'wrong') bad.set(i, f.how);
      const how = (ids) => worst(ids.filter((i) => bad.has(i)).map((i) => ({ how: bad.get(i) }))), by = new Map(G.REGIONS.map((r) => [r.id, []])); for (const s of S) if (s.own == null) by.get(G.regionOf(s)).push(s.id);
      return (trees = [{ id: 'galaxy', title: T.title, icon: 'galaxy', depth: 0, on: state.sel < 0 && state.thing < 0 && !state.region, place: true },
        ...G.REGIONS.flatMap(({ id, kind }) => { const ids = by.get(id); return [{ id: `region ${id}`, title: kind === 'front' && !state.shape.regions[id]?.name ? G.regionName(id).replace(/^(\w+) and (\w+) .*/, 'Battle: $1, $2') : G.regionName(id, state.shape), icon: ICON[kind], depth: 1, on: state.region === id, open: open === id, place: true, how: how(ids), fresh: fresh.has(keyOf.region(id)) || (open !== id && fresh.size > 0 && ids.some(isNew)) },
          ...(open === id ? ids.map((i) => ({ id: `system ${i}`, title: S[i].name, icon: SPECIAL[S[i].special] ?? (S[i].home != null ? 'station' : 'system'), depth: 2, on: i === state.sel, how: bad.get(i) ?? '', fresh: fresh.size > 0 && isNew(i) })) : [])]; }),
        { id: 'void', title: 'The void', icon: 'nebula', depth: 1, on: false, open: open === 'void', place: true, fresh: open !== 'void' && [...fresh].some((k) => k.startsWith('thing ')) },
        ...(open === 'void' ? things().map((o, i) => ({ id: `thing ${i}`, title: o.name || VOID[o.kind].name, icon: 'nebula', depth: 2, on: i === state.thing, fresh: fresh.has(keyOf.thing(i)) })) : [])]);
    },
    go(id) {
      const [what, k] = id.split(' '); if (state.mode) X.setMode(null);
      if (what === 'galaxy') { openAt = null; X.drop(); } else if (what === 'void') { openAt = opened() === 'void' && state.thing < 0 ? null : 'void'; X.drop(); }
      else if (what === 'region') { openAt = k; X.holdRegion(k); } else if (what === 'system' && state.gal.systems[k]) { X.hold(+k); X.flyTo([+k], 4); } else if (what === 'thing' && things()[k]) { if (state.style === 'tact') X.setStyle(state.other); X.holdThing(+k); X.flyAt(things()[k]); } // the tactical map leaves the void out
      see(); tell();
    },
    let() { if (state.mode) X.setMode(null); else { openAt = opened(); X.drop(); } tell(); },
    where() {
      const s = sys(), o = thing(), r = opened(); return { here: r && r !== 'void' ? `The person is in ${G.regionName(r, state.shape)} (region ${r}).` : 'The person looks at the whole of it.',
        picked: s ? `${s.name} (system ${s.id}${s.id >= n0() ? ', a new one' : ''}: ${s.star}, ${s.layout}${s.special ? `, ${s.special}` : ''}; lanes to ${state.gal.near[s.id].map((i) => state.gal.systems[i].name).join(', ') || 'nobody'})` : o ? `${o.name || VOID[o.kind].name} (in the void, ${o.kind}, number ${state.thing} of its list, at ${o.at.join(', ')})` : state.region ? `${G.regionName(state.region, state.shape)} (regions.${state.region})` : null, more: `What is changed goes ${state.all ? 'on all four sides (all: true)' : 'on one side only'}.` };
    },
    picked() {
      const s = sys(), o = thing(), r = state.region, place = (at) => ({ key: 'at', word: 'Place', kind: 'numbers', value: at.map(hundred), names: ['across', 'along'], step: 0.5 }), turn = (v) => ({ key: 'turn', word: 'Turn', kind: 'number', value: deg(v), unit: '°', step: 5 }), size = (v, [min, max]) => ({ key: 'size', word: 'Size', kind: 'number', value: Math.round(v * 100), unit: '%', step: 5, min: Math.round(min * 100), max: Math.round(max * 100) });
      if (s) { const side = !firm(s) && (s.zone === 'rim' || s.zone === 'outer'); return { title: s.name, about: `${X.number(s.id)}, ${G.regionName(G.regionOf(s), state.shape)}. ${state.gal.near[s.id].length} lanes${state.all && G.twins(state.base, state.shape, s.id) && s.id ? '. Changes go on all four sides, its name and story do not' : ''}`, thing: true, by: entry(s.id)?.by, story: s.story ?? '', checks: state.finds.filter((f) => f.at.includes(s.id)).map((f) => ({ ...check(f), id: `system ${s.id}` })),
        values: [{ key: 'name', word: 'Name', kind: 'text', value: s.name, max: G.LIMITS.name }, ...(s.id ? [{ key: 'star', word: 'Star', kind: 'pick', value: s.star, list: list(STARS) }, { key: 'layout', word: 'Inside', kind: 'pick', value: s.layout, list: list(LAYOUTS) }, { key: 'special', word: 'Special', kind: 'pick', value: s.special ?? NONE, list: [{ id: NONE, title: 'Nothing special' }, ...list(SPECIALS)] }, ...(side ? [{ key: 'zone', word: 'Side', kind: 'pick', value: s.zone, list: [{ id: 'rim', title: 'Home side' }, { id: 'outer', title: 'Gate side' }] }] : []), place([s.x, s.y])] : [])] }; }
      if (o) { const K = VOID[o.kind]; return { title: o.name || K.name, about: `${K.name}, in the void. Scenery only: no fleet goes there`, thing: true, by: o.by, story: o.story ?? '', checks: [], values: [{ key: 'name', word: 'Name', kind: 'text', value: o.name ?? '', max: VOID_LIMITS.name }, { key: 'tint', word: 'Colour', kind: 'pick', value: String(hueOf(o.tint)), list: HUES.map((title, i) => ({ id: String(i), title })) }, turn(o.turn), size(o.size / K.size, VOID_LIMITS.size.map((v) => v / K.size)), place(o.at)] }; }
      if (r) { const R = state.shape.regions[r], ids = state.gal.systems.filter((x) => x.own == null && G.regionOf(x) === r).map((x) => x.id); return { title: G.regionName(r, state.shape), about: `${ids.length} systems. Move, turn or size it with all that is in it`, thing: false, by: R?.by, story: R?.story ?? '', checks: state.finds.filter((f) => f.at.some((i) => ids.includes(i))).map(check), values: [{ key: 'name', word: 'Name', kind: 'text', value: G.regionName(r, state.shape), max: 40 }, turn(R?.turn), size(R?.size ?? 1, G.LIMITS.size), ...(r === 'core' ? [] : [{ ...place(R?.move ?? [0, 0]), word: 'Moved' }])] }; }
      const c = G.counts(state.base, state.shape); return { title: T.title, about: `${c.all} systems${c.added ? `, ${c.added} new` : ''}${c.changed ? `, ${c.changed} changed` : ''}${c.lanes ? `, ${c.lanes} lanes changed` : ''}. The players' galaxy stays as it is`, thing: false, story: T.story, checks: state.finds.map(check), values: [{ key: 'name', word: 'Name', kind: 'text', value: T.title, max: 40 }] };
    },
    set(key, value, live = false) {
      if (T.looking) return; const s = sys(), o = thing(), r = state.region, { base, shape, all } = state, text = typeof value === 'string' ? value.trimEnd() : value;
      if (key === 'name' || key === 'story') { if (live) return; const v = key === 'name' ? text.trim() : text;
        if (s) { if (key === 'name') { const twin = v && state.gal.systems.find((x) => x.id !== s.id && x.name.toLowerCase() === v.toLowerCase()); if (twin) return T.say(`${v} is there already (${X.number(twin.id)}): the name stays as it was`, true); if (!v && s.id >= n0()) return; } step(G.change(base, shape, s.id, { [key]: v || null }, false)); }
        else if (o) step(changeThing(base, shape, state.thing, { [key]: v })); else if (r) step(G.changeRegion(base, shape, r, { [key]: key === 'name' && v === G.regionName(r) ? null : v }, false)); else X.write(key === 'name' ? v || T.title : T.title, key === 'story' ? v : T.story); return tell(); }
      const from = was?.shape ?? shape; // while a finger slides, each step starts from what was there
      if (s && key === 'at') return step(G.moveTo(base, from, s.id, value.map((v, k) => num(v, hundred(k ? s.y : s.x)) / 100), all), live); if (s) return step(G.change(base, from, s.id, { [key]: value === NONE ? null : value }, all), live);
      const set = key === 'at' ? { [o ? 'at' : 'move']: value.map((v) => num(v, 0) / 100) } : key === 'turn' ? { turn: rad(num(value, 0)) } : key === 'size' ? { size: num(value, 100) / 100 * (o ? VOID[o.kind].size : 1) } : { tint: num(value, 0) / 12 };
      if (r && key === 'size') set.size = Math.max(G.LIMITS.size[0], Math.min(G.LIMITS.size[1], set.size)); if (o) step(changeThing(base, from, state.thing, set), live); else if (r) step(G.changeRegion(base, from, r, set, all), live);
    },
    setWay(way) { T.way = way; if (state.mode) X.setMode(null); tell(); },
    brushes: () => Object.entries(KINDS).filter(([k]) => k !== 'void').map(([k, [title, table]]) => ({ title, list: [...list(table), ...(k === 'special' ? [{ id: NONE, title: 'Nothing special' }] : [])].map((x) => ({ id: `${k} ${x.id}`, title: x.title })) })).concat({ title: 'Colour, for the void', list: HUES.map((title, i) => ({ id: `tint ${i}`, title })) }),
    paint(what, id) { const [k, v] = T.brush.split(' '); if (what === 'thing') { X.holdThing(id); if (k !== 'tint') return T.say('A thing in the void takes a colour, not a star: pick one as the brush', true); return T.set('tint', v); } X.hold(id); if (k === 'tint') return T.say('A system takes a star, an inside or a special place: pick one as the brush', true); X.give(id, { [k]: v === NONE ? null : v }); tell(); },
    can: (id) => (id === 'double' ? state.sel > 0 || state.thing >= 0 : id === 'remove' ? state.sel > 0 || state.thing >= 0 : true),
    add(id) { if (T.looking) return; const [k, v] = id.split(' '); X.place({ [k]: v }); see(); tell(); },
    double() {
      const s = sys(), o = thing(); if (T.looking) return; if (o) { const { kind, at, name, ...more } = o, r = addThing(state.base, state.shape, kind, [at[0] + o.size * 0.9, at[1] + o.size * 0.4], { ...more, by: 'person' }); if (!r) return T.say(`There is room for ${VOID_LIMITS.things} things in the void`, true); X.remember(); X.setShape(r.shape); X.holdThing(r.id); return T.say('One more, beside it'); }
      if (!s?.id) return; const r = G.addSystem(state.base, state.shape, G.freeSpot(state.gal, [s.x + 0.03, s.y + 0.015]), { to: s.id, star: s.star, layout: s.layout, special: s.special }, state.all); if (!r) return T.say(`There is room for ${G.LIMITS.added} new systems`, true); X.remember(); X.setShape(r.shape); X.hold(r.id); T.say(`${state.gal.systems[r.id].name} is new, just like ${s.name}, with a lane to it`);
    },
    remove() {
      const s = sys(), o = thing(); if (T.looking || (!s && !o)) return; if (o) { X.remember(); state.thing = -1; openAt = 'void'; X.setShape(removeThing(state.base, state.shape, things().indexOf(o))); X.drop(); return T.say(`${o.name || VOID[o.kind].name} is gone. Undo brings it back`); }
      if (s.id < n0()) return T.say(`${s.name} stays: the players' records hang on it. As it was takes your changes back`, true); openAt = G.regionOf(s); X.remember(); state.sel = -1; X.setShape(G.removeSystem(state.base, state.shape, s.id, state.all)); X.drop(); T.say(`${s.name} is gone. Undo brings it back`);
    },
    canAdd: () => true, kinds: () => Object.entries(KINDS).map(([id, [title]]) => ({ id, title })), picture(c, id) { const [k, v] = id.split(' '); X.picture(c, { [k]: v }); },
    kit: (kind) => Object.entries(KINDS[kind][1]).map(([id, L]) => ({ id: `${kind} ${id}`, title: L.name, about: kind === 'void' ? 'Scenery for the void' : 'A new system, or let go on one to change it', n: state.counts?.[kind][id] ?? 0 })),
    lift(id, x, y) { const [k, v] = id.split(' '); return !T.looking && X.aim({ [k]: v }, x, y); }, drop(id, good) { const [k, v] = id.split(' '); X.letGo({ [k]: v }, good && !T.looking); see(); tell(); },
    options() {
      const id = state.sel, cut = id >= 0 && [...state.shape.lanes.add, ...state.shape.lanes.cut].some((l) => l.includes(id)), R = state.shape.regions[state.region], back = id >= 0 ? id < n0() && (!!state.shape.systems[id] || cut) : !!R && ['move', 'turn', 'size'].some((k) => R[k] !== undefined);
      return [{ id: 'from', word: 'Galaxy', kind: 'pick', value: String(state.seed), list: X.seeds().map((f) => ({ id: String(f.seed), title: f.title })) }, { id: 'style', word: 'Style', kind: 'pick', value: state.style, list: X.styles() },
        { id: 'four', word: 'All four', icon: 'all', on: state.all }, { id: 'lanes', word: 'Lanes', icon: 'lanes', on: state.mode === 'link', off: id < 0 }, { id: 'grow', word: 'Grow', icon: 'orbit', on: state.mode === 'grow', off: id < 0 }, { id: 'plain', word: 'As it was', icon: 'back', off: !back }, { id: 'inside', word: 'Inside', icon: 'planet', off: id < 0 }, ...(state.style === 'tact' ? [{ id: 'borders', word: 'Borders', icon: 'grid', on: state.war.grid }] : []), { id: 'reset', word: 'Start over', icon: 'reset' }];
    },
    option(id, value) { // what it returns opens another piece: { piece, at }
      if (T.looking) return null; const { base, shape, all, sel } = state;
      if (id === 'from') { fresh.clear(); openAt = null; X.show(+value); } else if (id === 'style') X.setStyle(value); else if (id === 'four') { state.all = !all; T.say(state.all ? 'What you change goes on all four sides, so every team has the same' : 'What you change goes on this one side only'); }
      else if (id === 'lanes' || id === 'grow') { const m = id === 'lanes' ? 'link' : 'grow'; X.setMode(state.mode === m ? null : m); } else if (id === 'borders') X.setGrid(!state.war.grid); else if (id === 'reset') { fresh.clear(); X.reset(); }
      else if (id === 'plain') { if (sel >= 0) step(G.plain(base, shape, sel, all)); else if (state.region) step(G.changeRegion(base, shape, state.region, { move: null, turn: null, size: null }, all)); T.say('Back as it was made'); }
      else if (id === 'inside' && sel >= 0) return { piece: 'system', at: `galaxy=${state.seed}&system=${sel}&from=galaxy` }; tell(); return null;
    },
    views: () => { const p = X.pitch(); return [{ id: 'side', word: 'From the side', icon: 'around', on: p < 0.8 }, { id: 'above', word: 'From above', icon: 'map', on: p > 1.35 }, { id: 'near', word: 'Go to what is picked', icon: 'closeup' }, { id: 'whole', word: 'Whole galaxy', icon: 'whole' }]; },
    view(id) { if (id === 'whole') X.whole(); else if (id === 'near') { if (state.sel >= 0) X.flyTo([state.sel], 1.5); else if (state.thing >= 0) X.flyAt(thing()); else if (state.region) X.flyTo(state.gal.systems.filter((s) => G.regionOf(s) === state.region).map((s) => s.id), 1.3); } else X.eye(id === 'above' ? 1.55 : 0.6); tell(); },
    checks: () => state.finds.map(check), text: () => X.text(),
    take(text, { by = 'person' } = {}) {
      T.look(null); const { error, file, shape } = X.wrongFile(text); if (error) return error; if (by !== 'ai') { fresh.clear(); openAt = null; X.take(text); tell(); return null; } if (file.base.seed !== state.seed) return `It grew from Galaxy ${file.base.seed}, the open one from Galaxy ${state.seed}`;
      const old = state.shape, held = sys()?.seed, gas = thing()?.seed, had = new Set(old.added.map(sign)), hadThings = new Set(things().map(sign)), hadLanes = new Set([...old.lanes.add.map(lane), ...old.lanes.cut.map(lane)]);
      for (const [id, e] of Object.entries(shape.systems)) if (!same(e, old.systems[id])) { e.by = 'ai'; fresh.add(`system ${sign(e)}`); } for (const e of shape.added) if (!had.has(sign(e))) { e.by = 'ai'; fresh.add(`system ${sign(e)}`); }
      for (const [id, e] of Object.entries(shape.regions)) if (!same(e, old.regions[id])) { e.by = 'ai'; fresh.add(`region ${id} ${sign(e)}`); } for (const o of shape.void ?? []) if (!hadThings.has(sign(o))) { o.by = 'ai'; fresh.add(`thing ${sign(o)}`); } for (const l of [...shape.lanes.add, ...shape.lanes.cut]) if (!hadLanes.has(lane(l))) fresh.add(lane(l));
      X.remember(); const { galaxy, ...head } = file; state.file = { ...head, id: JSON.parse(X.text()).id }; if (state.mode) X.setMode(null);
      if (held !== undefined) state.sel = state.sel < n0() ? state.sel : ((i) => (i < 0 ? -1 : n0() + i))(shape.added.findIndex((a) => a.seed === held)); if (gas !== undefined) state.thing = thingsOf(state.base, shape).findIndex((o) => o.seed === gas); X.setShape(shape); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; state.sel = state.thing = -1; X.setShape(o, { live: true }); X.recheck(); tell(); } return null; }
      const { error, file, shape } = X.wrongFile(text); if (error) return error; if (file.base.seed !== state.seed) return `It grew from Galaxy ${file.base.seed}, the open one from Galaxy ${state.seed}`; own ??= state.shape; if (state.mode) X.setMode(null); X.drop(); X.setShape(shape, { live: true }); X.recheck(); tell(); return null;
    },
    undo() { T.look(null); X.undo(); tell(); },
  };
  return T;
}
