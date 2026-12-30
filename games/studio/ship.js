// The Ship designer inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/ship-designer.html?in=studio.
// What a tool offers is written at the top of interior.js. A ship is parts that sit on each other's spots, one paint for all of it and a weapon.
//   X, what the page lends: state, undos, setShip, setRing, hold, remember, keep, inspect, show, load, put, swapFor, move, picture, free, word, placeOf, spotsNow,
//   aim(id, x, y), letGo(id, good), test(what), testing(), eye(yaw, pitch), pitch(), near(i), whole(), text, undo, reset
import { KINDS, LIMITS, PARTS, LIKES, WEAPON_IDS, spotsFor, tidyShip, tree, twin, without } from '../../src/ships/parts/parts.js';
import { AREAS, OWN } from '../../src/ships/parts/paint.js';
import { TEMPLATES } from '../../src/ships/parts/templates.js';
import { readShip, shipFile } from '../../src/ships/parts/file.js';
import { SHIPS, SHIP_TEAMS } from '../../src/ships/ships.js';
import { WEAPONS } from '../../src/ships/battle.js';

const NAMES = { plates: 'Plates', belly: 'Belly', metal: 'Metal', stripes: 'Stripes', light: 'Lights' }, plain = (t) => String(t ?? '').replace(/[<>]/g, ''), copyOf = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const all = (v, or, k = 1) => [0, 1, 2].map((i) => Math.round((v?.[i] ?? or) * k)), big = (w) => w.replace('the ', '').replace(/^./, (c) => c.toUpperCase());

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false;
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const parts = () => state.ship.parts, held = () => (state.ring ? parts()[state.sel] : null), title = (i) => PARTS[parts()[i].part].title, at = (id) => +id.split(' ')[1];
  const sign = (p, list) => JSON.stringify({ ...p, by: 0, to: list[p.to]?.part }), isFresh = (i) => parts()[i].by === 'ai' && fresh.has(sign(parts()[i], parts())), check = (f) => ({ how: f.how, what: f.what, id: `part ${f.at.part}` }); // a part has no name of its own: it is known by what it is and what it sits on
  const now = () => ({ ship: copyOf(state.ship), file: state.file && copyOf(state.file) }), back = (o) => { state.file = o.file; X.setShip(o.ship, { live: true }); X.inspect(); };
  const done = (first) => { if (!same(first, now())) { X.remember(first.ship, first.file); X.inspect(); X.keep(); } X.showAll(); tell(); };
  const step = (go, live) => { const first = was ?? now(); go(); was = live ? first : null; if (live) tell(); else done(first); };
  const change = (n, live) => step(() => { const list = parts().slice(), p = list[state.sel]; list[state.sel] = { ...p, ...n, ...(p.by && { by: 'person' }) }; X.setShip({ ...state.ship, parts: list }, { live: true }); }, live);
  const fits = (p, i) => Object.keys(PARTS).filter((id) => { const round = PARTS[id].group === 'round'; return i === 0 ? PARTS[id].group === 'hull' : p.on === 'middle' ? round : !round && spotsFor(parts()[p.to].part, id).includes(p.on); });
  const T = {
    kind: 'ship', brush: '#408cff', hint: 'Tap the ship: all of that kind takes it', way: 'pick', said: null, asks: null, adding: false, tell, isFresh,
    see() { const p = held(); if (p) fresh.delete(sign(p, parts())); tell(); }, ask(what) { T.asks = what; tell(); },
    get ready() { return state.ready; }, get title() { return state.ship.title; }, get story() { return state.file?.story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree: () => [{ id: 'ship', title: T.title, icon: 'ships', depth: 0, on: !held(), place: true }, ...tree(state.ship).map(({ i, deep }) => ({ id: `part ${i}`, title: title(i), icon: PARTS[parts()[i].part].icon, depth: deep + 1, on: !!held() && i === state.sel, how: state.found.some((f) => f.at.part === i) ? 'look' : '', fresh: isFresh(i) }))],
    go(id) { if (id === 'ship' || !parts()[at(id)]) T.let(); else X.hold(at(id)); tell(); },
    let() { state.sel = 0; state.spot = null; X.setRing(null); tell(); },
    where() { const p = held(), of = TEMPLATES[state.file?.base?.template ?? state.id]; return { here: `It was started from the ${of?.title ?? 'ship'}, ${parts().length} of ${LIMITS.parts} parts.`, picked: p ? `${title(state.sel)}, ${X.placeOf(p)} (ship.parts[${state.sel}])` : null }; },
    picked() {
      const p = held(), i = state.sel, S = state.ship;
      if (!p) return { title: T.title, about: `${parts().length} of ${LIMITS.parts} parts. ${X.sizes()}. The paint is one for the whole ship`, thing: false, story: T.story, checks: state.found.map(check),
        values: [{ key: 'title', word: 'Name', kind: 'text', value: S.title, max: 24 }, { key: 'weapon', word: 'Weapon', kind: 'pick', value: S.weapon, list: WEAPON_IDS.map((id) => ({ id, title: WEAPONS[id].name })) }, ...AREAS.map((a, k) => ({ key: a, word: NAMES[a], kind: 'colour', value: S.paint?.[a] ?? (a === 'light' ? SHIP_TEAMS.find((t) => t.id === state.team).color : OWN[k]) }))] };
      const P = PARTS[p.part], spots = i && p.on !== 'middle' ? spotsFor(parts()[p.to].part, p.part).filter((s) => s === p.on || (X.free(p.to, s, i) && !(p.mirror && s === twin(p.on)))) : [];
      return { title: P.title, about: `${P.about}. ${big(X.placeOf(p))}`, thing: true, by: p.by, story: p.story ?? '', checks: state.found.filter((f) => f.at.part === i).map(check),
        values: [{ key: 'part', word: 'Part', kind: 'pick', value: p.part, list: fits(p, i).map((id) => ({ id, title: PARTS[id].title })) }, ...(spots.length ? [{ key: 'on', word: 'Sits on', kind: 'pick', value: p.on, list: spots.map((s) => ({ id: s, title: big(X.word(s)) })) }] : []),
          { key: 'size', word: 'Size', kind: 'number', unit: '%', step: 5, min: LIMITS.size[0] * 100, max: LIMITS.size[1] * 100, value: Math.round((p.size ?? 1) * 1000) / 10 }, { key: 'stretch', word: 'Shape', kind: 'numbers', names: ['wide', 'high', 'long'], unit: '%', step: 5, min: LIMITS.stretch[0] * 100, max: LIMITS.stretch[1] * 100, value: all(p.stretch, 1, 100) },
          { key: 'turn', word: 'Turn', kind: 'numbers', names: ['nod', 'swing', 'roll'], unit: '°', step: 5, min: -LIMITS.turn, max: LIMITS.turn, value: all(p.turn, 0) }, ...(i ? [{ key: 'out', word: 'Out', kind: 'number', unit: '%', step: 5, min: LIMITS.out[0] * 100, max: LIMITS.out[1] * 100, value: Math.round((p.out ?? 0) * 1000) / 10 }] : [])] };
    },
    set(key, value, live = false) {
      if (T.looking) return; const p = held();
      if (key === 'story') { if (live) return; const text = plain(value).trim(); if (p) return change({ story: text || undefined }); return step(() => { const f = shipFile(state.ship, { template: state.file?.base?.template ?? state.id }, state.file ?? {}); if (text) f.story = text; else delete f.story; state.file = f; }); }
      if (p) {
        if (key === 'part') { if (value !== p.part) { X.swapFor(value); tell(); } return; } if (key === 'on') { if (value !== p.on) step(() => X.move({ i: p.to, on: value }, true)); return; }
        const v = [value].flat(); if (!v.every(Number.isFinite)) return tell(); return change({ [key]: key === 'turn' ? v : key === 'stretch' ? v.map((x) => x / 100) : v[0] / 100 }, live);
      }
      if (AREAS.includes(key)) return step(() => X.setShip({ ...state.ship, paint: { ...state.ship.paint, [key]: value } }, { live: true }), live);
      if (!live) step(() => X.setShip({ ...state.ship, [key]: value }, { live: true })); if (key === 'weapon') X.again();
    },
    setWay(way) { T.way = way; if (['move', 'turn', 'size'].includes(way) && X.testing()) X.test(null); tell(); },
    paint(area) { if (area < 0) return T.say('That stays as it is. Tap the hull, the metal, the stripes or the lights', true); state.sel = 0; X.setRing(null); T.set(AREAS[area], T.brush); T.say(`${NAMES[AREAS[area]]}, everywhere on the ship`); },
    can: () => !!held() && state.sel > 0, canAdd: () => true, add(id) { if (T.looking) return; X.put(id); tell(); },
    double() {
      const p = held(), i = state.sel; if (T.looking || !p || !i) return; const list = parts(), limb = tree(state.ship).map((x) => x.i).filter((k) => { for (let j = k; j !== undefined; j = list[j].to) if (j === i) return true; return false; }).sort((a, b) => a - b);
      if (list.length + limb.length > LIMITS.parts) return T.say(`A ship has at most ${LIMITS.parts} parts`, true); let to = p.to, on = p.on, more = {};
      if (on === 'middle') more = { size: Math.min(LIMITS.size[1], (p.size ?? 1) * 1.2) }; else { on = null; for (const b of [p.to, 0, ...list.keys()]) { if (limb.includes(b)) continue; const free = spotsFor(list[b].part, p.part).filter((s) => X.free(b, s)); on = [...LIKES[p.part] ?? [], ...free].find((s) => free.includes(s)); if (on) { to = b; break; } } if (!on) return T.say('No free spot is left for one more', true); more = { mirror: !!twin(on) && X.free(to, twin(on)) }; }
      const n = limb.map((k, j) => ({ ...list[k], by: 'person', ...(j ? { to: list.length + limb.indexOf(list[k].to) } : { to, on, ...more }) })), t = tidyShip({ ...state.ship, parts: [...list, ...n] }); if (t.parts.length < list.length + limb.length) return T.say('That goes too deep: put it nearer to the hull', true);
      step(() => X.setShip(t, { sel: list.length, live: true })); X.hold(list.length); T.say(`One more: ${title(state.sel)}, ${X.placeOf(parts()[state.sel])}`);
    },
    remove() { const p = held(); if (T.looking || !p || !state.sel) return; const name = title(state.sel); step(() => X.setShip(without(state.ship, state.sel), { sel: 0, live: true })); T.let(); T.say(`${name} is off. Undo brings it back`); },
    kinds: () => Object.entries(KINDS).map(([id, t]) => ({ id, title: t })), picture: X.picture, kit: (kind) => Object.entries(PARTS).filter(([, P]) => P.kind === kind).map(([id, P]) => ({ id, title: P.title, about: P.about, n: parts().filter((p) => p.part === id).length })),
    lift: (id, x, y) => !T.looking && X.aim(id, x, y), drop(id, good) { X.letGo(id, good && !T.looking); tell(); },
    options() {
      const p = held(), on = X.testing(); return [{ id: 'from', word: 'Ship', kind: 'pick', value: state.id, list: Object.entries(TEMPLATES).map(([id, S]) => ({ id, title: S.title })) }, { id: 'team', word: 'Team', kind: 'pick', value: state.team, list: SHIP_TEAMS.map((t) => ({ id: t.id, title: t.name })) }, { id: 'both', word: 'Both sides', icon: 'split', on: !!p?.mirror, off: !p?.on || !twin(p.on) },
        { id: 'fly', word: 'Fly', icon: 'boost', on: on === 'fly' }, { id: 'fight', word: 'Fight', icon: 'attack', on: on === 'fight' }, { id: 'rival', word: 'Rival', kind: 'pick', value: state.rival, list: X.rivals.map((id) => ({ id, title: SHIPS[id].title })) }, { id: 'reset', word: 'Start over', icon: 'reset' }];
    },
    option(id, value) {
      if (T.looking) return null; const p = held(); if (id === 'from') { fresh.clear(); X.show(value); } else if (id === 'team') X.team(value); else if (id === 'both') { if (!p.mirror && !X.free(p.to, twin(p.on), state.sel)) T.say('Something sits on the other side already', true); else change({ mirror: !p.mirror }); }
      else if (id === 'fly' || id === 'fight') X.test(X.testing() === id ? null : id); else if (id === 'rival') X.rival(value); else if (id === 'reset') { fresh.clear(); X.reset(); } tell(); return null;
    },
    views: () => [{ id: 'side', word: 'From the side', icon: 'around', on: X.pitch() < 1.2 }, { id: 'above', word: 'From above', icon: 'map', on: X.pitch() >= 1.2 }, { id: 'near', word: 'Go to what is picked', icon: 'closeup' }, { id: 'whole', word: 'Whole ship', icon: 'whole' }],
    view(id) { if (id === 'whole') X.whole(); else if (id === 'near') { if (held()) X.near(state.sel); } else X.eye(...(id === 'above' ? [Math.PI, 1.5] : [0.75, 0.3])); tell(); },
    checks: () => state.found.map(check), text: () => X.text(),
    take(text, { by = 'person' } = {}) {
      T.look(null); if (by !== 'ai') { const e = X.load(text); if (!e) fresh.clear(); tell(); return e; } const r = readShip(text); if (r.error) return r.error;
      const first = now(), p = held(), old = first.ship.parts, mine = p && sign(p, old), left = old.map((x) => sign(x, old)), theirs = r.ship.parts, f = JSON.parse(X.text());
      const list = theirs.map((x) => { const k = left.indexOf(sign(x, theirs)); if (k < 0) return { ...x, by: 'ai' }; left[k] = null; return { ...x, by: old[k].by }; }), is = list.map((x) => sign(x, list)); is.forEach((s, i) => { if (list[i].by === 'ai' && !old.some((x) => sign(x, old) === s)) fresh.add(s); });
      const sel = mine ? is.indexOf(mine) : -1; was = null; state.file = { ...r.file, id: f.id, base: f.base }; X.setShip({ ...r.ship, parts: list }, { sel: Math.max(0, sel), live: true }); if (sel < 0) T.let(); done(first); X.again(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; back(o); T.let(); } return null; }
      const r = readShip(text); if (r.error) return r.error; own ??= now(); T.let(); back({ ship: r.ship, file: r.file }); X.again(); tell(); return null;
    },
    undo() { T.look(null); X.undo(); tell(); },
  };
  return T;
}
