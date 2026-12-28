// The rooms' names on the whole ship (docs/interior-designer.md, "The rooms' names"): each written in dots on the deck, bent round the front
// of its room as you look at it, and beside it a sign of dots on a pane of light, upright, turned to the eye. As the ship turns they go along,
// and look for a free place: `placeSigns` knows the rooms and what their walls hide, the corridor, the ways to the doors, the rim.
//
//   const signs = createSigns({ scene })
//     signs.mark('bridge', 'wrong')      its sign: 'wrong' coral, 'look' amber, '' the room's own light
//     signs.shut('engine', true)         not open yet: grey, and a lock with the room's level in place of its sign
//     signs.update(cam, dt, seconds, { shown, scale })      every frame. shown: the whole ship is looked at; scale: as station.scale
//     signs.corners('bridge')            the points round its name and round its sign, for a finger: [[Vector3, ...], [...]]
import * as THREE from 'three';
import { HUB, RIM, ROOMS } from './rooms.js';

const TAU = Math.PI * 2, DOT = 0.215, HALF = 3 * DOT, SIGN = { half: 1.2, up: 1.95 }, UP = 0.05; // the size of a letter's dot, half a letter, a sign's half width and its middle over the deck
const LETTERS = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111', ' ': '00 00 00 00 00 00 00' };
export function dotsOf(text) { // { p: [[x, y], ...] in dots, 0, 0 the middle; w: how wide }
  const p = []; let x = 0; for (const ch of text.toUpperCase()) { const rows = (LETTERS[ch] ?? LETTERS[' ']).split(' '); rows.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') p.push([x + i, 3 - j]); })); x += rows[0].length + 1; } const w = x - 2; return { p: p.map(([a, b]) => [a - w / 2, b]), w };
}
const wordOf = (R) => R.sign ?? R.title, arcOf = (R) => Math.max(...R.line.map(([a, b]) => Math.hypot(a, b))) * (1 + 0.4 / R.reach) + 0.1 + HALF; // the middle of the letters, from the middle of the room
export const SHAPES = { // each room's sign, about 0, 0, 1 wide each way
  bridge: (add) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) { const t = i / 23, a = k * Math.PI + t * 4.4, r = 0.34 + 0.66 * t; add(Math.cos(a) * r, Math.sin(a) * r * 0.8); } add(0, 0); for (let i = 0; i < 6; i++) add(Math.cos(i * TAU / 6) * 0.15, Math.sin(i * TAU / 6) * 0.13); }, // the galaxy: two long arms round a core. Never four short ones: drawn small they make a sign nobody wants
  hangar: (add) => { for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) { const y = 1 - j / 4, x = i / 4; if (Math.abs(x) <= (1 - y) / 2 && !(y < -0.35 && Math.abs(x) < (-0.35 - y) * 0.9)) add(x, y); } }, // a ship
  refinery: (add) => { for (let k = 0; k < 30; k++) { const a = k / 30 * TAU; let x = Math.cos(a) * 0.62, y = Math.sin(a) * 0.62 - 0.3; if (y > 0) { x *= Math.max(0, 1 - y / 0.5); y *= 3.6; } add(x, y); } add(0, -0.3); add(-0.2, -0.45); add(0.2, -0.45); add(0, -0.62); }, // a drop
  engine: (add) => { for (let q = 0; q < 3; q++) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.cos(a), y = Math.sin(a) * 0.36, r = q * TAU / 6; add(x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)); } add(0, 0); }, // rings round a core
  observ: (add) => { for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, r = 0.36 / Math.max(0.36, Math.sqrt(Math.abs(Math.cos(a) * Math.sin(a))) * 1.1 + 0.216); add(Math.cos(a) * r, Math.sin(a) * r); } add(0, 0); }, // a star
};

// a lock with a number on it, about 0, 0, 1 wide each way
const DIGITS = ['111 101 101 101 111', '010 110 010 010 111', '111 001 111 100 111', '111 001 111 001 111', '101 101 111 001 001', '111 100 111 001 111', '111 100 111 101 111', '111 001 010 010 010', '111 101 111 101 111', '111 101 111 001 111'].map((x) => x.split(' '));
export function lockShape(n, add) {
  for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; add(Math.cos(a) * 0.5, 0.44 + Math.sin(a) * 0.5); } for (let k = 0; k <= 8; k++) for (const y of [0.36, -0.98]) add(-0.84 + k * 0.21, y); for (let k = 1; k < 7; k++) for (const x of [-0.84, 0.84]) add(x, 0.36 - k * 0.19);
  const all = [...String(n)], w = 0.18, wide = (all.length * 4 - 2) * w; all.forEach((c, q) => DIGITS[c].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') add(-wide / 2 + (q * 4 + i) * w, 0.07 - j * 0.19); })));
}

// ---- where they go. All on the deck, x and z; t: the way to the eye
const inPoly = (L, x, z) => { let on = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) on = !on; return on; };
const inRoom = (R, x, z, by = 0.4) => { const dx = x - R.x, dz = z - R.z; if (dx * dx + dz * dz > 90) return false; const c = Math.cos(R.ang), s = Math.sin(R.ang), k = 1 + by / R.reach; return inPoly(R.line, (dx * c + dz * s) / k, (dz * c - dx * s) / k); };
const onWay = (x, z) => Object.values(ROOMS).some((R) => { const c = Math.cos(R.ang), s = Math.sin(R.ang), l = x * c + z * s; return l > 0 && l < Math.hypot(R.x, R.z) - R.reach && Math.abs(z * c - x * s) < 1.35; });
export const inTheWay = (x, z) => Math.hypot(x, z) > RIM - 0.5 || Math.hypot(x, z) < HUB.outer + 0.2 || Object.values(ROOMS).some((R) => inRoom(R, x, z));
const past = (x, z, tx, tz, far, cx, cz) => { const l = Math.max(0, Math.min(far, (cx - x) * tx + (cz - z) * tz)); return (x + tx * l - cx) ** 2 + (z + tz * l - cz) ** 2; }; // how near the way to the eye comes to a middle, squared
export const hidden = (x, z, tx, tz, tan) => { // something stands between it and the eye
  if (past(x, z, tx, tz, HUB.rail / tan, 0, 0) < (HUB.outer + 0.1) ** 2) return true;
  return Object.values(ROOMS).some((R) => { const far = R.high / tan; if (past(x, z, tx, tz, far, R.x, R.z) > 90) return false; for (let l = 0.7; l <= far; l += 0.7) if (inRoom(R, x + tx * l, z + tz * l, 0.2)) return true; return false; });
};
export function placeSigns(yaw, pitch) { // { id: { at: the name's angle, bad, sign: [x, z], pts: under the name, over: what the sign covers } }
  const tx = Math.sin(yaw), tz = Math.cos(yaw), tan = Math.tan(Math.max(0.5, pitch)), out = {}, taken = [], free = (pts, gap) => !pts.some(([x, z]) => taken.some(([u, w]) => (u - x) ** 2 + (w - z) ** 2 < gap * gap));
  const bad = (pts, gap) => pts.reduce((n, [x, z]) => n + (inTheWay(x, z) || hidden(x, z, tx, tz, tan) || taken.some(([u, w]) => (u - x) ** 2 + (w - z) ** 2 < gap * gap) ? 1 : 0), 0);
  const near = Object.entries(ROOMS).sort(([, a], [, b]) => (b.x * tx + b.z * tz) - (a.x * tx + a.z * tz));
  for (const [id, R] of near) { const mid = arcOf(R), half = (dotsOf(wordOf(R)).w * DOT / 2 + 0.3) / mid; let best = null; // the name: in front, a little to a side at most
    for (let n = 0; n <= 28; n++) { const at = yaw + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.05, pts = []; for (let k = 0; k <= 12; k++) { const a = at + (k / 6 - 1) * half; for (const e of [-1, 1]) pts.push([R.x + Math.sin(a) * (mid + e * HALF), R.z + Math.cos(a) * (mid + e * HALF)]); } const b = bad(pts, 0.7); if (!best || b < best.bad) best = { at, bad: b, pts, half }; if (!b) break; }
    out[id] = best; taken.push(...best.pts); }
  for (const [id, R] of near) { const N = out[id], mid = arcOf(R); let best = null; // its sign: before the name, further round if there is no room
    for (const side of [-1, 1]) for (let n = 0; n <= 14; n++) for (const more of [0, 0.7, 1.4]) { if (best && best.cost <= n * 0.2 + more * 0.3 + (side > 0 ? 4 : 0)) continue; const a = N.at + side * (N.half + (SIGN.half + 0.35) / mid + n * 0.07), x = R.x + Math.sin(a) * (mid + more), z = R.z + Math.cos(a) * (mid + more), low = (SIGN.up - SIGN.half) / tan, top = (SIGN.up + SIGN.half) / tan, over = [], foot = [];
      for (const w of [-1, 0, 1]) { foot.push([x + tz * w * 0.6, z - tx * w * 0.6]); for (const l of [low, (low + top) / 2, top]) over.push([x + tz * w * SIGN.half - tx * l, z - tx * w * SIGN.half - tz * l]); }
      const b = foot.reduce((s, [u, w]) => s + (inTheWay(u, w) || onWay(u, w) || hidden(u, w, tx, tz, tan) ? 3 : 0), 0) + over.reduce((s, [u, w]) => s + (Object.values(ROOMS).some((Q) => inRoom(Q, u, w, 0.1)) || Math.hypot(u, w) < HUB.outer ? 1 : 0), 0) + (free([...foot, ...over], 0.55) ? 0 : 3), cost = b * 10 + n * 0.2 + more * 0.3 + (side > 0 ? 4 : 0);
      if (!best || cost < best.cost) best = { cost, bad: b, sign: [x, z], over, foot }; }
    Object.assign(N, { sign: best.sign, signBad: best.bad, over: best.over }); taken.push(...best.over, ...best.foot); }
  return out;
}

// ---- drawn
const dotted = (col, size, u) => new THREE.ShaderMaterial({ uniforms: { uCol: { value: col }, uSize: size.value === undefined ? { value: size } : size, uScale: u.uScale, uTime: u.uTime, uShow: u.uShow },
  vertexShader: 'attribute vec2 aK; uniform float uSize, uScale, uTime, uShow; varying float k; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(uSize * uScale / -mv.z, 1.5); k = aK.x * uShow * (0.92 + 0.08 * sin(uTime * 3.0 + aK.y * 40.0)); }',
  fragmentShader: 'uniform vec3 uCol; varying float k; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(uCol * k * (1.0 - 0.7 * d * d), 1.0); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
export const pane = (col, u) => new THREE.ShaderMaterial({ uniforms: { uCol: { value: col }, uShow: u.uShow }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 uCol; uniform float uShow; varying vec2 at; void main() { float k = 0.05 + 0.25 * pow(1.0 - at.y, 2.5) + 0.035 * smoothstep(0.06, 0.0, abs(at.x * 0.6 + at.y - 0.95)); gl_FragColor = vec4(uCol * k * uShow, 0.28 * uShow); }', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
export const cloudOf = (list, col, u, size = u.uSize) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([x, y, z]) => [x, y, z]), 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(list.flatMap(([, , , k], i) => [k, (i * 0.618) % 1]), 2)); const o = new THREE.Points(g, dotted(col, size, u)); o.renderOrder = 6; return o; };
const GREY = '#5c6880', MARKS = { wrong: '#ff7a5c', look: '#ffb347' };

export function createSigns({ scene }) {
  const u = { uScale: { value: 700 }, uTime: { value: 0 }, uShow: { value: 0 } }, group = new THREE.Group(), all = {}; scene.add(group); let last = null;
  const cloud = (list, col, size) => cloudOf(list, col, u, size);
  for (const [id, R] of Object.entries(ROOMS)) {
    const own = new THREE.Color(R.paint.light), col = own.clone(), white = own.clone().lerp(new THREE.Color('#eaf4ff'), 0.55), T = dotsOf(wordOf(R)), mid = arcOf(R), W = T.w * DOT / 2, name = new THREE.Group(), sign = new THREE.Group(), card = new THREE.Group();
    const bent = (x, y, k) => { const a = x / mid; return [Math.sin(a) * (mid - y), UP, Math.cos(a) * (mid - y), k]; }, n = SIGN.half, tail = [], frame = [], foot = [], icon = [];
    for (let k = 0; k < 6; k++) for (const q of [-1, 1]) tail.push(bent(q * (W + 0.5 + k * 0.27), 0, 0.8 * (1 - k / 6)));
    name.position.set(R.x, 0, R.z); name.add(cloud(T.p.map(([x, y]) => bent(x * DOT, y * DOT, 0.95)), white, DOT), cloud(tail, col, DOT));
    SHAPES[id]((x, y) => icon.push([x * n * 0.7, y * n * 0.7 + 0.04, 0, 1])); for (let k = 0; k <= 13; k++) frame.push([-n + 2 * n * k / 13, -n, 0, 0.75]); for (const a of [-1, 1]) for (let k = 0; k < 4; k++) frame.push([a * (n - k * 0.18), n, 0, 0.7], [a * n, n - k * 0.18, 0, 0.7]);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; foot.push([Math.cos(a) * 0.5, UP, Math.sin(a) * 0.5, 0.55]); } for (const x of [-1, 0, 1]) for (let k = 0; k < 7; k++) foot.push([x * (0.35 + 0.65 * k / 7), 0.1 + k / 7 * (SIGN.up - n - 0.1), 0, 0.42 - 0.04 * k]);
    const lock = []; lockShape(R.opens, (x, y) => lock.push([x * n * 0.7, y * n * 0.7 + 0.04, 0, 1])); const open = cloud(icon, white, 0.2), shut = cloud(lock, white, 0.2); shut.visible = false;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2 * n, 2 * n), pane(col, u)); glass.renderOrder = 5; card.position.y = SIGN.up; card.add(glass, open, shut, cloud(frame, col, 0.2)); sign.add(card, cloud(foot, col, 0.16));
    group.add(name, sign); all[id] = { R, name, sign, card, own, col, white, soft: white.clone(), open, shut, how: '', at: null, goal: null, half: W / mid, mid };
  }
  function tint(S) { const off = S.shut.visible; S.white.copy(S.soft); if (off) S.white.set(GREY).multiplyScalar(1.25); if (MARKS[S.how]) S.col.set(MARKS[S.how]); else if (off) S.col.set(GREY); else S.col.copy(S.own); }
  const way = new THREE.Vector3(), signs = {
    group, all, word: (id) => wordOf(ROOMS[id]), get show() { return u.uShow.value; },
    mark(id, how) { all[id].how = how; tint(all[id]); },
    shut(id, is) { const S = all[id]; S.shut.visible = is; S.open.visible = !is; tint(S); },
    update(cam, dt, seconds, { shown = true, scale = u.uScale.value } = {}) {
      u.uScale.value = scale; u.uTime.value = seconds; u.uShow.value += ((shown ? 1 : 0) - u.uShow.value) * (1 - Math.exp(-dt * 7)); group.visible = u.uShow.value > 0.02; if (!group.visible) { last = null; return; }
      way.setFromMatrixColumn(cam.matrixWorld, 2); const yaw = Math.atan2(way.x, way.z), pitch = Math.asin(Math.min(1, way.y));
      if (!last || Math.abs(Math.sin((yaw - last.yaw) / 2)) > 0.025 || Math.abs(pitch - last.pitch) > 0.03) { const goals = placeSigns(yaw, pitch), first = !last; last = { yaw, pitch }; for (const [id, S] of Object.entries(all)) { S.goal = goals[id]; if (first) { S.at = goals[id].at; S.sign.position.set(goals[id].sign[0], 0, goals[id].sign[1]); } } }
      const k = 1 - Math.exp(-dt * 7); for (const S of Object.values(all)) { const to = S.goal.at + yaw - last.yaw, d = Math.atan2(Math.sin(to - S.at), Math.cos(to - S.at)); /* between two looks they turn along */ S.at += d * k; S.name.rotation.y = S.at; S.sign.position.x += (S.goal.sign[0] - S.sign.position.x) * k; S.sign.position.z += (S.goal.sign[1] - S.sign.position.z) * k; S.sign.rotation.y = yaw; S.card.rotation.x = -pitch * 0.75; }
    },
    corners(id) { const S = all[id], word = [], pane = []; for (let k = -2; k <= 2; k++) for (const e of [-1, 1]) { const a = S.at + k / 2 * S.half, r = S.mid + e * HALF; word.push(new THREE.Vector3(S.R.x + Math.sin(a) * r, UP, S.R.z + Math.cos(a) * r)); } S.sign.updateMatrixWorld(true); for (const x of [-1, 1]) for (const y of [-1, 1]) pane.push(new THREE.Vector3(x * SIGN.half, y * SIGN.half, 0).applyMatrix4(S.card.matrixWorld)); return [word, pane]; },
  };
  return signs;
}
