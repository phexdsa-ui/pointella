// Last Man Standing: the galaxy map in 3D (docs/lms/galaxy.md, "In 3D"; Phex: "i think the same should be done with the map. but maybe just add it to
// the existing view toggle button", "3D is for viewing it"). Drawn by the Galaxy designer's own pictures in the look the player picked, Neon or Realistic (games/galaxy-designer/scene.js,
// deep.js), so close by every system stands there with its star and planets. What your team has not found stays a grey light, as on the flat map.
// Loaded with three.js the first time someone looks. Nothing is picked and nobody jumps from here.
//
//   const g3 = createGalaxy3d({ host, before, gal, zone, frame, nameOf })   throws without WebGL2. host: the galaxy's element; before: its canvas goes in front
//                              of that one; zone(s), frame(id): the region of a system, and where it lies (galaxy-tactical.js); nameOf(s): '' while not found
//   g3.show(now, { x, y, span })   from now on; now(): { team, here, home, known, people, look: 'neon' or 'real' } as it is at that moment; the spot the flat map shows, a flight starts there
//   g3.draw(ms)                every frame
//   g3.whole()   g3.go(id)     all of it; to a system, close
//   g3.spot                    { x, y, span }: what it looks at, for the flat map after it
//   g3.at(id)                  [x, y] on the screen, px
//   g3.seen                    the galaxy as it is drawn: a system's `veiled`: not found yet, `gone`: another team's own hall
//   g3.frames                  how many are drawn since show()
//   g3.stage, g3.view, g3.sky, g3.deep, g3.near (id of the system looked at from close, or -1)
import * as THREE from 'three';
import { createStage } from '../../src/engine/stage.js';
import { createMapView } from '../../src/engine/map-view.js';
import { createSky, UNIT } from '../galaxy-designer/scene.js';
import { createDeep } from '../galaxy-designer/deep.js';
import { emptyShape } from './galaxy-shape.js';
import { thingsOf } from './galaxy-void.js';
import { islandAngle, islandAt } from './galaxy.js';
import { TEAMS } from './rules.js';
import { BRAND } from '../../ui/brand.js';
import { layNames } from './names-3d.js';
import { t as txt } from '../../ui/text.js';

const SIZE = 2.2 * UNIT, ROOM = 1.04, WIDE = 2.2 * ROOM, TAU = Math.PI * 2;   // SIZE: the galaxy from rim to rim; WIDE: so much of it (the galaxy's units) fills the shorter side at zoom 1
const LEAST = 0.9, CLOSE = 1.9, NAMES = 5;   // how near the camera comes; how near to look at one system; from how near systems have their names (all choices)

export function createGalaxy3d({ host, before = null, gal, zone, frame, nameOf }) {
  const canvas = host.ownerDocument.createElement('canvas'), names = host.ownerDocument.createElement('div'); canvas.className = 'gal-3d'; names.className = 'fp-names'; names.setAttribute('aria-hidden', 'true'); host.insertBefore(canvas, before); host.insertBefore(names, before);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200), eye = new THREE.PerspectiveCamera(32, 1, 0.05, 200);   // eye: round 0, 0, 0, as map-view.js wants it; cam: the same where the galaxy lies
  let sky = null, deep = null, stage;
  try { stage = createStage({ canvas, host, cam, onBack: () => deep?.again(), onSize: (w, h, px) => { sky?.size(h * px); deep?.size(h * px); } }); } catch (e) { canvas.remove(); names.remove(); throw e; }
  sky = createSky(stage, gal); deep = createDeep(stage, gal); deep.style('neon'); stage.scene.add(deep.sky, deep.root, sky.root);
  const view = createMapView(canvas, { yaw: 0, pitch: 1.5, nearest: 0.004, farthest: 1.3, low: 0.16, high: 1.52, reach: 1.2 * UNIT, tap });
  const shape = emptyShape(), things = thingsOf(gal, shape), v = new THREE.Vector3(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = () => ({}), far = 60, frames = 0, last = 0, is = '', ringed = '', near = -1, seen = null, look = 'neon';

  // rings that say where you are and where people are: they face you, the same size from everywhere
  const marks = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 }, uTime: { value: 0 }, uHalf: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'uniform float uPx, uTime; uniform vec2 uHalf; attribute vec4 aRing; attribute vec3 aCol; varying vec3 c; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); float a = aRing.x + uTime * aRing.w; gl_Position.xy += vec2(cos(a), sin(a)) * aRing.y / uHalf * gl_Position.w; gl_PointSize = aRing.z * uPx; c = aCol; }',
    fragmentShader: 'varying vec3 c; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(c * (1.0 - d * d), 1.0); }' })); marks.frustumCulled = false; marks.renderOrder = 9; stage.scene.add(marks);
  const rgb = (hex) => { const k = parseInt(hex.slice(1), 16); return [(k >> 16 & 255) / 255, (k >> 8 & 255) / 255, (k & 255) / 255]; };
  function ring(o) {
    const pos = [], how = [], col = [], add = (id, r, n, size, spin, c) => { const s = gal.systems[id]; if (!s) return; for (let i = 0; i < n; i++) { pos.push(s.x * UNIT, 0, s.y * UNIT); how.push(i / n * TAU, r, size, spin); col.push(...rgb(c)); } };
    for (const [id] of o.people ?? []) if (id !== o.here) add(id, 9, 12, 3, 0.4, BRAND.color['mood-mint']);
    add(o.here, 15, 20, 4, -0.5, BRAND.color.dot); const g = marks.geometry; g.dispose(); marks.geometry = new THREE.BufferGeometry(); for (const [k, n, a] of [['position', 3, pos], ['aRing', 4, how], ['aCol', 3, col]]) marks.geometry.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  }
  // the galaxy as your team knows it: not found is a grey light without anything round it, another team's own hall is not there at all
  function lay(o) {
    if ((o.look ?? 'neon') !== look) deep.style(look = o.look);
    const who = `${o.here}|${[...(o.people ?? [])].join(';')}`; if (who !== ringed) { ringed = who; ring(o); }
    const key = `${o.team}|${o.known?.size ?? 'all'}`; if (key === is) return; is = key; const known = (i) => !o.known || o.known.has(i);
    seen = { ...gal, systems: gal.systems.map((s) => (s.own != null && s.own !== o.team ? { ...s, gone: true } : known(s.id) ? s : { ...s, veiled: true, star: 'unknown', special: null, prize: false, heart: false })) };
    seen.lanes = gal.lanes.filter(([a, b]) => (known(a) || known(b)) && !seen.systems[a].gone && !seen.systems[b].gone); sky.show(seen, shape); deep.show(seen, shape, things);
  }

  // a tap goes closer, as on the flat map: into the region, then to a system
  const fit = (r) => Math.max(0.14, r * 2 * 1.25 / WIDE), zoomAt = (d) => view.zoom * d / far;
  const at = (id) => { const s = gal.systems[id]; v.set(s.x * UNIT, 0, s.y * UNIT).project(cam); return [(v.x + 1) / 2 * stage.width, (1 - v.y) / 2 * stage.height]; };
  function tap(x, y) {
    const p = view.ground(x, y); if (!p) return; const gx = p.x / UNIT, gy = p.z / UNIT; let best = null, bd = Infinity, hit = null, hd = 30 * 30;
    for (const s of seen.systems) { if (s.gone) continue; const d = (s.x - gx) ** 2 + (s.y - gy) ** 2; if (d < bd) { bd = d; best = s; } const [sx, sy] = at(s.id), q = (sx - x) ** 2 + (sy - y) ** 2; if (q < hd) { hd = q; hit = s; } }
    if (!best || bd > 0.2 ** 2) return; const id = zone(best), f = id && frame(id); near = -1;
    if (f && view.zoom > fit(f.r) * 1.25) view.go(f.x * UNIT, f.y * UNIT, fit(f.r)); else if (hit) go(hit.id); else view.go(p.x, p.z, view.zoom * 0.45);
  }
  function go(id) { const s = gal.systems[id]; near = id; view.go(s.x * UNIT, s.y * UNIT, zoomAt(CLOSE)); }

  function label(o) {
    const w = stage.width, h = stage.height, list = [], add = (x, y, text, color, more = {}) => list.push({ x, y, text, color, ...more }), place = (px, py) => { v.set(px * UNIT, 0, py * UNIT).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    if (gal.systems[o.here]) { const [x, y] = at(o.here); add(x, y - 20, near === o.here && nameOf(gal.systems[o.here]) ? `${txt('You')} · ${nameOf(gal.systems[o.here])}` : txt('You'), 'var(--dot-soft)', { on: near === o.here }); }
    if (near >= 0 && near !== o.here) { const [x, y] = at(near); add(x, y - Math.min(h * 0.24, 0.3 / far * h), nameOf(gal.systems[near]) || txt('Unknown system'), 'var(--ink)', { on: true }); }
    if (far > NAMES * 2.4) for (const t of TEAMS) { const [x, y] = place(...islandAt(t.id)); add(x, y, t.name, t.color); }
    if (far > NAMES * 2.4) { const [x, y] = place(0, 0); add(x, y, txt('Core'), 'var(--ink)'); }
    if (far < NAMES * 1.6) { const all = []; for (const s of seen.systems) { if (s.gone || s.veiled || s.id === near || s.id === o.here) continue; const [x, y] = at(s.id); if (x > 0 && x < w && y > 0 && y < h) all.push([Math.hypot(x - w / 2, y - h / 2), s, x, y]); } all.sort((a, b) => a[0] - b[0]); for (const [, s, x, y] of all.slice(0, 24)) add(x, y - 14, nameOf(s), 'var(--ink)', { small: true }); }
    layNames(names, list, { w, h, top: 110, foot: 90, most: 12 });
  }

  return {
    stage, view, sky, deep, canvas, at, go, get near() { return near; }, get seen() { return seen; }, get frames() { return frames; }, get names() { return names; },
    get spot() { return { x: view.seen.x / UNIT, y: view.seen.z / UNIT, span: view.zoom * WIDE }; },
    show(what, from) {
      now = what; const o = now(); near = -1; frames = 0; last = 0; lay(o); stage.fit(); view.yaw = TAU / 4 - islandAngle(o.team); view.pitch = 1.5; view.seen.set(from.x * UNIT, 0, from.y * UNIT); view.zoom = from.span / WIDE; view.go(view.seen.x, view.seen.z, view.zoom); view.lean = 0.75; if (view.zoom > 0.6) this.whole();
    },
    whole() { near = -1; view.whole({ yaw: TAU / 4 - islandAngle(now().team), pitch: 0.75 }); },
    draw(ms) {
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0.016; last = ms; if (stage.lost) return; const o = now(); lay(o);
      if (view.lean) { if (view.held) view.lean = 0; else { view.pitch += (view.lean - view.pitch) * (1 - Math.exp(-dt * 5)); if (Math.abs(view.lean - view.pitch) < 0.01) view.lean = 0; } }   // it opens flat, as the map was, and leans back
      if (near >= 0 && view.held) near = -1;   // your own fingers go on from there
      eye.aspect = cam.aspect; eye.updateProjectionMatrix(); far = view.place(eye, SIZE, { room: ROOM, dt }); if (far < LEAST) { view.zoom *= LEAST / far; far = view.place(eye, SIZE, { room: ROOM }); }
      cam.position.copy(eye.position).add(view.seen); cam.quaternion.copy(eye.quaternion); cam.updateMatrixWorld();
      const t = ms / 1000; deep.draw(t, cam, [view.seen.x / UNIT, view.seen.z / UNIT], far, still); sky.style(look === 'neon' ? 2 : 1, deep.near, deep.close, deep.floor); sky.draw(t, far, still);
      const u = marks.material.uniforms; u.uPx.value = stage.pixels; u.uTime.value = still ? 0 : t; u.uHalf.value.set(stage.width / 2, stage.height / 2);
      stage.judge(dt * 1000); stage.draw(); label(o); frames++;
    },
  };
}
