// Last Man Standing: the chill opening scene in live 3D (docs/lms/opening.md, "Live 3D"; Phex picked "Live 3D in
// the game" for "so we get chill mode opening scene with the new models?"). The cast's textured models talk in the
// chat's frames (src/chars/cast/build-textured.js with the face rig, src/chars/talk.js, as in the story scene) and
// the new ships fly through the beats (src/ships/load-ship.js): the pirates are alien ships, your fleet darts in
// your colour, the convoy a cruiser. three.js and the models load only when the scene plays, one after another in
// the order they are needed; until one is ready, and on a phone without WebGL2 or where one fails, the scene draws
// it as before (the dot portrait, the game's 2D ship).
//
//   const o3 = createOpening3d({ host, after, base })   host: the opening's layer; after: the element its canvas goes
//                                                        after (the chat: the canvas lies over the stage and the chat)
//   o3.attach(host, after)    the same, when the layer is made after this (the opening calls it)
//   o3.plan([{ key, ship, team }])  the ships the scene will fly: made and readied on the graphics chip while loading
//   o3.preload(items)         start loading, in order: [['head', who] | ['ship', id]]; again with the same list does nothing.
//                             Each model, once loaded, is readied on the graphics chip (shaders built, textures sent)
//                             so its first frame in the scene does not stall
//   o3.progress               { k: 0..1 (by weight: a head 5, a ship 3, the library 1), done: everything asked is ready
//                             or failed, now: what loads now ('Marek', 'Cruiser'), n, of } for the start card's bar
//   o3.head(who), o3.ship(id) 'ready' | 'loading' | 'waiting' | 'failed' | 'none' (no textured model) | null (not asked)
//   o3.draw({ ships, heads, W, H, dt })  one frame on the one canvas: ships [{ key, ship, team (css colour or null),
//                             x, y, hd, len, alpha }] (screen px, heading in radians, length in px) over the stage, then
//                             heads [{ who, line, talk: { talking, text, at, level, mouth }, frame, row, dim }] in their
//                             portraits' spots (frame, row: DOMRects); returns { ships: keys drawn, heads: lines drawn }
//   o3.clear()                nothing on screen
//   o3.dispose()              frees the graphics memory (the scene's end); preload starts over
//   o3.state                  for tests: { libs, heads: {who: state}, ships: {id: state}, renders, shipRenders, lastShips, ms, warmed }

import { RIGGED, dayLook } from '../../src/chars/cast/rigged.js';
import { SHIPS } from '../../src/ships/ships.js';

export const SHIPS_3D = Object.freeze({ pirates: ['alien-destroyer', 'alien-dart'], fleet: 'dart', convoy: 'cruiser' });   // choice
export const HEAD_VIEW = Object.freeze({ yaw: 0.22, pitch: 0.06, fov: 30, height: 0.2, below: 0.025 });   // the head's frame: a fifth of the body, a little turned (choice)

export function createOpening3d({ host = document.body, after = null, base = '../' } = {}) {
  let L = null, libP = null, failed = false;
  const heads = new Map(), ships = new Map(), state = { libs: 'no', heads: {}, ships: {}, renders: 0, shipRenders: 0 };
  let queue = [], busy = false, asked = '', gen = 0, total = 0, doneW = 0, partW = 0, now = '', n = 0, of = 0;   // gen: dispose() drops what was loading then
  let view = null, sr = null, sCanvas = null, sScene = null, sCam = null, dimMesh = null, teamMat = new Map(), shipMat = null, shown = new Map(), drawn = false, plan = [];

  function libs() {
    libP ??= Promise.all([import('three'), import('../../src/chars/cast/build-textured.js'), import('../../src/chars/skin.js'),
      import('../../src/chars/talk.js'), import('../../src/ships/load-ship.js'), import('../../src/engine/stage.js'), import('../../src/engine/lights.js')])
      .then(([THREE, tex, skin, talk, ship, stage, lights]) => { L = { THREE, ...tex, ...skin, ...talk, ...ship, ...stage, ...lights }; state.libs = 'ready'; return L; })
      .catch((e) => { failed = true; state.libs = 'failed'; state.error = String(e?.message ?? e); throw e; });
    state.libs = L ? 'ready' : 'loading';
    return libP;
  }
  const hasGl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

  async function loadHead(who) {
    const T = L.THREE, scene = L.light(new T.Scene(), 'people');
    const my = gen, c = await L.buildTextured(scene, who, { jaw: true, look: dayLook(who), phone: true, step: async (k) => { if (my === gen) partW = W.head * k; } });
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
        try { if (kind === 'head') await loadHead(id); else await loadShipOf(id); if (my === gen) { st[id] = 'ready'; try { warm(kind, id); } catch (e) { state.warmError = String(e?.message ?? e); } (state.ms ??= {})[id] = Math.round(performance.now() - t0); } } catch (e) { if (my === gen) { st[id] = 'failed'; state.error = String(e?.message ?? e); } }
        if (my === gen) { doneW += W[kind]; partW = 0; n++; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));   // a breath between two: the card's bar moves on
      }
    } catch { for (const [kind, id] of queue) (kind === 'head' ? state.heads : state.ships)[id] = 'failed'; queue = []; doneW = total; }
    busy = false; now = '';
  }

  // one WebGL canvas over the stage and the chat (under the start card and Skip): the ships first, then each chat line's
  // head in its portrait's spot (no copy back from the graphics chip: drawImage of a WebGL canvas stalls a phone)
  function renderer(Wd, Hd) {
    const T = L.THREE;
    if (!sr) {
      sCanvas = document.createElement('canvas'); sCanvas.className = 'op-3d'; sCanvas.hidden = true;
      if (after?.parentNode) after.after(sCanvas); else host?.prepend(sCanvas);
      // the engine's view (src/engine/, docs/engine.md): its size, fewer pixels on a slow phone, the picture back after lost memory; the
      // opening's own loop draws it. While it is lost the scene goes on as on a phone without WebGL2 (draw() has drawn nothing).
      view = L.createStage({ canvas: sCanvas, host: host ?? document.body, quiet: true }); view.fit(); sr = view.three; sr.setClearColor(0x000000, 0); sr.autoClear = false;
      sScene = view.scene; sScene.add(new T.HemisphereLight(0xdfe8ff, 0x2a1c26, 2.2));
      const k = new T.DirectionalLight(0xfff2e0, 3.4); k.position.set(-0.4, 1, -0.5); sScene.add(k);
      const r = new T.DirectionalLight(0x7fa2ff, 1.2); r.position.set(0.6, 0.4, 0.8); sScene.add(r);
      sCam = new T.PerspectiveCamera(20, 1, 1, 1e5); sCam.up.set(0, 0, -1);
      dimMesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x05070d, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false })); dimMesh.renderOrder = 999; dimMesh.frustumCulled = false;
    }
    // the ships: looking straight down from high up, a point (x, 0, y) of the ground is at the screen's (x, y) px
    const D = Hd / (2 * Math.tan(10 * Math.PI / 180));
    sCam.aspect = Wd / Hd; sCam.position.set(Wd / 2, D, Hd / 2); sCam.lookAt(Wd / 2, 0, Hd / 2); sCam.updateProjectionMatrix();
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
    const holder = new L.THREE.Group(); holder.add(root); holder.visible = false; sScene.add(holder);
    o = { k, root: holder, inner: root }; shown.set(key, o); return o;
  }
  // a head's pose and camera for this frame; aspect: the portrait's
  function poseHead(H, dt, talk, line, aspect) {
    const { c, cam } = H, T = L.THREE;
    let tk = H.talkers.get(line); if (!tk) { tk = L.createTalker({ seed: H.talkers.size + 1 }); H.talkers.set(line, tk); if (H.talkers.size > 4) H.talkers.delete(H.talkers.keys().next().value); }
    H.clock += dt;
    const params = tk.update(dt, { talking: !!talk.talking, tune: c.R.tune, text: talk.text ?? '', at: talk.at ?? 0, mood: talk.text ? L.moodOf(talk.text) : 'neutral', level: talk.talking ? talk.level ?? null : null, mouth: talk.talking ? talk.mouth ?? null : null });
    const turns = L.MOVES.idle(H.clock); L.talkTurns(turns, H.clock, params, !!talk.talking); L.poseBones(c.rest, turns);
    c.update({ dt }); c.face?.set(params);
    // the head's frame: straight at the face, a little turned, the head and a little of the neck
    const V = HEAD_VIEW, vis = c.h * V.height, dist = (vis / 2) / Math.tan(V.fov * Math.PI / 360), n = c.nose;
    const tg = new T.Vector3(n[0], n[1] - c.h * V.below, n[2] - c.h * 0.03);
    cam.position.set(tg.x + dist * Math.sin(V.yaw) * Math.cos(V.pitch), tg.y + dist * Math.sin(V.pitch), tg.z + dist * Math.cos(V.yaw) * Math.cos(V.pitch));
    cam.lookAt(tg); cam.aspect = aspect; cam.updateProjectionMatrix();
  }
  // ready a loaded model on the graphics chip while the start card shows: its shaders built and textures sent, so
  // its first frame in the scene does not stall (Phex: "some stuttering, switches nit smooth")
  function warm(kind, id) {
    renderer(Math.max(1, innerWidth), Math.max(1, innerHeight)); if (view.lost) return;
    const send = (root) => root.traverse((o) => { for (const m of [o.material].flat()) for (const v of Object.values(m ?? {})) if (v?.isTexture) sr.initTexture(v); });
    if (kind === 'head') {
      const H = heads.get(id); if (!H) return;
      poseHead(H, 0, {}, '_warm', 56 / 67);
      H.scene.add(dimMesh); sr.compile(H.scene, H.cam); H.scene.remove(dimMesh); send(H.scene);
      sr.setScissorTest(true); sr.setScissor(0, 0, 1, 1); sr.setViewport(0, 0, 1, 1); sr.render(H.scene, H.cam); sr.setScissorTest(false); sr.clear();
      H.talkers.delete('_warm');
    } else {
      for (const w of plan.filter((x) => x.ship === id)) { const o = instance(w.key, w.ship, w.team); if (o) o.root.visible = true; }
      sr.compile(sScene, sCam); send(sScene);
      for (const o of shown.values()) o.root.visible = false;
    }
    state.warmed = (state.warmed ?? 0) + 1;
  }

  const o3 = {
    get state() { return state; },
    get canvas() { return sCanvas; },
    get stage() { return view; }, // tests
    get progress() {
      const done = !busy && !queue.length && (failed || state.libs === 'ready' || !total);
      return { k: done ? 1 : total ? Math.min(0.99, (doneW + partW) / total) : 0, done, now, n, of };
    },
    attach(h, a) { host = h; after = a; },   // the opening's layer and the element the canvas goes after (the chat)
    // the ships the scene will fly, so they are made and readied while loading: [{ key, ship, team }]
    plan(list = []) { plan = list; },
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
    // one frame: ships [{ key, ship, team, x, y, hd, len, alpha }] (screen px) over the stage, then heads
    // [{ who, line, talk, frame: DOMRect of the portrait, row: DOMRect of its chat line, dim }] in the chat.
    // Returns { ships: the keys drawn (draw the rest in 2D), heads: the lines drawn }
    draw({ ships: list = [], heads: hl = [], W: Wd, H: Hd, dt = 0 }) {
      const out = { ships: new Set(), heads: new Set() };
      if (!L || (!list.length && !hl.length) || (!ships.size && !heads.size)) { o3.clear(); return out; }
      const T = L.THREE, D = renderer(Wd, Hd);
      if (view.lost) { o3.clear(); state.lastShips = []; return out; }
      if (dt > 0) view.judge(dt * 1000);
      const dpr = view.pixels;
      sr.setScissorTest(false); sr.setViewport(0, 0, Wd, Hd); sr.clear();
      if (list.length && ships.size) {
        const used = new Set();
        for (const s of list) {
          if (!ships.has(s.ship)) continue;
          const o = instance(s.key, s.ship, s.team); if (!o) continue;
          o.root.visible = (s.alpha ?? 1) > 0.05; o.root.position.set(s.x, 0, s.y);
          o.root.rotation.set(0, Math.PI / 2 - s.hd, 0); o.inner.rotation.set(0, 0, s.bank ?? 0.35);
          o.root.scale.setScalar(Math.max(4, s.len) / 10);
          if (s.alpha != null) o.root.traverse((m) => { if (m.material && 'opacity' in m.material && !m.material.isShaderMaterial) { m.material.transparent = s.alpha < 1; m.material.opacity = s.alpha; } });
          out.ships.add(s.key); used.add(s.key);
        }
        for (const [key, o] of shown) if (!used.has(key)) o.root.visible = false;
        // the highlights' dots: about 2 px on a ship 60 px long, at this camera's distance
        const px = Math.max(1.2, Math.min(3, (list[0]?.len ?? 40) * 0.035)) * dpr;
        const uScale = px * D / (3.4 * 0.05), t = performance.now() / 1000;
        for (const m of [shipMat, ...[...teamMat.values()].map((x) => x.mat)]) if (m) { m.uniforms.uScale.value = uScale; m.uniforms.uTime.value = t; }
        view.draw(sScene, sCam); state.shipRenders++;
      }
      state.lastShips = [...out.ships];
      sr.setScissorTest(true);
      for (const h of hl) {
        const H = heads.get(h.who); if (!H) continue;
        const r = h.row, f = h.frame;
        // the chat line's panel hides the ships behind it; then the head in its portrait's spot (y from the bottom)
        if (r) { sr.setScissor(r.left, Hd - r.bottom, r.width, r.height); sr.clear(); }
        poseHead(H, dt, h.talk ?? {}, h.line, f.width / f.height);
        sr.setScissor(f.left, Hd - f.bottom, f.width, f.height); sr.setViewport(f.left, Hd - f.bottom, f.width, f.height);
        H.c.highlights.material.uniforms.uScale.value = f.height * dpr / (2 * Math.tan(HEAD_VIEW.fov * Math.PI / 360));
        if (h.dim) { const c = H.cam; dimMesh.position.copy(c.position).add(c.getWorldDirection(new T.Vector3()).multiplyScalar(0.5)); dimMesh.quaternion.copy(c.quaternion); dimMesh.scale.setScalar(5); H.scene.add(dimMesh); }
        view.draw(H.scene, H.cam);
        if (h.dim) H.scene.remove(dimMesh);
        out.heads.add(h.line); state.renders++;
      }
      sr.setScissorTest(false); sr.setViewport(0, 0, Wd, Hd);
      sCanvas.hidden = false; drawn = true;
      return out;
    },
    clear() { if (sr && drawn) { sr.setScissorTest(false); sr.clear(); drawn = false; } if (sCanvas) sCanvas.hidden = true; },
    dispose() {
      gen++; total = 0; doneW = 0; partW = 0; n = 0; of = 0; now = ''; drawn = false;
      for (const H of heads.values()) H.c.dispose?.();
      heads.clear(); ships.clear(); shown.clear(); teamMat.clear(); shipMat = null; asked = ''; queue = [];
      for (const k of Object.keys(state.heads)) delete state.heads[k];
      for (const k of Object.keys(state.ships)) delete state.ships[k];
      if (sr) { view.dispose(); sr.forceContextLoss(); view = sr = null; sCanvas.remove(); sCanvas = null; sScene = null; dimMesh = null; }
    },
  };
  return o3;
}
