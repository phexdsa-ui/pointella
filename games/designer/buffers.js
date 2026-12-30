// The Character designer's view of the buffers (docs/designer.md, "Buffers"; Phex: "is there a view in the character designer where those
// buffers can be seen and edited?"): the character in the look that has cloth, a move playing, and over it the round bars that push the cloth
// aside (src/chars/bars.js). Tap one: its ring opens. A drag on it moves it, a drag on a dot at its edge makes that end thicker or thinner.
//   const B = createBuffers({ state, engine, cam, stage, canvas, bar, now, here, snap, remember, changed, refresh, tip, again })
//     now(): the character on show; refresh(): the ring anew; again(): the ring pops in anew
//     B.can(who)   has cloth to push   B.on   this view is open   B.open(), B.close()   with the tab   B.apply()   what is set goes onto the character
//     B.step(dt)   the move goes on, and the cloth with it (in the page's frame, before it draws)   B.draw(marks)   B.at()   where the ring stands
//     B.list(), B.title(), B.dial   for the workshop's ring (ui/workshop.js)   B.sum()   the line under the name
import * as THREE from 'three';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { BAR, barId, otherSide, tidyBar, withBars } from '../../src/chars/bars.js';
import { FITS } from '../../src/chars/gear/fits.js';
import { MOVE_LIST, titleOf, secsOf } from '../../src/chars/gear/check.js';
import { SHOWS, showPose } from '../../src/chars/moves/play.js';
import { morePose } from '../../src/chars/moves/load-more.js';
import { disc } from '../../ui/workshop.js';
import { lit } from '../../ui/viewer.js';
import { dotIcon } from '../../ui/icons.js';

const CM = 18, GRAB = 26, CLOTH = { coat: 'Coat', skirt: 'Skirt', cape: 'Cape', hair: 'Hair', ponytail: 'Ponytail' };
const LIMB = { Thigh: 'thigh', Calf: 'shin', Upperarm: 'upper arm', Forearm: 'forearm' }, TRUNK = { Hip: 'Body', Spine02: 'Neck', NeckTwist01: 'Head' };
const nameOf = (b) => { const m = /^([LR])_(\w+)/.exec(b.from); return m ? `${m[1] === 'L' ? 'Left' : 'Right'} ${LIMB[m[2]] ?? m[2].toLowerCase()}` : TRUNK[b.from] ?? b.from; };
const WAYS = { thick: [['Top', 'r', 'raise'], ['Bottom', 'r2', 'lower']], trunk: [['Bottom', 'r', 'lower'], ['Top', 'r2', 'raise']], place: [['Side', 0, 'lanes'], ['Up', 1, 'raise'], ['Forward', 2, 'lance']] }, copy = (x) => JSON.parse(JSON.stringify(x));

export function createBuffers({ state, engine, cam, stage, canvas, bar, now, here, snap, remember, changed, refresh, tip, again }) {
  Object.assign(state, { buffer: null, bufferRing: null, bufferWay: 0, both: true, cloth: null, slow: false });
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), css = getComputedStyle(document.documentElement), BLUE = css.getPropertyValue('--dot').trim() || '#6ea8ff', SOFT = css.getPropertyValue('--dot-soft').trim() || '#8fbaff';
  const worn = () => now()?.worn, made = () => worn()?.bars.made ?? [], mine = () => state.fits[state.who]?.bars, list = () => withBars(made(), mine());
  const parts = () => [...new Set((worn()?.swing.parts ?? []).map((p) => p.name))], word = (part) => (part === 'coat' && worn()?.meshes.some((m) => m.name === 'skirt') ? 'Skirt' : CLOTH[part] ?? part); // the skirt hangs as a coat does
  const shown = () => list().filter((b) => !b.for || b.for === state.cloth), one = (id = state.buffer) => list().find((b) => barId(b) === id), first = (id) => made().find((b) => barId(b) === id);
  const solid = (b) => worn().swing.solid.find((c) => c.id === barId(b));

  // ---- what is set: only what is not as it was made
  function put(id, n) {
    const all = { ...mine() }, set = (i, x) => { const m = first(i), t = tidyBar(x), d = {}; if (!m) return; const f = tidyBar({ r2: m.r, ...m }); for (const k of ['r', 'r2']) if (t?.[k] !== undefined && t[k] !== f[k]) d[k] = t[k]; if (JSON.stringify(t?.move ?? [0, 0, 0]) !== JSON.stringify(f.move ?? [0, 0, 0])) d.move = t?.move ?? [0, 0, 0]; if (Object.keys(d).length) all[i] = d; else delete all[i]; };
    set(id, n); const o = state.both && otherSide(id); if (o) set(o, { ...n, move: n.move && [-n.move[0], n.move[1], n.move[2]] });
    const P = state.fits[state.who] ??= {}; if (Object.keys(all).length) P.bars = all; else delete P.bars; apply(); refresh();
  }
  const apply = (fine = false) => worn()?.bars.set(mine(), fine);
  const done = (was) => { if (JSON.stringify(was.fits[state.who]?.bars) === JSON.stringify(mine())) return; remember(was); apply(true); changed(); };

  // ---- where they are on the picture
  function place(b) { // both ends: { x, y, far, r } in px
    const s = solid(b); if (!s) return null; const f = engine.height / 2 / Math.tan(cam.fov * Math.PI / 360);
    const e = [[s.a1, b.r], [s.b1, b.r2 ?? b.r]].map(([p, r]) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const far = -v.z; v.applyMatrix4(cam.projectionMatrix); return { x: (v.x + 1) / 2 * engine.width, y: (1 - v.y) / 2 * engine.height, far, r: r * f / far, one: f / far }; });
    const dx = e[1].x - e[0].x, dy = e[1].y - e[0].y, l = Math.hypot(dx, dy); return { e, l, dir: l > 1 ? [dx / l, dy / l] : [0, 1] };
  }
  const knobs = (p) => { const s = p.dir[1] < 0 ? -1 : 1; return p.e.map((e) => ({ x: e.x + p.dir[1] * s * Math.max(e.r, 5), y: e.y - p.dir[0] * s * Math.max(e.r, 5) })); };
  function off(p, x, y) { const [a, b] = p.e, k = p.l > 1 ? Math.max(0, Math.min(1, ((x - a.x) * p.dir[0] + (y - a.y) * p.dir[1]) / p.l)) : 0; return { d: Math.hypot(x - a.x - p.dir[0] * p.l * k, y - a.y - p.dir[1] * p.l * k), r: Math.max(12, a.r + (b.r - a.r) * k), far: a.far + (b.far - a.far) * k }; }
  function hit(x, y) { let best = null; for (const b of shown()) { const p = place(b); if (!p) continue; const o = off(p, x, y); if (o.d > o.r + 6) continue; const at = o.d / o.r + o.far * 0.15; if (at < (best?.at ?? Infinity)) best = { id: barId(b), at }; } return best?.id ?? null; }

  // ---- the finger. This listener stands before the orbit's
  let drag = null, tapped = null;
  stage.addEventListener('pointerdown', (e) => {
    if (!B.on || e.target !== canvas || !state.ready || !worn()) return; if (drag) return e.stopPropagation(); if (tapped) { tapped = null; return; } // a second finger: both zoom
    const [x, y] = here(e); tapped = { id: e.pointerId, x, y }; if (!state.buffer) return; const b = one(), p = b && place(b); if (!p) return;
    const near = knobs(p).map((k) => Math.hypot(k.x - x, k.y - y)), end = near[0] < near[1] ? 0 : 1, o = off(p, x, y); if (near[end] > GRAB && o.d > o.r + 4) return;
    e.stopPropagation(); try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ }
    const s = solid(b);
    drag = { id: e.pointerId, x, y, was: snap(), from: copy(b), end: near[end] <= GRAB ? end : null, p, turn: s.turn0.clone().invert().multiply(s.a.getWorldQuaternion(q).invert()), /* from the world to how it stands at rest */ moved: false, held: state.playing }; state.playing = false; // it stands still under a finger
  }, true);
  stage.addEventListener('pointermove', (e) => {
    if (!B.on) return; const [x, y] = here(e); if (tapped?.id === e.pointerId && Math.hypot(x - tapped.x, y - tapped.y) > 6) tapped = null;
    if (!drag) return; e.stopPropagation(); if (drag.id !== e.pointerId || (!drag.moved && tapped)) return; drag.moved = true; const n = copy(drag.from), { p } = drag;
    if (drag.end !== null) { const E = p.e[drag.end]; n[drag.end ? 'r2' : 'r'] = Math.max(0.05, Math.abs((x - E.x) * p.dir[1] - (y - E.y) * p.dir[0]) / E.one); }
    else { const k = 2 / (p.e[0].one + p.e[1].one), d = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar((x - drag.x) * k).addScaledVector(v.setFromMatrixColumn(cam.matrixWorld, 1), (drag.y - y) * k).applyQuaternion(drag.turn); n.move = [d.x, d.y, d.z].map((m, i) => m + (n.move?.[i] ?? 0)); }
    put(state.buffer, n);
  }, true);
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, (e) => {
    if (!B.on && !drag) return; const t = tapped?.id === e.pointerId ? tapped : null; if (t) tapped = null;
    if (drag) { e.stopPropagation(); if (drag.id !== e.pointerId) return; const d = drag; drag = null; state.playing = d.held; keys(); if (d.moved) return done(d.was); }
    if (t && end === 'pointerup' && state.ready && worn()) take(hit(t.x, t.y));
  }, true);
  function take(id) { if (id === state.buffer && id) return; state.buffer = id; state.bufferRing = null; again(); refresh(); tip(); }

  // ---- the ring
  const ring = (to) => { state.bufferRing = to; state.bufferWay = 0; again(); refresh(); tip(); }, ways = () => WAYS[state.bufferRing === 'thick' && state.buffer && !otherSide(state.buffer) ? 'trunk' : state.bufferRing], way = () => ways()?.[state.bufferWay], changedOne = (id = state.buffer) => !!mine()?.[id];
  const off0 = (b) => !b.r && !b.r2, cm = (x) => `${Math.round(x * CM)} cm`; let before = null;
  const TOOLS = () => { const b = one(); return [['thick', 'Thickness', 'range', () => ring('thick')], ['place', 'Place', 'moves', () => ring('place')],
    ...(otherSide(state.buffer) ? [['both', 'Both sides', 'around', () => { state.both = !state.both; refresh(); tip(state.both ? 'What you change goes for the left and the right one' : 'Only this side changes'); }, state.both]] : []),
    ['off', off0(b) ? 'Turn on' : 'Turn off', off0(b) ? 'ok' : 'takedown', () => { const was = snap(), m = first(state.buffer); put(state.buffer, { ...b, ...(off0(b) ? { r: m.r, r2: m.r2 ?? m.r } : { r: 0, r2: 0 }) }); done(was); }],
    ['reset', 'Reset', 'reset', () => { const was = snap(), id = state.buffer, F = FITS[state.who]?.bars; put(id, { ...first(id), ...F?.[id] }); if (JSON.stringify(was.fits[state.who]?.bars) === JSON.stringify(mine())) return tip('It is as it was made: nothing to take back'); done(was); tip('Back to where the file has it. Undo brings yours back'); }]]; };
  const value = () => { const [, k] = way(), b = one(); return state.bufferRing === 'thick' ? b[k] ?? b.r : b.move?.[k] ?? 0; };
  const B = {
    now, can: (who) => !!RIGGED[who]?.looks?.coat, get on() { return state.tab === 'buffers'; }, apply, hit, show(id, to = null) { take(id); ring(to); }, place: (id) => { const p = place(one(id)); return p && { ...p, knobs: knobs(p) }; }, get held() { return !!drag; },
    open() { state.cloth = parts().includes(state.cloth) ? state.cloth : ['cape', 'coat'].find((x) => parts().includes(x)) ?? parts()[0] ?? null; apply(true); keys(); },
    close() { state.buffer = null; state.bufferRing = null; drag = tapped = null; },
    list: () => (state.bufferRing ? [...ways().map(([w, k, icon], i) => ({ word: w, icon, go: () => { state.bufferWay = i; refresh(); }, data: { way: `b${k}` }, on: i === state.bufferWay })), { word: 'Back', icon: 'back', go: () => ring(null), data: { tool: 'back' } }] : TOOLS().map(([tool, w, icon, go, on]) => ({ word: w, icon, go, data: { tool }, on }))),
    title: () => { const w = way(), b = one(); return !b ? ['', ''] : w ? [w[0], B.dial.now().say] : [nameOf(b), off0(b) ? 'off' : changedOne() ? 'changed' : `${cm(b.r * 2)}`]; },
    dial: {
      now: () => { const w = way(), b = one(); if (!w || !b) return null; const x = value(), m = first(state.buffer); return state.bufferRing === 'thick' ? { word: w[0], f: x / BAR.thick, zero: (m[w[1]] ?? m.r) / BAR.thick, say: cm(x * 2) } : { word: w[0], f: (x / BAR.move + 1) / 2, zero: ((m.move?.[w[1]] ?? 0) / BAR.move + 1) / 2, say: cm(x) }; },
      grab: () => { before = snap(); },
      set: (f) => { const [, k] = way(), b = copy(one()), z = B.dial.now().zero; if (Math.abs(f - z) < 0.012) f = z; if (state.bufferRing === 'thick') b[k] = f * BAR.thick; else { b.move ??= [0, 0, 0]; b.move[k] = (f * 2 - 1) * BAR.move; } put(state.buffer, b); },
      drop: () => done(before),
    },
    sum: () => { const n = Object.keys(mine() ?? {}).length; return worn() ? `${made().length} buffers${n ? `, ${n} changed` : ''}` : ''; },
    tip: () => (!worn() ? '' : state.buffer ? (state.bufferRing ? 'Slide along the dots' : 'Drag it to another place, or a dot at its edge for its thickness') : `What pushes the ${word(state.cloth).toLowerCase()} aside. Tap one to change it`),
    at: () => { const p = place(one()); return p && { x: (p.e[0].x + p.e[1].x) / 2, y: (p.e[0].y + p.e[1].y) / 2 }; },
    step(dt) {
      const own = now().R.walk, m = state.move === 'walk' && own ? own : state.move; if (state.playing) { state.at += dt * (state.slow ? 0.25 : 1); if (state.at >= secsOf(m)) state.at = 0; } state.check.pose(m, state.at);
      const gone = (m in SHOWS ? showPose(m, state.at) : morePose(m, state.at)).pose.gone ?? null; now().update({ dt: dt * (state.slow && state.playing ? 0.25 : 1), gone: state.playing ? gone : null, leg: now().actor.leg, move: m });
    },
    draw(g) {
      if (!worn()) return; g.lineCap = 'round';
      for (const b of shown()) {
        const p = place(b), held = barId(b) === state.buffer; if (!p) continue; const [s, e] = p.e, a = Math.atan2(p.dir[1], p.dir[0]), R = p.e.map((x) => Math.max(x.r, off0(b) ? 5 : 0)), t = p.l > Math.abs(R[0] - R[1]) + 0.5 ? Math.acos((R[0] - R[1]) / p.l) : null;
        g.beginPath(); if (t === null) { const big = R[0] > R[1] ? 0 : 1; g.arc(p.e[big].x, p.e[big].y, R[big], 0, 7); } else { g.arc(s.x, s.y, R[0], a + t, a - t + Math.PI * 2); g.arc(e.x, e.y, R[1], a - t, a + t); g.closePath(); }
        g.fillStyle = g.strokeStyle = held ? BLUE : SOFT; if (!off0(b)) { g.globalAlpha = held ? 0.3 : 0.12; g.fill(); } g.globalAlpha = off0(b) ? 0.35 : held ? 1 : 0.75; g.lineWidth = held ? 3.6 : 2.2; g.setLineDash([0, held ? 7 : 6]); g.stroke(); g.setLineDash([]);
        if (held) { g.shadowColor = BLUE; g.shadowBlur = 12; g.globalAlpha = 1; for (const k of knobs(p)) { g.beginPath(); g.arc(k.x, k.y, 8, 0, 7); g.fill(); } g.shadowBlur = 0; }
      }
      g.globalAlpha = 1;
    },
  };

  // ---- the keys under the picture
  const key = (id, w, icon, go, lead) => { const b = document.createElement('button'); b.className = `pt-disc${lead ? ' lead' : ''}`; b.id = id; b.dataset.view = 'buffers'; bar.append(disc(b, w, icon, () => { if (state.ready && worn()) go(); })); return b; };
  const say = (b, w, name = w) => { b.querySelector('span').textContent = w; b.setAttribute('aria-label', name); };
  const K = { cloth: key('cloth', 'Cape', 'outfit', () => { const P = parts(); state.cloth = P[(P.indexOf(state.cloth) + 1) % P.length]; take(null); keys(); }), slow: key('slow', 'Slow', 'slow', () => { state.slow = !state.slow; keys(); }), run: key('run2', 'Play', 'play', () => { state.playing = !state.playing; keys(); }, true), next: key('nextMove', 'Move', 'next', () => { state.move = MOVE_LIST[(MOVE_LIST.indexOf(state.move) + 1) % MOVE_LIST.length]; state.at = 0; keys(); }) };
  function keys() { say(K.cloth, state.cloth ? word(state.cloth) : 'Cloth', 'Whose buffers'); say(K.run, state.playing ? 'Stop' : 'Play'); dotIcon(K.run, state.playing ? 'pause' : 'play'); say(K.next, titleOf(state.move), `Next move, now ${titleOf(state.move)}`); lit(K.slow, state.slow); if (state.ready) tip(); }
  B.keys = keys; return B;
}
