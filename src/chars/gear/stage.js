// One dressed character on a picture of its own (docs/gear.md): what the Hangar's commander tab shows.
//   const st = createStage({ host, onStep })   host: the element its two canvases fill; onStep(k 0..1, text) while loading
//     await st.show(who, outfit)     that character, dressed; false: another one was asked for meanwhile
//     await st.dress(outfit)         other gear and colours on the one there
//     st.portrait(size)              a canvas: head and shoulders before the character's own two colours, or null
//     st.run() / st.stop()           draws every frame / holds still
//     st.free()                      the character's memory; show() brings one again
//     st.who, st.busy, st.error, st.frames, st.outfit, st.view, st.height (the body's), st.failed (no WebGL2 here)
// A textured character is drawn with three.js, Jade in his dots (build-rigged.js): each has its own canvas.
// A drag turns, the character breathes and looks about (MOVES.idle), and holds what is in the hand.
import * as THREE from 'three';
import { RIGGED } from '../cast/rigged.js';
import { buildTextured } from '../cast/build-textured.js';
import { buildRigged } from '../cast/build-rigged.js';
import { MOVES, poseBones, skinDots } from '../skin.js';
import { createView } from '../view.js';
import { STILL } from '../render.js';
import { createActor } from '../moves/play.js';
import { createOutfit } from './wear.js';

const HEAD = { yaw: 0.3, pitch: 0.04, height: 0.34, up: 0.012 }; // the portrait: a third of the body, room for a crown (a choice)
const ROOM = { high: 1.18, wide: 0.85 }; // of the body's height: a crown over the head, what is in the hand beside

export function createStage({ host, onStep = () => {} }) {
  const doc = host.ownerDocument, make = (cls) => { const c = doc.createElement('canvas'); c.className = cls; c.hidden = true; host.append(c); return c; };
  const solid = make('st-solid'), dotted = make('st-dots');
  let three = null, gl = null, cur = null, asked = 0, raf = 0, t0 = performance.now();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a1c26, 1.3));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.4); key.position.set(-3, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fa2ff, 1.5); rim.position.set(6, 3, -8); scene.add(rim);

  function solidGl() { if (!three) { three = new THREE.WebGLRenderer({ canvas: solid, antialias: true, alpha: true }); three.outputColorSpace = THREE.SRGBColorSpace; } return three; }
  function dotsGl() { gl ??= dotted.getContext('webgl2', { alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL2'); return gl; }
  const toss = (c) => { c.outfit?.dispose(); if (c.model) { c.model.material.map?.dispose(); c.model.material.dispose(); } else c.draw.dispose(); c.dispose?.(); };
  function drop() { if (!cur) return; toss(cur); cur = null; st.who = null; }

  const st = {
    who: null, busy: false, error: null, failed: false, frames: 0,
    get outfit() { return cur?.outfit?.outfit ?? null; }, get worn() { return cur?.outfit?.worn ?? {}; }, get view() { return cur?.view ?? null; }, get height() { return cur?.h ?? 0; },
    async show(who, outfit, opt = {}) {
      const mine = ++asked, here = () => mine === asked, step = async (k, text) => { if (here()) onStep(k, text); await new Promise((r) => setTimeout(r, 0)); };
      drop(); st.busy = true; st.error = null; solid.hidden = dotted.hidden = true;
      let c = null;
      try {
        if (RIGGED[who].texture) { solidGl(); c = await buildTextured(scene, who, { step }); } else c = await buildRigged(dotsGl(), who, { step });
        if (here()) { c.outfit = createOutfit(c, who, opt); await c.outfit?.set(outfit); } // on the body at rest
      } catch (e) {
        if (c) toss(c);
        if (here()) { st.busy = false; st.error = String(e?.message ?? e); st.failed = /webgl/i.test(st.error); throw e; }
        return false;
      }
      if (!here()) { toss(c); return false; }
      c.actor = createActor(c);
      c.view = createView({ nose: [0, c.mid, 0], yaw: 0.35, camera: { target: [0, 0.4, 0], pitch: 0.08, dist: c.h * 2.15 } }); // (the distance: fitted to the picture in frame())
      cur = c; st.who = who; st.busy = false; solid.hidden = !c.model; dotted.hidden = !!c.model; onStep(1, '');
      return true;
    },
    async dress(outfit) { await cur?.outfit.set(outfit); },
    portrait(size = 192) {
      if (!cur) return null;
      const cv = cur.model ? solid : dotted, was = [cv.width, cv.height], v = cur.view, n = cur.nose, out = doc.createElement('canvas'), g = out.getContext('2d');
      const see = createView({ nose: n, yaw: HEAD.yaw, camera: { target: [0, cur.h * HEAD.up, 0], pitch: HEAD.pitch, dist: cur.h * HEAD.height * 1.9 } });
      cv.width = cv.height = size * 2; pose(0); cur.view = see; draw(0); // read at once, before the browser clears the canvas
      out.width = out.height = size; const [a, b] = cur.R.tint, bg = g.createLinearGradient(0, 0, 0, size); bg.addColorStop(0, `rgb(${a})`); bg.addColorStop(1, `rgb(${b})`); g.fillStyle = bg; g.fillRect(0, 0, size, size); g.fillStyle = 'rgba(5, 8, 20, .6)'; g.fillRect(0, 0, size, size); // darker: the body stands out
      g.drawImage(cv, 0, 0, size, size);
      cur.view = v; [cv.width, cv.height] = was; if (raf) frame(performance.now(), true);
      return out;
    },
    run() { if (!raf) raf = requestAnimationFrame(loop); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    free() { asked++; drop(); st.busy = false; solid.hidden = dotted.hidden = true; },
  };
  function pose(t) {
    cur.actor.home(); poseBones(cur.rest, MOVES.idle(t));
    if (cur.outfit?.grips) cur.actor.grip('R'); cur.outfit?.tick(t);
  }
  function draw(t) {
    const v = cur.view, cv = cur.model ? solid : dotted; v.update(cv.width, cv.height); cur.outfit?.scale(v.focal);
    if (!cur.model) { const d = cur.dots; skinDots(cur.mesh, cur.bound, d.pos, d.dir); cur.draw.update(d.pos, d.dir); cur.draw(v, STILL, t); return; }
    cur.update(); const T = v.target; cam.position.fromArray(v.position); cam.lookAt(T[0], T[1], T[2]);
    cam.fov = 2 * Math.atan(1 / (v.focal * 2 / cv.height)) * 180 / Math.PI; cam.aspect = cv.width / cv.height; cam.updateProjectionMatrix();
    cur.highlights.material.uniforms.uScale.value = v.focal;
    three.setViewport(0, 0, cv.width, cv.height); three.render(scene, cam);
  }
  function frame(now) {
    if (!cur) return;
    const cv = cur.model ? solid : dotted, k = Math.min(2, globalThis.devicePixelRatio || 1), W = Math.round(host.clientWidth * k), H = Math.round(host.clientHeight * k); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const v = cur.view, t = (now - t0) / 1000; v.update(W, H);
    v.dist = v.focal * Math.max(cur.h * ROOM.high / H, cur.h * ROOM.wide / W); // from head to foot, whatever shape the picture has
    pose(t); draw(t); st.frames++;
  }
  function loop(now) { raf = requestAnimationFrame(loop); frame(now); }
  let drag = null;
  for (const cv of [solid, dotted]) {
    cv.addEventListener('pointerdown', (e) => { drag = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch { /* a made-up pointer (tests) cannot be captured */ } });
    cv.addEventListener('pointermove', (e) => { if (drag == null || !cur) return; cur.view.yaw -= (e.clientX - drag) * 0.01; drag = e.clientX; });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; });
  }
  return st;
}
