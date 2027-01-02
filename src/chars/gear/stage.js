// One dressed character on a picture of its own (docs/gear.md): what the Hangar's commander tab shows.
//   const st = createStage({ host, onStep })   host: the element its two canvases fill; onStep(k 0..1, text) while loading
//     await st.show(who, outfit)     that character, dressed; false: another one was asked for meanwhile
//     await st.dress(outfit)         other gear and colours on the one there
//     st.portrait(size)              a canvas: head and shoulders before the character's own two colours, or null
//     st.run() / st.stop()           draws every frame / holds still
//     st.free()                      the character's memory; show() brings one again
//     st.coming                      who is being loaded: dress() counts for that one too
//     st.who, st.look (null: the body gear fits), st.busy, st.error, st.frames, st.outfit, st.view, st.height (the body's), st.failed (no WebGL2 here)
// A textured character is drawn by the engine's view (src/engine/, docs/engine.md), Jade in his dots (build-rigged.js): each has its
// own canvas; the engine runs the frames and sizes both, gives a slow phone fewer pixels, and brings the picture back after lost memory.
// A drag turns, the character breathes and looks about (MOVES.idle), and holds what is in the hand.
import * as THREE from 'three';
import { RIGGED, dayLook } from '../cast/rigged.js';
import { buildTextured } from '../cast/build-textured.js';
import { buildRigged } from '../cast/build-rigged.js';
import { MOVES, poseBones, skinDots } from '../skin.js';
import { createView } from '../view.js';
import { STILL } from '../render.js';
import { createActor } from '../moves/play.js';
import { createOutfit } from './wear.js';
import { bare } from './gear.js';
import { createStage as createView3 } from '../../engine/stage.js';
import { light } from '../../engine/lights.js';

const HEAD = { yaw: 0.3, pitch: 0.04, height: 0.34, up: 0.012 }; // the portrait: a third of the body, room for a crown (a choice)
// without gear and colours someone comes in what they wear every day (rigged.js, `day`); gear fits the body they had before (docs/gear.md)
const lookFor = (who, o) => (RIGGED[who].texture && bare(o) ? dayLook(who) : null);
const ROOM = { high: 1.18, wide: 0.85 }; // of the body's height: a crown over the head, what is in the hand beside

const NONE = Object.freeze({ gear: [], scheme: 'original', glow: 'scheme' });

export function createStage({ host, onStep = () => {} }) {
  const doc = host.ownerDocument, make = (cls) => { const c = doc.createElement('canvas'); c.className = cls; c.hidden = true; host.append(c); return c; };
  const solid = make('st-solid'), dotted = make('st-dots');
  let engine = null, gl = null, cur = null, asked = 0, last = { t: null, opt: {} }, runs = false, again = null, t0 = performance.now();

  function view3() { // made when the first character is asked for
    if (engine) return engine;
    engine = createView3({ canvas: solid, host, onFrame: (now, gap) => { if (cur && engine.width) { engine.judge(gap); frame(now); } }, onSize: () => { dotted.width = solid.width; dotted.height = solid.height; } });
    light(engine.scene, 'people'); engine.fit(); if (runs) engine.start(); return engine;
  }
  // the dots' memory is their own: what they are drawn with went with it, the character is built again
  dotted.addEventListener('webglcontextlost', (e) => e.preventDefault());
  dotted.addEventListener('webglcontextrestored', () => { if (cur && !cur.model) again?.(); });
  function dotsGl() { gl ??= dotted.getContext('webgl2', { alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL2'); return gl; }
  const toss = (c) => { c.outfit?.dispose(); if (c.model) { c.model.material.map?.dispose(); c.model.material.dispose(); } else c.draw.dispose(); c.dispose?.(); };
  function drop() { if (!cur) return; toss(cur); cur = null; st.who = null; }

  const st = {
    who: null, coming: null, busy: false, error: null, failed: false, frames: 0,
    get outfit() { return cur?.outfit?.outfit ?? (cur?.look ? NONE : null); }, get look() { return cur?.look ?? null; }, get worn() { return cur?.outfit?.worn ?? {}; }, get view() { return cur?.view ?? null; }, get height() { return cur?.h ?? 0; },
    async show(who, outfit, opt = {}) {
      const mine = ++asked, here = () => mine === asked, step = async (k, text) => { if (here()) onStep(k, text); await new Promise((r) => setTimeout(r, 0)); };
      drop(); st.busy = true; st.coming = who; last.opt = opt; again = () => st.show(who, st.outfit ?? outfit, opt).catch(() => {}); st.error = null; solid.hidden = dotted.hidden = true;
      let c = null;
      try {
        view3(); const look = lookFor(who, outfit); if (RIGGED[who].texture) { c = await buildTextured(engine.scene, who, { step, look, phone: true }); c.look = look; } else c = await buildRigged(dotsGl(), who, { step });
        if (here() && !c.look) { c.outfit = createOutfit(c, who, opt); await c.outfit?.set(outfit); } // on the body at rest
      } catch (e) {
        if (c) toss(c);
        if (here()) { st.busy = false; st.coming = null; st.error = String(e?.message ?? e); st.failed = /webgl/i.test(st.error); throw e; }
        return false;
      }
      if (!here()) { toss(c); return false; }
      c.actor = createActor(c);
      c.view = createView({ nose: [0, c.mid, 0], yaw: 0.35, camera: { target: [0, 0.4, 0], pitch: 0.08, dist: c.h * 2.15 } }); // (the distance: fitted to the picture in frame())
      cur = c; last = { t: null, opt }; st.who = who; st.busy = false; st.coming = null; solid.hidden = !c.model; dotted.hidden = !!c.model; onStep(1, '');
      return true;
    },
    async dress(outfit) { if (!cur && st.coming) return void await st.show(st.coming, outfit, last.opt); if (cur && (cur.look ?? null) !== lookFor(st.who, outfit)) return void await st.show(st.who, outfit, last.opt); await cur?.outfit?.set(outfit); }, // first gear on, last gear off: the other body comes
    portrait(size = 192) {
      if (!cur || engine.lost) return null;
      const cv = cur.model ? solid : dotted, v = cur.view, n = cur.nose, out = doc.createElement('canvas'), g = out.getContext('2d');
      const see = createView({ nose: n, yaw: HEAD.yaw, camera: { target: [0, cur.h * HEAD.up, 0], pitch: HEAD.pitch, dist: cur.h * HEAD.height * 1.9 } });
      if (cur.model) { engine.three.setPixelRatio(1); engine.three.setSize(size * 2, size * 2, false); } else cv.width = cv.height = size * 2;
      pose(0); cur.view = see; draw(0); // read at once, before the browser clears the canvas
      out.width = out.height = size; const [a, b] = cur.R.tint, bg = g.createLinearGradient(0, 0, 0, size); bg.addColorStop(0, `rgb(${a})`); bg.addColorStop(1, `rgb(${b})`); g.fillStyle = bg; g.fillRect(0, 0, size, size); g.fillStyle = 'rgba(5, 8, 20, .6)'; g.fillRect(0, 0, size, size); // darker: the body stands out
      g.drawImage(cv, 0, 0, size, size);
      cur.view = v; engine.size(); if (runs) frame(performance.now());
      return out;
    },
    run() { runs = true; engine?.start(); },
    stop() { runs = false; engine?.stop(); },
    get stage() { return engine; }, // tests
    free() { asked++; drop(); st.busy = false; st.coming = null; solid.hidden = dotted.hidden = true; },
  };
  function pose(t) {
    cur.actor.home(); poseBones(cur.rest, MOVES.idle(t));
    if (cur.outfit?.grips) cur.actor.grip('R'); cur.outfit?.tick(t);
  }
  function draw(t) {
    const v = cur.view, cv = cur.model ? solid : dotted; v.update(cv.width, cv.height); cur.outfit?.scale(v.focal);
    if (!cur.model) { const d = cur.dots; skinDots(cur.mesh, cur.bound, d.pos, d.dir); cur.draw.update(d.pos, d.dir); cur.draw(v, STILL, t); return; }
    const dt = last.t === null ? 0 : Math.max(0, Math.min(0.1, t - last.t)); if (t) last.t = t; cur.update(cur.worn ? { dt } : undefined); const T = v.target, { cam } = engine; cam.position.fromArray(v.position); cam.lookAt(T[0], T[1], T[2]);
    cam.fov = 2 * Math.atan(1 / (v.focal * 2 / cv.height)) * 180 / Math.PI; cam.aspect = cv.width / cv.height; cam.updateProjectionMatrix();
    cur.highlights.material.uniforms.uScale.value = v.focal;
    engine.draw();
  }
  function frame(now) {
    const W = solid.width, H = solid.height, v = cur.view, t = (now - t0) / 1000; v.update(W, H);
    v.dist = v.focal * Math.max(cur.h * ROOM.high / H, cur.h * ROOM.wide / W); // from head to foot, whatever shape the picture has
    pose(t); draw(t); st.frames++;
  }
  let drag = null;
  for (const cv of [solid, dotted]) {
    cv.addEventListener('pointerdown', (e) => { drag = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch { /* a made-up pointer (tests) cannot be captured */ } });
    cv.addEventListener('pointermove', (e) => { if (drag == null || !cur) return; cur.view.yaw -= (e.clientX - drag) * 0.01; drag = e.clientX; });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; });
  }
  return st;
}
