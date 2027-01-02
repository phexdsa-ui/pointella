// The scene editor inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/scene-editor.html?in=studio.
// What a tool offers is written at the top of interior.js. A scene is two people, what they say, and what flies behind them. Its script stays in
// the preview beside the picture: that is where people write.
//   X, what the page lends: state, undos, snap, set, remember, keep, fresh, back(snap), head, sceneFile, readScene, takeBack, tale(who) (the character's story as it is now), BOSSES, SETS, CAST, player, playFrom, stopPlay,
//   addLine(after, side), putShip(id), picture, aim(id, x, y), text, take, undo, say(i), restart(mode)
import { LIMITS, MODES, MOODS, PLACES, SHOW, changeMode } from '../../src/story/script.js';
import { borrow, chapterIn, isNews, linkOf, renew } from '../../src/story/borrow.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { SHIPS, SHIP_TEAMS } from '../../src/ships/ships.js';
import { PRESETS } from '../../src/plugins/presets.js';

const plain = (t, most = 4000) => String(t ?? '').replace(/[<>]/g, '').trim().slice(0, most), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), pct = (v) => Math.round((v ?? 0.5) * 1000) / 10, one = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const WAYS = { flyby: [['height', 'Down'], ['depth', 'Far off'], ['speed', 'Speed'], ['at', 'Along']], boss: [['height', 'Up'], ['radius', 'Away'], ['speed', 'Speed'], ['at', 'Round']] }; // what a ship of these two kinds has; the fleets of the other two keep their places
const MOOD_LIST = MOODS.map((id) => ({ id, title: PRESETS[id].label }));

export function plug(X) {
  const { state } = X, heard = [], fresh = new Set(); let was = null, own = null, told = false, at = 'scene'; // at: what is picked: scene, left, right, boss, 'ship 2', 'line 0'
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const S = () => state.scene, num = () => +at.split(' ')[1], held = (what) => (at.startsWith(what) ? S()[`${what}s`][num()] : null), line = () => held('line'), ship = () => held('ship'), own2 = () => !!WAYS[S().mode], sign = (l) => JSON.stringify([l.side, l.text, l.mood, l.at, l.show]), isFresh = (l) => l.by === 'ai' && fresh.has(sign(l));
  const exists = (id) => (/^(line|ship) /.test(id) ? !!S()[`${id.split(' ')[0]}s`][+id.split(' ')[1]] : ['scene', 'left', 'right'].includes(id) || (id === 'boss' && !!S().boss)), idOf = (f) => (f.at?.line !== undefined ? `line ${f.at.line}` : f.at?.lines ? `line ${f.at.lines[0]}` : 'scene'), check = (f) => ({ how: f.how, what: f.what, id: idOf(f) });
  const step = (n, how, live = false) => { const first = was ?? X.snap(); if (live) { was = first; return; } was = null; X.set({ ...S(), ...n }, how); if (X.snap() !== first) X.remember(first); if (!exists(at)) at = 'scene'; tell(); };
  const inLine = (n, i = num()) => S().lines.map((l, k) => (k === i ? { ...l, ...n, by: 'person' } : l)), inShip = (n) => S().ships.map((f, k) => (k === num() ? { ...f, ...n } : f));
  const who = (l) => RIGGED[S()[l.side]].title, shipList = () => Object.keys(SHIPS).map((id) => ({ id, title: SHIPS[id].title })), castList = () => X.CAST.map((id) => ({ id, title: RIGGED[id].title }));
  const T = {
    kind: 'scene', brush: 'joy', way: 'pick', said: null, tell, get at() { return at; }, isFresh,
    get ready() { return state.ready || !!state.error; }, get title() { return state.file.title; }, get story() { return state.file.story ?? ''; }, get steps() { return X.undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree() {
      const s = S(), ofLine = (i) => state.found.find((f) => f.at?.line === i)?.how ?? '', node = (id, title, icon, depth, more = {}) => ({ id, title, icon, depth, on: id === at, ...more });
      return [node('scene', T.title, 'film', 0, { place: true, how: state.found.some((f) => f.how === 'wrong') ? 'wrong' : '' }), node('left', `${RIGGED[s.left].title}, left`, 'face', 1), node('right', `${RIGGED[s.right].title}, right`, 'face', 1), { ...node('script', 'What they say', 'chat', 1), place: true }, ...s.lines.map((l, i) => node(`line ${i}`, l.text.trim() || 'No words yet', 'chat', 2, { how: ofLine(i), fresh: isFresh(l) })),
        ...(s.boss ? [node('boss', s.boss.name, 'monster', 1)] : []), ...s.ships.map((f, i) => node(`ship ${i}`, SHIPS[f.ship].title, 'ships', s.boss ? 2 : 1))];
    },
    go(id) { at = exists(id) ? id : 'scene'; const l = line(); if (l) { fresh.delete(sign(l)); state.sel = num(); X.show(num()); } X.mark(); tell(); },
    let() { at = 'scene'; X.mark(); tell(); },
    where() { const s = S(), l = line(), f = ship(); return { here: `A ${MODES[s.mode][0].toLowerCase()}: ${RIGGED[s.left].title} at the left, ${RIGGED[s.right].title} at the right, ${one(s.lines.length, 'line')}.`, picked: l ? `what ${who(l)} says: "${l.text}" (scene.lines[${num()}])${linkOf(s, l, X.tale) ? `, from the chapter "${linkOf(s, l, X.tale).title}" of their story` : ''}` : f ? `the ship ${SHIPS[f.ship].title} (scene.ships[${num()}])` : at === 'boss' ? `the monster ${s.boss.name} (scene.boss)` : at === 'scene' ? null : `${RIGGED[s[at]].title} (scene.${at})` }; },
    picked() {
      const s = S(), l = line(), f = ship(), base = { story: T.story, checks: state.found.filter((x) => at === 'scene' || idOf(x) === at || (l && x.at?.lines?.includes(num()))).map(check) }, teams = SHIP_TEAMS.map((t) => ({ id: t.id, title: t.name ?? t.id })), side = [{ id: 'left', title: RIGGED[s.left].title }, { id: 'right', title: RIGGED[s.right].title }];
      if (l) return { ...base, title: `Line ${num() + 1}`, about: `${who(l)} says it${l.by === 'ai' ? '. From Claude: Keep it or Not this, over the picture' : ''}. The story below is the scene's`, thing: true, by: l.by, values: [{ key: 'text', word: 'Says', kind: 'text', value: l.text, max: LIMITS.text }, { key: 'side', word: 'Who', kind: 'pick', value: l.side, list: side }, { key: 'mood', word: 'Mood', kind: 'pick', value: l.mood ?? '', list: [{ id: '', title: 'As the words are' }, ...MOOD_LIST] }, { key: 'place', word: 'Camera points at', kind: 'pick', value: l.show ? l.show.what ?? 'ring' : '', list: [{ id: '', title: 'Nothing, it stays' }, { id: 'ring', title: 'A place' }, ...PLACES.map(({ id, title }) => ({ id, title }))] },
        ...(l.show ? [['x', 'Across', 100], ['y', 'Down', SHOW.low * 100], ['near', 'How near', 100]].map(([key, word, max]) => ({ key, word, kind: 'number', unit: '%', step: 5, min: 0, max, value: pct(l.show[key]) })) : []), ...(l.at === undefined ? [] : [{ key: 'at', word: 'Comes at', kind: 'number', unit: 's', step: 0.5, min: 0, max: 90, value: l.at }])] };
      if (f) return { ...base, title: SHIPS[f.ship].title, about: own2() ? 'One of the ships behind them. Drag it in the picture, or set it here' : 'One of a fleet: another ship can take its place, the place stays', thing: true, values: [{ key: 'ship', word: 'Ship', kind: 'pick', value: f.ship, list: shipList() }, ...(WAYS[s.mode] ?? []).map(([key, word]) => ({ key, word, kind: 'number', unit: '%', step: 5, min: 0, max: 100, value: pct(f[key]) }))] };
      if (at === 'boss') return { ...base, title: s.boss.name, about: s.mode === 'boss' ? 'What the ships fight' : 'The vault: both fleets turn on it', thing: true, values: s.mode === 'boss' ? [{ key: 'boss', word: 'Monster', kind: 'pick', value: s.boss.id, list: X.BOSSES.map((b) => ({ id: b.id, title: b.name })) }, { key: 'x', word: 'Across', kind: 'number', unit: '%', step: 5, min: 0, max: 100, value: pct(s.boss.x) }, { key: 'y', word: 'Down', kind: 'number', unit: '%', step: 5, min: 0, max: 100, value: pct(s.boss.y) }] : [] };
      if (at !== 'scene') return { ...base, title: RIGGED[s[at]].title, about: `At the ${at}, says ${one(s.lines.filter((x) => x.side === at).length, 'line')}`, thing: true, values: [{ key: 'who', word: 'Who', kind: 'pick', value: s[at], list: castList() }] };
      return { ...base, title: T.title, about: `${MODES[s.mode][0]}, ${one(s.lines.length, 'line')}. Write in the script: Enter starts the next line`, thing: false, values: [{ key: 'title', word: 'Name', kind: 'text', value: T.title, max: 60 }, { key: 'left', word: 'Left', kind: 'pick', value: s.left, list: castList() }, { key: 'right', word: 'Right', kind: 'pick', value: s.right, list: castList() }, ...(s.teams ?? []).map((t, n) => ({ key: `team${n}`, word: n ? 'Right fleet' : 'Left fleet', kind: 'pick', value: t, list: teams }))] };
    },
    set(key, value, live = false) {
      if (T.looking) return; const s = S();
      if (key === 'story' || key === 'title') { if (live) return; const v = plain(value, key === 'title' ? 60 : 4000), first = X.snap(); if (key === 'title' && !v) return tell(); state.file = X.sceneFile(s, { ...X.head(), [key]: v }, state.file); if (!same(JSON.parse(first).file, state.file)) { X.remember(first); X.keep(); } return tell(); }
      if (line()) { if (live) return; if (key === 'at') { const l = { ...line(), at: Math.max(0, Math.min(90, +value || 0)), by: 'person' }, rest = s.lines.filter((_, k) => k !== num()), k = rest.findIndex((x) => x.at > l.at), n = k < 0 ? rest.length : k; at = `line ${n}`; return step({ lines: rest.toSpliced(n, 0, l) }, 'lines'); } if (['place', 'x', 'y', 'near'].includes(key)) return T.point(key === 'place' ? (value ? { what: value === 'ring' ? undefined : value } : null) : { [key]: (+value || 0) / 100 });
        step({ lines: inLine({ [key]: key === 'mood' ? value || undefined : value }) }, 'lines'); if (key === 'mood') X.say(num()); return; }
      if (ship()) { if (key === 'ship') return live ? null : step({ ships: inShip({ ship: value }) }, 'all'); if (!Number.isFinite(+value)) return tell(); return T.fly({ [key]: +value / 100 }, live); }
      if (live) return; if (at === 'boss') return step({ boss: key === 'boss' ? { ...s.boss, ...X.BOSSES.find((b) => b.id === value) } : { ...s.boss, [key]: +value / 100 } }, 'all'); if (key === 'who') key = at;
      if (key === 'left' || key === 'right') return step({ [key]: value }, 'all'); const n = +key.slice(4), t = s.teams.slice(); if (t[1 - n] === value) t[1 - n] = t[n]; t[n] = value; step({ teams: t }, 'all');
    },
    point(n) { // where the camera points while the line in hand is said; null: it stays
      if (T.looking || !line()) return; step({ lines: inLine({ show: n ? { ...SHOW, ...line().show, ...n } : undefined }) }, 'lines'); X.say(num());
    },
    fly(n, live) { // the ship in hand, moved where it flies: the scene goes on
      const first = was ?? X.snap(), f = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, k === 'at' ? ((v % 1) + 1) % 1 : Math.max(0, Math.min(1, v))])); was = first; const ships = inShip(f); X.player()?.setFlight?.(num(), f); state.scene = { ...S(), ships }; if (live) return tell(); step({ ships }, 'none');
    },
    turnShip() { if (!T.looking && ship() && own2()) step({ ships: inShip({ dir: -ship().dir }) }, 'all'); },
    lineTo(i, k) { // a line carried to another place; in a battle story the moments stay where they are and the words change places
      const l = S().lines, n = l.slice(), [x] = n.splice(i, 1); if (T.looking || k === i || k < 0 || k >= l.length) return tell(); n.splice(k, 0, x); at = `line ${k}`; step({ lines: n.map((y, j) => (l[j].at === undefined ? y : { ...y, at: l[j].at })) }, 'lines');
    },
    setWay(way) { T.way = way; X.mark(); tell(); }, brushes: () => [{ title: 'How they say it', list: MOOD_LIST }],
    paint(id) { T.go(id); if (!line()) return T.say('The brush holds a mood: tap a line', true); T.set('mood', T.brush); },
    can: () => !!line() || (!!ship() && own2()), canAdd: () => true,
    add(id) {
      if (T.looking) return; const [what, x] = id.split(' '), s = S();
      if (what === 'line') { if (s.lines.length >= LIMITS.lines) return T.say(`A scene has at most ${LIMITS.lines} lines`, true); return X.addLine(line() ? num() : s.lines.length - 1, x); }
      if (what === 'cast') { const side = at === 'right' || line()?.side === 'right' ? 'right' : 'left'; return T.put(side, x); }
      if (what === 'tale') { const c = +id.split(' ')[2], n = chapterIn(s, x, c, X.tale), name = X.tale(x).chapters[c].title; if (!n.left.length) return T.say('All its lines are in the script'); const lines = borrow(s, x, c, n.left, X.tale); if (lines.error) return T.say(lines.error, true); at = `line ${s.lines.length}`; step({ lines }, 'lines'); X.show(s.lines.length); X.mark(); return T.say(`${one(n.left.length, 'line')} of "${name}" at the end of the script`); }
      if (what === 'boss') { if (s.mode !== 'boss') return T.say('A monster needs a boss fight: pick that kind over the picture', true); at = 'boss'; return T.set('boss', x); }
      if (!own2()) { if (!ship()) return T.say('The two fleets keep their places: pick a ship first, then the one that takes its place', true); return T.set('ship', x); }
      if (s.ships.length >= LIMITS.ships[s.mode][1]) return T.say(`At most ${LIMITS.ships[s.mode][1]} ships`, true); const first = X.snap(); state.ship = null; X.putShip(x, first); at = `ship ${S().ships.length - 1}`; X.mark(); tell();
    },
    put(side, id) { at = side; if (S()[side] !== id) step({ [side]: id }, 'all'); T.say(`${RIGGED[id].title} is at the ${side}`); },
    double() {
      const s = S(), l = line(), f = ship(), i = num(); if (T.looking || !T.can()) return; if (l) { if (s.lines.length >= LIMITS.lines) return T.say(`A scene has at most ${LIMITS.lines} lines`, true); const nx = s.lines[i + 1], n = { ...l, by: 'person', ...(l.at === undefined ? {} : { at: nx ? (l.at + nx.at) / 2 : Math.min(90, l.at + 3) }) }; at = `line ${i + 1}`; return step({ lines: s.lines.toSpliced(i + 1, 0, n) }, 'lines'); }
      if (s.ships.length >= LIMITS.ships[s.mode][1]) return T.say(`At most ${LIMITS.ships[s.mode][1]} ships`, true); at = `ship ${s.ships.length}`; step({ ships: [...s.ships, { ...f, at: (f.at + 0.13) % 1, height: (f.height + 0.25) % 1 }] }, 'all');
    },
    remove() {
      const s = S(), i = num(); if (T.looking || !T.can()) return; if (line()) { at = 'scene'; step({ lines: s.lines.filter((_, k) => k !== i) }, 'lines'); return T.say('The line is out. Undo brings it back'); }
      if (s.ships.length <= LIMITS.ships[s.mode][0]) return T.say('One ship has to fight it', true); at = 'scene'; step({ ships: s.ships.filter((_, k) => k !== i) }, 'all'); T.say('The ship is out. Undo brings it back');
    },
    kinds: () => [{ id: 'line', title: 'Lines' }, { id: 'cast', title: 'People' }, { id: 'tale', title: 'Chapters' }, ...(S().mode === 'boss' ? [{ id: 'boss', title: 'Monsters' }] : []), ...X.SETS.map(([id, title]) => ({ id, title }))], picture: X.picture,
    kit(kind) {
      const s = S(); if (kind === 'line') return ['left', 'right'].map((x) => ({ id: `line ${x}`, title: `${RIGGED[s[x]].title} says`, about: 'A line after the one picked, else at the end', n: s.lines.filter((l) => l.side === x).length })); if (kind === 'cast') return X.CAST.map((id) => ({ id: `cast ${id}`, title: RIGGED[id].title, about: 'Tap: takes the place at the left, or of the one picked. Or drag to a side', n: (s.left === id) + (s.right === id) }));
      if (kind === 'tale') return [...new Set([s.left, s.right])].flatMap((who) => X.tale(who).chapters.map((c, i) => ({ id: `tale ${who} ${i}`, title: `${i + 1} ${c.title || 'No title'}`, about: `${RIGGED[who].title} tells it: its lines at the end of the script`, n: chapterIn(s, who, i, X.tale).in })));
      if (kind === 'boss') return X.BOSSES.map((b) => ({ id: `boss ${b.id}`, title: b.name, about: 'What the ships fight', n: +(s.boss?.id === b.id) })); return Object.keys(SHIPS).filter((id) => SHIPS[id].set === kind).map((id) => ({ id: `ship ${id}`, title: SHIPS[id].title, about: own2() ? 'One more behind them' : 'Takes the place of the ship picked', n: s.ships.filter((f) => f.ship === id).length }));
    },
    lift: (id, x, y) => !T.looking && X.aim(id, x, y), drop(id, good) { const to = X.aim.to; X.aim.to = null; X.mark(); if (!good || T.looking) return T.say('Let go over the picture or the script, or just tap it'); if (id.startsWith('cast')) return T.put(to, id.slice(5)); if (id.startsWith('line') && to !== null) at = `line ${to}`; T.add(id); },
    options() { const l = line(); return [{ id: 'mode', word: 'Kind', kind: 'pick', value: S().mode, list: Object.entries(MODES).map(([id, [title]]) => ({ id, title })) }, { id: 'play', word: state.playing ? 'Stop' : 'Play', icon: state.playing ? 'pause' : 'film', on: state.playing }, { id: 'say', word: 'Say it', icon: 'hear', off: !l }, { id: 'voice', word: 'Voice', icon: 'sound', on: !!X.player()?.voice?.on }, { id: 'keep', word: 'Keep', icon: 'ok', off: l?.by !== 'ai' }, { id: 'back', word: 'Not this', icon: 'nope', off: l?.by !== 'ai' }, ...(l && isNews(l, linkOf(S(), l, X.tale)) ? [{ id: 'renew', word: 'New words', icon: 'chat' }] : []), { id: 'new', word: 'New scene', icon: 'roll' }]; },
    option(id, value) {
      if (T.looking) return null; const s = S();
      if (id === 'mode') { if (value !== s.mode) { at = 'scene'; step(changeMode(s, X.fresh(value, state.file.base?.seed).scene), 'mode'); } } else if (id === 'play') { if (state.playing) X.stopPlay(); else X.playFrom(0); } else if (id === 'say') X.say(num()); else if (id === 'voice') { const V = X.player()?.voice; if (V) { V.on = !V.on; if (V.on) V.unlock(); else V.stop(); } }
      else if (id === 'renew') { step({ lines: renew(s, [num()], X.tale) }, 'lines'); T.say('The words of the chapter as they are now'); }
      else if (id === 'keep') { step({ lines: inLine({}) }, 'none'); T.say('Kept: it is yours now'); } else if (id === 'back') { const n = X.takeBack(s.lines, num(), state.before ?? []); if (n.length < s.lines.length) at = 'scene'; step({ lines: n }, 'lines'); T.say('As it was before'); } else if (id === 'new') { at = 'scene'; fresh.clear(); X.restart(s.mode); T.say('A new scene. Undo brings yours back'); } tell(); return null;
    },
    views: () => [], view() { /* the picture has its own place, its keys are over it */ },
    checks: () => state.found.map(check), text: () => X.text(),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = X.readScene(text, { bosses: X.BOSSES }); if (r.error) return r.error; const first = X.snap(), old = S(), had = old.lines.map(sign), hold = line() && sign(line()); at = 'scene'; was = null; state.before = structuredClone(old.lines); let lines = r.scene.lines;
      if (by === 'ai') { const left = had.slice(); lines = lines.map((l) => { const k = left.indexOf(sign(l)); if (k >= 0) { left[k] = null; const { by: _, ...x } = l, b = old.lines[k].by; return b ? { ...x, by: b } : x; } fresh.add(sign(l)); return { ...l, by: 'ai' }; }); state.file = { ...r.file, id: JSON.parse(X.text()).id }; } else { fresh.clear(); state.file = r.file; }
      const next = { ...r.scene, lines }, stay = same({ ...next, lines: 0 }, { ...old, lines: 0 }), k = hold ? lines.findIndex((l) => sign(l) === hold) : -1; if (k >= 0) at = `line ${k}`; X.set(next, stay && state.ready ? 'lines' : 'all'); X.remember(first); X.mark(); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; own = null; at = 'scene'; X.back(o); tell(); } return null; }
      const r = X.readScene(text, { bosses: X.BOSSES }); if (r.error) return r.error; own ??= X.snap(); at = 'scene'; X.back(JSON.stringify({ scene: r.scene, file: r.file, before: null })); tell(); return null;
    },
    undo() { T.look(null); X.undo(); if (!exists(at)) at = 'scene'; X.mark(); tell(); },
  };
  return T;
}
