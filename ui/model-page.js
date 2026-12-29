// A page that shows models one at a time, and all of them in turn (docs/ui-patterns.md, "A page of models"): Monsters, Buildings. It loads
// them, turns the one on show, and runs the keys they share; the page itself says what is in the list and how a thing is dressed and moves.
// The Ships page has a tour and battles of its own and takes only teamKeys from here.
//
//   const page = createModelPage({ state, kind: 'beast', list: BEASTS, files: beastFiles, dots, make, facts, onFrame, onTour, onBack })
//     state     the page's window.__…: { [kind], wanted, loading, spin, highlights, tour, lines, textured, frames, yaw, error, stage } are kept there
//     kind      the box of keys is #<kind>s, a key's data-<kind> its id, ?<kind>=<id> opens one
//     list      { id: { title, icon, about, … } }    files(id)   its files    dots   what its glowing dots are drawn with (dotsMaterial)
//     make(asset, id)   { root, dots } for the scene     facts(asset)   more for the state once it stands there
//     onFrame(dt, id)   before each picture              onTour()   before Play all goes on to the next      onBack()   after lost graphics memory
//   page.engine, page.orbit, page.start()                make what the scene needs, then start
//   The page's markup: #gl in #stage, #steps and #msg in #load, #name, the keys #lights, #spin, #tour. ?tour=1, ?tourSecs=<s>, ?px=<n>.
//
//   const setTeam = teamKeys(box, teams, picked)         a dot of colour a team; setTeam(id) lights it and calls picked(team)
import * as THREE from 'three';
import { createStage } from '../src/engine/stage.js';
import { createLoader } from '../src/engine/loader.js';
import { createOrbit } from '../src/engine/orbit.js';
import { light } from '../src/engine/lights.js';
import { loadModel } from '../src/ships/load-ship.js';
import { viewKey, dressKeys, lit, pickRow } from './viewer.js';

export function createModelPage({ state, kind, list, files, dots, make, facts, onFrame, onTour, onBack, len = 10 }) {
  const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), canvas = $('gl'), box = $(`${kind}s`), IDS = Object.keys(list), SECS = +(q.get('tourSecs') || 8);
  let goneAt = 0, cur = null, asked = 0; // asked: the newest one asked for; a slower one before it never shows
  const engine = state.stage = createStage({ canvas, host: $('stage'), cam: new THREE.PerspectiveCamera(32, 1, 0.1, 400), pixels: q.get('px'), onFrame: frame,
    onSize: (w, h, px) => { dots.uniforms.uScale.value = h * px; },
    onLost: () => { goneAt = performance.now(); },
    onBack: () => { state.shownAt += performance.now() - Math.max(goneAt, state.shownAt); onBack?.(); }, // Play all goes on where it was
  }), { scene } = engine, orbit = createOrbit(canvas); // one finger turns, two zoom
  light(scene, 'things');
  Object.defineProperty(state, 'yaw', { get: () => orbit.yaw, set: (y) => { orbit.yaw = y; } });

  const step = createLoader({ dots: $('steps'), msg: $('msg') }), ASSETS = new Map(); // loaded once each; one that failed can be asked for again
  const assetOf = (id, on) => { if (!ASSETS.has(id)) ASSETS.set(id, loadModel(list[id], files(id), dots, { step: on, len }).catch((e) => { ASSETS.delete(id); throw e; })); return ASSETS.get(id); };
  async function show(id) {
    const S = list[id], mine = ++asked;
    Object.assign(state, { wanted: id, [kind]: null, loading: true, error: null });
    for (const b of box.children) lit(b, b.dataset[kind] === id);
    toKey(box.querySelector('.on'));
    $('load').hidden = false; $('msg').classList.remove('bad');
    if (cur) { scene.remove(cur.root); cur = null; }
    try {
      const a = await assetOf(id, (at, text) => (mine === asked ? step(at, text) : undefined));
      if (mine !== asked) return;
      cur = make(a, id); cur.dots.visible = state.highlights; scene.add(cur.root);
      $('name').innerHTML = `${S.title}<small>${S.about}</small>`; $('name').hidden = !state.tour;
      $('load').hidden = true;
      Object.assign(state, { [kind]: id, lines: a.lines, textured: a.textured, ...facts?.(a), loading: false, shownAt: performance.now() });
    } catch (e) {
      if (mine !== asked) return;
      state.error = String(e?.message ?? e); state.loading = false;
      $('msg').textContent = `Could not load the ${S.title}: ${state.error}. Tap its name to try again.`; $('msg').classList.add('bad');
    }
  }
  for (const [id, S] of Object.entries(list)) box.append(viewKey(S.title, S.icon, { data: { [kind]: id }, onclick: () => { setTour(false); show(id); } }));
  const toKey = pickRow(box);
  dressKeys(document);
  $('lights').onclick = () => { state.highlights = !state.highlights; lit($('lights'), state.highlights); if (cur) cur.dots.visible = state.highlights; };
  $('spin').onclick = () => { setTour(false); state.spin = !state.spin; lit($('spin'), state.spin); };
  // Play all: each in turn, its name and what it does over it
  function setTour(on) {
    if (state.tour === on) return;
    state.tour = on; lit($('tour'), on); $('name').hidden = !on || !state[kind]; state.shownAt = performance.now();
    if (on && !state.spin) { state.spin = true; lit($('spin'), true); }
  }
  $('tour').onclick = () => setTour(!state.tour);
  function tourStep(now) {
    const next = IDS[(IDS.indexOf(state[kind]) + 1) % IDS.length];
    if (now - state.shownAt < SECS * 1000) { assetOf(next).catch(() => {}); return; } // the next one loads meanwhile
    onTour?.(); show(next);
  }
  function frame(now, gap) {
    if (!state.loading) engine.judge(gap);
    if (state.tour && cur && !state.loading) tourStep(now);
    const dt = Math.min(0.1, gap / 1000);
    if (state.spin) orbit.spin(dt);
    orbit.place(engine.cam, len);
    onFrame?.(dt, state[kind]);
    dots.uniforms.uTime.value = now / 1000;
    engine.draw();
    if (cur) state.frames++;
  }
  return { engine, orbit, start() { engine.start(); show(Object.hasOwn(list, q.get(kind) ?? '') ? q.get(kind) : IDS[0]); if (q.get('tour') === '1') setTour(true); } };
}

export function teamKeys(box, teams, picked) {
  const set = (id) => { for (const b of box.children) lit(b, b.dataset.team === id); picked(teams.find((t) => t.id === id)); };
  for (const T of teams) { const b = viewKey(T.name, null, { data: { team: T.id }, onclick: () => set(T.id) }), i = document.createElement('i'); i.style.color = T.color; b.prepend(i); box.append(b); }
  return set;
}
