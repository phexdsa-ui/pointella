// Last Man Standing: the chill opening scene in live 3D (docs/lms/opening.md, "Live 3D"; Phex picked "Live 3D in
// the game" for "so we get chill mode opening scene with the new models?"). The cast's textured models talk in the
// chat's frames (src/chars/cast/build-textured.js with the face rig, src/chars/talk.js, as in the story scene) and
// the new ships fly through the beats (src/ships/load-ship.js): the pirates are alien ships, your fleet darts in
// your colour, the convoy a cruiser. three.js and the models load only when the scene plays, one after another in
// the order they are needed; until one is ready, and on a phone without WebGL2 or where one fails, the scene draws
// it as before (the dot portrait, the game's 2D ship).
//
//   const o3 = createOpening3d({ host, after, base })   host: the opening's layer; after: the stage canvas (the
//                                                        ships' canvas goes on top of it)
//   o3.preload(items)         start loading, in order: [['head', who] | ['ship', id]]; again with the same list does nothing
//   o3.attach(host, after)   where the ships' canvas goes (the opening calls it)
//   o3.progress               { k: 0..1 (by weight: a head 5, a ship 3, the library 1), done: everything asked is ready
//                             or failed, now: what loads now ('Marek', 'Cruiser'), n, of } for the start card's bar
//   o3.head(who)              'ready' | 'loading' | 'failed' | null (not asked)
//   o3.paintHead(g, who, w, h, dpr, dt, talk)  draws who's head into the 2D context g (w x h CSS px); false when
//                             not ready. talk: { talking, text, at, level, mouth } (src/chars/talk.js update)
//   o3.ships(list, W, H, dpr) draws ships: [{ key, ship, team (css colour or null), x, y, hd, len }] (screen px,
//                             heading in radians, length in px); returns the keys drawn (the rest: draw them in 2D)
//   o3.clear()                no ships on screen
//   o3.dispose()              frees the graphics memory (the scene's end); preload starts over
//   o3.state                  for tests: { libs, heads: {who: state}, ships: {id: state}, renders, shipRenders, lastShips, ms }

import { RIGGED } from '../../src/chars/cast/rigged.js';
import { SHIPS } from '../../src/ships/ships.js';

export const SHIPS_3D = Object.freeze({ pirates: ['alien-destroyer', 'alien-dart'], fleet: 'dart', convoy: 'cruiser' });   // choice
export const HEAD_VIEW = Object.freeze({ yaw: 0.22, pitch: 0.06, fov: 30, height: 0.2, below: 0.025 });   // the head's frame: a fifth of the body, a little turned (choice)

export function createOpening3d({ host = document.body, after = null, base = '../' } = {}) {
  let L = null, libP = null, failed = false;
  const heads = new Map(), ships = new Map(), state = { libs: 'no', heads: {}, ships: {}, renders: 0, shipRenders: 0 };
  let queue = [], busy = false, asked = '', gen = 0, total = 0, doneW = 0, partW = 0, now = '', n = 0, of = 0;   // gen: dispose() drops what was loading then
  let hr = null, sr = null, sCanvas = null, sScene = null, sCam = null, teamMat = new Map(), shipMat = null, shown = new Map(), drewShips = false;

  function libs() {
    libP ??= Promise.all([import('three'), import('../../src/chars/cast/build-textured.js'), import('../../src/chars/skin.js'),
      import('../../src/chars/talk.js'), import('../../src/ships/load-ship.js')])
      .then(([THREE, tex, skin, talk, ship]) => { L = { THREE, ...tex, ...skin, ...talk, ...ship }; state.libs = 'ready'; return L; })
      .catch((e) => { failed = true; state.libs = 'failed'; state.error = String(e?.message ?? e); throw e; });
    state.libs = L ? 'ready' : 'loading';
    return libP;
  }
  const hasGl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

  function lights(THREE, scene) {
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a1c26, 1.3));
    const k = new THREE.DirectionalLight(0xfff2e0, 2.4); k.position.set(-3, 6, 8); scene.add(k);
    const r = new THREE.DirectionalLight(0x7fa2ff, 1.5); r.position.set(6, 3, -8); scene.add(r);
  }
  async function loadHead(who) {
    const T = L.THREE, scene = new T.Scene(); lights(T, scene);
    const my = gen, c = await L.buildTextured(scene, who, { jaw: true, step: async (k) => { if (my === gen) partW = W.head * k; } });
    if (my !== gen) { c.dispose?.(); return; }
    const h = { who, scene, c, cam: new T.PerspectiveCamera(HEAD_VIEW.fov, 1, 0.1, 400), talkers: new Map(), clock: Math.random() * 9 };
    heads.set(who, h);
  }
  async function loadShipOf(id) {
    const T = L.THREE;
    const my = gen; shipMat ??= L.dotsMaterial(3.4);
    const S = await L.loadShip(id, shipMat, { len: 10, step: async (k) => { if (my === gen) partW = W.ship * k; } }); if (my === gen) ships.set(id, S);
  }
  const W = { lib: 1, head: 5, ship: 3 };   // how much of the bar each takes (a head is a bigger download and more work)
  const nameOf = (kind, id) => (kind === 'head' ? RIGGED[id]?.title : SHIPS[id]?.title) ?? id;
  async function pump() {
    if (busy) return; busy = true;
    try {
      now = 'three.js'; await libs(); doneW += W.lib;
      while (queue.length) {
        const [kind, id] = queue.shift(), st = kind === 'head' ? state.heads : state.ships, my = gen;
        st[id] = 'loading';
        const t0 = performance.now(); now = nameOf(kind, id); partW = 0;
        try { if (kind === 'head') await loadHead(id); else await loadShipOf(id); if (my === gen) { st[id] = 'ready'; (state.ms ??= {})[id] = Math.round(performance.now() - t0); } } catch (e) { if (my === gen) { st[id] = 'failed'; state.error = String(e?.message ?? e); } }
        if (my === gen) { doneW += W[kind]; partW = 0; n++; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));   // a breath between two: the card's bar moves on
      }
    } catch { for (const [kind, id] of queue) (kind === 'head' ? state.heads : state.ships)[id] = 'failed'; queue = []; doneW = total; }
    busy = false; now = '';
  }

  function headRenderer(w, h) {
    if (!hr) { hr = new L.THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true }); hr.outputColorSpace = L.THREE.SRGBColorSpace; hr.setClearColor(0x000000, 0); }
    if (hr.domElement.width !== w || hr.domElement.height !== h) hr.setSize(w, h, false);
    return hr;
  }
  function shipRenderer(W, H, dpr) {
    const T = L.THREE;
    if (!sr) {
      sCanvas = document.createElement('canvas'); sCanvas.className = 'op-3d';
      if (after?.parentNode) after.after(sCanvas); else host.prepend(sCanvas);
      sr = new T.WebGLRenderer({ canvas: sCanvas, antialias: true, alpha: true }); sr.outputColorSpace = T.SRGBColorSpace; sr.setClearColor(0x000000, 0);
      sScene = new T.Scene(); sScene.add(new T.HemisphereLight(0xdfe8ff, 0x2a1c26, 2.2));
      const k = new T.DirectionalLight(0xfff2e0, 3.4); k.position.set(-0.4, 1, -0.5); sScene.add(k);
      const r = new T.DirectionalLight(0x7fa2ff, 1.2); r.position.set(0.6, 0.4, 0.8); sScene.add(r);
      sCam = new T.PerspectiveCamera(20, 1, 1, 1e5); sCam.up.set(0, 0, -1);
    }
    sr.setPixelRatio(dpr); if (sCanvas.width !== Math.round(W * dpr) || sCanvas.height !== Math.round(H * dpr)) sr.setSize(W, H, false);
    // looking straight down from high up: a point (x, 0, y) of the ground is at the screen's (x, y) px
    const D = H / (2 * Math.tan(10 * Math.PI / 180));
    sCam.aspect = W / H; sCam.position.set(W / 2, D, H / 2); sCam.lookAt(W / 2, 0, H / 2); sCam.updateProjectionMatrix();
    return D;
  }
  function instance(key, id, team) {
    const k = `${key}:${id}:${team ?? ''}`; let o = shown.get(key);
    if (o?.k === k) return o;
    if (o) { sScene.remove(o.root); shown.delete(key); }
    const S = ships.get(id); if (!S) return null;
    let root;
    if (team) {
      const T = L.THREE;
      if (!teamMat.has(team)) teamMat.set(team, { team: { value: new T.Color(team).convertSRGBToLinear() }, mat: L.dotsMaterial(3.4, { team: { value: new T.Color(team).convertSRGBToLinear() } }) });
      const tm = teamMat.get(team); root = L.teamShip(S, tm.team, tm.mat).root;
    } else root = S.root.clone();
    const holder = new L.THREE.Group(); holder.add(root); sScene.add(holder);
    o = { k, root: holder, inner: root }; shown.set(key, o); return o;
  }

  const o3 = {
    get state() { return state; },
    get canvas() { return sCanvas; },
    get progress() {
      const done = !busy && !queue.length && (failed || state.libs === 'ready' || !total);
      return { k: done ? 1 : total ? Math.min(0.99, (doneW + partW) / total) : 0, done, now, n, of };
    },
    attach(h, a) { host = h; after = a; },   // the opening's layer and stage canvas, when made after this
    preload(items = []) {
      const key = items.map((x) => x.join(':')).join();
      if (asked === key || failed) return; asked = key;
      if (!hasGl()) { failed = true; state.libs = 'failed'; state.error = 'no WebGL2'; for (const [k, id] of items) (k === 'head' ? state.heads : state.ships)[id] = 'failed'; return; }
      for (const [k, id] of items) if (k === 'head' && !RIGGED[id]?.texture) state.heads[id] = 'none';   // no textured model (yet): its dots
      const want = items.filter(([k, id]) => (k !== 'head' || RIGGED[id]?.texture) && !(k === 'head' ? heads : ships).has(id));
      total = (L ? 0 : W.lib) + want.reduce((a, [k]) => a + W[k], 0); doneW = 0; partW = 0; n = 0; of = want.length;
      for (const [k, id] of want) (k === 'head' ? state.heads : state.ships)[id] ??= 'waiting';
      queue = want; pump();
    },
    head: (who) => state.heads[who] ?? null,
    ship: (id) => state.ships[id] ?? null,
    paintHead(g, who, w, h, dpr, dt, talk = {}, line = who) {
      const H = heads.get(who); if (!H || !L) return false;
      const { c, cam, scene } = H, T = L.THREE;
      let tk = H.talkers.get(line); if (!tk) { tk = L.createTalker({ seed: H.talkers.size + 1 }); H.talkers.set(line, tk); if (H.talkers.size > 4) H.talkers.delete(H.talkers.keys().next().value); }
      H.clock += dt;
      const params = tk.update(dt, { talking: !!talk.talking, tune: c.R.tune, text: talk.text ?? '', at: talk.at ?? 0, mood: talk.text ? L.moodOf(talk.text) : 'neutral', level: talk.talking ? talk.level ?? null : null, mouth: talk.talking ? talk.mouth ?? null : null });
      const turns = L.MOVES.idle(H.clock); L.talkTurns(turns, H.clock, params, !!talk.talking); L.poseBones(c.rest, turns);
      c.update(); c.face?.set(params);
      // the head's frame: straight at the face, a little turned, the head and a little of the neck
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr), r = headRenderer(pw, ph), V = HEAD_VIEW;
      const vis = c.h * V.height, dist = (vis / 2) / Math.tan(V.fov * Math.PI / 360), n = c.nose;
      const tg = new T.Vector3(n[0], n[1] - c.h * V.below, n[2] - c.h * 0.03);
      cam.position.set(tg.x + dist * Math.sin(V.yaw) * Math.cos(V.pitch), tg.y + dist * Math.sin(V.pitch), tg.z + dist * Math.cos(V.yaw) * Math.cos(V.pitch));
      cam.lookAt(tg); cam.aspect = pw / ph; cam.updateProjectionMatrix();
      c.highlights.material.uniforms.uScale.value = ph / (2 * Math.tan(V.fov * Math.PI / 360));
      r.render(scene, cam);
      g.drawImage(r.domElement, 0, 0, pw, ph, 0, 0, w, h);
      state.renders++;
      return true;
    },
    ships(list, W, H, dpr) {
      if (!L || !ships.size) { o3.clear(); return new Set(); }
      const D = shipRenderer(W, H, dpr), drawn = new Set(), used = new Set();
      for (const s of list) {
        if (!ships.has(s.ship)) continue;
        const o = instance(s.key, s.ship, s.team); if (!o) continue;
        o.root.visible = true; o.root.position.set(s.x, 0, s.y);
        o.root.rotation.set(0, Math.PI / 2 - s.hd, 0); o.inner.rotation.set(0, 0, s.bank ?? 0.35);
        o.root.scale.setScalar(Math.max(4, s.len) / 10);
        o.root.traverse((m) => { if (m.material && 'opacity' in m.material && s.alpha != null) { m.material.transparent = s.alpha < 1 || m.material.blending === L.THREE.AdditiveBlending; m.material.opacity = s.alpha; } });
        drawn.add(s.key); used.add(s.key);
      }
      for (const [key, o] of shown) if (!used.has(key)) o.root.visible = false;
      // the highlights' dots: about 2 px on a ship 60 px long, at this camera's distance
      const px = Math.max(1.2, Math.min(3, (list[0]?.len ?? 40) * 0.035)) * dpr;
      const uScale = px * D / (3.4 * 0.05), t = performance.now() / 1000;
      for (const m of [shipMat, ...[...teamMat.values()].map((x) => x.mat)]) if (m) { m.uniforms.uScale.value = uScale; m.uniforms.uTime.value = t; }
      sCanvas.hidden = false; sr.render(sScene, sCam); drewShips = drawn.size > 0; state.shipRenders++; state.lastShips = [...drawn];
      return drawn;
    },
    clear() { if (sCanvas && drewShips) { sr.clear(); drewShips = false; } if (sCanvas) sCanvas.hidden = true; },
    dispose() {
      gen++; total = 0; doneW = 0; partW = 0; n = 0; of = 0; now = '';
      for (const H of heads.values()) H.c.dispose?.();
      heads.clear(); ships.clear(); shown.clear(); teamMat.clear(); shipMat = null; asked = ''; queue = [];
      for (const k of Object.keys(state.heads)) delete state.heads[k];
      for (const k of Object.keys(state.ships)) delete state.ships[k];
      if (hr) { hr.dispose(); hr.forceContextLoss(); hr = null; }
      if (sr) { sr.dispose(); sr.forceContextLoss(); sr = null; sCanvas.remove(); sCanvas = null; sScene = null; }
    },
  };
  return o3;
}
