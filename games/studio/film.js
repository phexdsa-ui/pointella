// A film inside the studio (docs/studio.md, "A film in it"): what games/studio.html asks of games/films.html?in=studio.
// What a tool offers is written at the top of interior.js. A film's shots stand in code (src/story/shots.js), their lengths in its sound; what a person gives here is what they see:
// a mark and a note for a shot, and its camera turned a little (src/story/film-file.js). Claude reads it and changes the film.
//   X, what the page lends: film, show(id), load() -> the film (window.__cut of games/film.html), cut() the same if it is there, win(), light, setLight(on), room, loading
import { FILMS } from '../../src/story/shots.js';
import { MARKS, TURN, checkFilm, clock, filmFile, isFilm, lengthOf, readFilm, shotsOf, tidyFilm } from '../../src/story/film-file.js';
import { createUndos, recall, store } from '../../ui/desk.js';
import { write } from '../../src/studio/file.js';

const KEEP = 'pointella.films', copyOf = (x) => JSON.parse(JSON.stringify(x)), sign = (x) => JSON.stringify(x), NONE = [0, 0, 1], one = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, WORDS = { move: 'Drag sideways: through the film', turn: 'Drag: turns this shot\'s camera, and it stays so', size: 'Drag up: this shot\'s camera comes nearer', paint: 'Tap the picture: this shot gets the mark' };

export function plug(X) {
  const heard = [], undos = createUndos(60), kept = recall(KEEP, {}), files = {}, fresh = new Set(); let told = false, at = null, own = null, held = null, failed = null; // at: the shot in hand; own: this film's file while a mock-up is shown; held: the file before a value that still slides
  for (const [id, f] of Object.entries(kept.files ?? {})) { const r = isFilm(id) ? readFilm(f) : { error: 1 }; if (!r.error && r.film === id) files[id] = r.file; }
  if (!X.film) X.show(isFilm(kept.at) ? kept.at : 'newyear'); else X.show(X.film);
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const file = () => files[X.film] ??= filmFile(X.film, { shots: {} }), shots = () => file().film.shots, list = () => shotsOf(X.film), cut = () => X.cut(), keep = () => { if (!own) store(KEEP, { at: X.film, files: Object.fromEntries(Object.entries(files).filter(([, f]) => f.story || Object.keys(f.film.shots).length)) }); };
  const base = (n) => FILMS[X.film].shots[n].turn ?? null, turnOf = (n) => shots()[n]?.turn ?? base(n) ?? NONE, tag = (n) => `${X.film} ${n} ${sign(shots()[n] ?? null)}`;
  // the cameras as they are set, on the film that is loaded
  const show = () => { const c = cut(); if (!c) return; c.cut.shots.forEach((s, n) => { s.turn = shots()[n]?.turn ?? base(n) ?? undefined; }); if (!c.playing) c.paint(c.t, 0); };
  const put = (f) => { files[X.film] = f; show(); };
  function step(next, live = false) { // live: a finger still slides, one step to take back at the end
    if (own) return; const was = held ?? copyOf(file()); held = live ? was : null; put(next); if (!live) { if (sign(was) !== sign(file())) undos.push({ film: X.film, file: was }); keep(); } tell();
  }
  const say = (n, what, live) => { const s = list()[n], content = copyOf(file().film), x = { ...content.shots[n], at: s.from, is: s.is, ...what }; delete x.by; content.shots[n] = x; step({ ...file(), film: tidyFilm(X.film, content) }, live); };
  const shotAt = (t) => list().findLast((s) => t >= s.from - 1e-6)?.n ?? 0, look = (n) => { at = n; fresh.delete(tag(n)); };
  // the film, loaded if it isn't; then what somebody wanted of it
  async function use(then) { try { const had = cut(); if (!had) { failed = null; tell(); } const c = had ?? await X.load(); if (!c) return; if (!had) { wire(X.win()); show(); if (at !== null) c.jump(list()[at].from + 0.05); } then?.(c); } catch (e) { failed = e.message; T.say(`The film could not be loaded: ${e.message}`, true); X.away(); } tell(); }

  // ---- the fingers on the picture. Pick: a tap plays and pauses, a drag looks round for a moment; the other ways are ours
  function wire(w) {
    const wide = w.document.getElementById('wide'); let f = null, soon = 0; const mine = (e) => T.way !== 'pick' && T.way !== 'turn' && !e.target.closest?.('#stick, #moves'), here = () => shotAt(cut().t);
    const settle = () => { const c = cut(), L = c?.look, n = c && here(); if (!c || !['turn', 'size'].includes(T.way) || (!L.yaw && !L.pitch && L.zoom === 1)) return; const s = list()[n], t = turnOf(n), to = [t[0] + L.yaw, t[1] + L.pitch, t[2] * L.zoom]; L.reset(); if (!s.camera) { show(); return T.say('There is no camera in this shot', true); } look(n); say(n, { turn: to }); };
    w.addEventListener('pointerdown', (e) => {
      if (own || e.button) return; const c = cut(); if (T.way !== 'pick') c.pause(true); f = { x: e.clientX, y: e.clientY, t: c.t, far: 0, near: turnOf(here())[2], n: here() }; if (mine(e)) { e.stopPropagation(); try { wide.setPointerCapture(e.pointerId); } catch { /* a simulated finger */ } } }, true);
    w.addEventListener('pointermove', (e) => {
      if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.far = Math.max(f.far, Math.hypot(dx, dy)); if (!mine(e)) return; e.stopPropagation(); if (f.far < 6) return;
      if (T.way === 'move') { f.to = f.t + dx / wide.clientWidth * 20; if (!f.asked) { const g = f; g.asked = true; w.requestAnimationFrame(() => { g.asked = false; const c = cut(); if (c) { c.jump(g.to); look(shotAt(c.t)); tell(); } }); } }
      if (T.way === 'size' && list()[f.n].camera) { look(f.n); const t = turnOf(f.n); say(f.n, { turn: [t[0], t[1], Math.max(1, Math.min(TURN.near, f.near * Math.exp(-dy / wide.clientHeight * 1.2)))] }, true); f.slid = true; } }, true);
    const up = (e) => {
      if (!f) return; const g = f; f = null; if (mine(e)) e.stopPropagation(); if (g.slid) return step(file()); if (T.way === 'size' && g.far >= 6 && !list()[g.n].camera) return T.say('There is no camera in this shot', true); if (T.way === 'turn') return void w.setTimeout(settle, 0); if (g.far >= 6 || e.type === 'pointercancel' || e.target.closest?.('#stick, #moves')) return;
      if (T.way === 'paint') T.paint(here()); else if (T.way === 'pick' && !cut().game) T.option('play'); };
    w.addEventListener('pointerup', up, true); w.addEventListener('pointercancel', up, true);
    w.addEventListener('wheel', () => { clearTimeout(soon); soon = setTimeout(settle, 250); }, { passive: true });
    w.addEventListener('keydown', (e) => { if (/^( |Arrow.*|Escape)$/.test(e.key)) return; const k = new KeyboardEvent('keydown', { key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, bubbles: true, cancelable: true }); if (!window.dispatchEvent(k)) e.preventDefault(); }); // the studio's own keys, from inside the film too
  }
  // while it plays the shot on show is the one in hand; it waits while somebody writes about one
  const writing = () => { try { return parent !== window && /^(TEXTAREA|INPUT|SELECT)$/.test(parent.document.activeElement?.tagName ?? ''); } catch { return false; } };
  let was = null; setInterval(() => { const c = cut(), on = !!c?.playing; if (on && writing()) { c.pause(true); T.say('It waits while you write'); } else if (on) { const n = shotAt(c.t); if (n !== at) { look(n); tell(); } } const is = `${on} ${!!c?.game}`; if (is !== was) { was = is; tell(); } }, 150);

  const T = {
    kind: 'film', brush: 'good', way: 'pick', said: null, tell, get at() { return at; },
    get ready() { return true; }, get title() { return file().title; }, get story() { return file().story ?? ''; }, get steps() { return undos.length; }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    tree() {
      return [{ id: 'films', title: 'Films', icon: 'film', depth: 0, place: true, on: false }, ...Object.keys(FILMS).flatMap((id) => { const open = id === X.film; return [{ id: `film ${id}`, title: FILMS[id].title, icon: 'play', depth: 1, open, place: true, on: open && at === null, how: '' },
        ...(open ? list().map((s) => { const m = shots()[s.n]?.mark; return { id: `shot ${s.n}`, title: `${clock(s.from)} ${s.title}`, icon: m === 'good' ? 'ok' : s.play ? 'dance' : s.says.length ? 'say' : s.camera ? 'photo' : 'grid', depth: 2, on: s.n === at, how: m === 'new' ? 'wrong' : m === 'again' ? 'look' : '', fresh: fresh.has(tag(s.n)) }; }) : [])]; })];
    },
    go(id) {
      const [what, x] = id.split(' '); if (what === 'films') return T.let(); if (what === 'film') { if (x !== X.film && isFilm(x)) { T.look(null); held = null; at = null; X.show(x); keep(); } else at = null; return tell(); }
      const s = list()[+x]; if (!s) return; look(s.n); tell(); use((c) => { if (at === s.n) c.jump(s.from + 0.05); });
    },
    let() { at = null; tell(); },
    where() { const s = at === null ? null : list()[at], n = Object.keys(shots()).length; return { here: `The film ${X.film} (games/film.html?film=${X.film}), ${clock(lengthOf(X.film))} long.`, picked: s ? `shot ${s.n}, "${s.title}" from ${clock(s.from)} (film.shots.${s.n}; the shot list counts from 0)` : null, more: n ? `${one(n, 'shot')} with a mark, a note or a turned camera: node tools/studio/check-film.mjs .studio/piece.json prints them.` : '' }; },
    picked() {
      const L = list(), checks = T.checks().filter((c) => at === null || c.id === `shot ${at}`); if (at === null) return { title: T.title, about: `${FILMS[X.film].about} ${clock(lengthOf(X.film))}, ${L.length} shots, ${Object.values(shots()).filter((x) => x.mark).length} of them marked`, thing: false, checks, story: T.story, values: [] };
      const s = L[at], x = shots()[at], t = turnOf(at); return { title: `${clock(s.from)} ${s.title}`, about: `Shot ${at + 1} of ${L.length}, ${s.secs.toFixed(1).replace(/\.0$/, '')} s.${s.says.map((w) => ` “${w}”`).join('')}`, thing: true, checks, story: x?.note ?? '',
        values: [{ key: 'mark', word: 'Mark', kind: 'pick', value: x?.mark ?? 'none', list: [{ id: 'none', title: 'None yet' }, ...Object.entries(MARKS).map(([id, title]) => ({ id, title }))] }, ...(s.camera ? [{ key: 'turn', word: 'Camera', kind: 'numbers', value: t.slice(0, 2).map((v) => Math.round(v * 50)), names: ['sideways', 'up or down'], step: 5, min: -100, max: 100, unit: '%' }, { key: 'near', word: 'Nearer', kind: 'number', value: Math.round(t[2] * 100), step: 5, min: 100, max: TURN.near * 100, unit: '%' }] : [])] };
    },
    set(key, value, live = false) {
      if (own) return; if (key === 'story' && at === null) { if (live) return; const f = filmFile(X.film, file().film, { ...file(), story: String(value ?? '') }); return step(f); }
      if (at === null) return; const t = turnOf(at), n = (v, or) => (Number.isFinite(+v) ? +v : or); if (key === 'story') say(at, { note: value }, live); else if (key === 'mark') { if (!live) say(at, { mark: value }); }
      else if (key === 'turn') say(at, { turn: [n(value[0], t[0] * 50) / 50, n(value[1], t[1] * 50) / 50, t[2]] }, live); else if (key === 'near') say(at, { turn: [t[0], t[1], n(value, 100) / 100] }, live);
    },
    setWay(way) { T.way = way; X.room.dataset.way = way; T.say(WORDS[way] ?? null); }, brushes: () => [{ title: 'A mark', list: Object.entries(MARKS).map(([id, title]) => ({ id, title })) }],
    paint(n) { look(n); say(n, { mark: T.brush }); T.say(`${list()[n].title}: ${MARKS[T.brush]}`); },
    can: (id) => id === 'remove' && at !== null && !!shots()[at], canAdd: () => false, add() {}, double() {}, kinds: () => [], kit: () => [], picture() {}, lift: () => false, drop() {},
    remove() { if (own || !T.can('remove')) return; const content = copyOf(file().film); delete content.shots[at]; step({ ...file(), film: content }); T.say('Its mark, note and camera are gone. Undo brings them back'); },
    options() {
      const c = cut(), F = FILMS[X.film], n = at ?? (c ? shotAt(c.t) : 0), off = X.loading; return [{ id: 'film', word: 'Film', kind: 'pick', value: X.film, list: Object.entries(FILMS).map(([id, f]) => ({ id, title: f.title })) }, { id: 'play', word: c?.playing ? 'Pause' : 'Play', icon: c?.playing ? 'pause' : 'play', off },
        ...(F.shots.some((s) => s.play) ? [{ id: 'dance', word: 'Dance', icon: 'dance', on: !!c?.game, off }] : []), { id: 'before', word: 'Before', icon: 'back', off: off || n <= 0 }, { id: 'next', word: 'Next', icon: 'next', off: off || n >= F.shots.length - 1 }, { id: 'start', word: 'From the start', icon: 'reset', off }, ...(F.lightMb ? [{ id: 'light', word: 'Lighter characters', icon: 'boost', on: X.light, off }] : [])];
    },
    option(id, value) {
      const c = cut(), n = at ?? (c ? shotAt(c.t) : -1); if (id === 'film') T.go(`film ${value}`); else if (id === 'load') use(); else if (id === 'before' || id === 'next') T.go(`shot ${n + (id === 'next' ? 1 : -1)}`);
      else if (id === 'play') { if (c?.playing) c.pause(true); else use((x) => { if (x.t >= x.cut.secs - 0.1) x.jump(0); x.pause(false); }); } else if (id === 'start') use((x) => { x.jump(0); x.pause(false); }); else if (id === 'dance') { if (c?.game) { c.pause(true); c.jump(c.cut.shots.find((s) => s.play).from + 0.4); } else use((x) => x.dance()); }
      else if (id === 'light') { if (X.setLight(!X.light)) use(); } tell(); return null;
    },
    views: () => [], view() {},
    checks: () => checkFilm(X.film, file().film).map((f) => ({ how: f.how, what: f.what, id: `shot ${f.at.shot}` })),
    text: () => write(file()),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = readFilm(text); if (r.error) return r.error; if (by === 'ai' && r.film !== X.film) return `It is about ${FILMS[r.film].title}, and ${FILMS[X.film].title} is open`; if (r.film !== X.film) T.go(`film ${r.film}`);
      const had = Object.fromEntries(list().map((s) => [s.n, tag(s.n)])), f = by === 'ai' ? { ...r.file, id: file().id } : r.file; step(f); if (by !== 'ai') fresh.clear(); else for (const s of list()) if (shots()[s.n] && had[s.n] !== tag(s.n) && s.n !== at) fresh.add(tag(s.n)); tell(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const f = own; own = null; put(f); tell(); } return null; }
      const r = readFilm(text); if (r.error) return r.error; if (r.film !== X.film) return `It is about ${FILMS[r.film].title}, and ${FILMS[X.film].title} is open`; own ??= file(); put(r.file); tell(); return null;
    },
    undo() { T.look(null); held = null; const u = undos.pop(); if (!u) return; if (u.film !== X.film) T.go(`film ${u.film}`); put(u.file); keep(); tell(); },
  };
  return T;
}
