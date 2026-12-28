// mock-up: room names as light. kind a: holo sign over the room, b: written in the deck round the room, c: only a sign of dots, the name for the lit one
import * as THREE from 'three';
import { ROOMS } from './rooms.js';
const F = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', V: '10001 10001 10001 10001 10001 01010 00100', Y: '10001 10001 01010 00100 00100 00100 00100', ' ': '00 00 00 00 00 00 00' };
export function dotsOf(text) { const p = []; let x = 0; for (const ch of text.toUpperCase()) { const rows = F[ch].split(' '); rows.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') p.push([x + i, 6 - j]); })); x += rows[0].length + 1; } const w = x - 2; return { p: p.map(([a, b]) => [a - w / 2, b]), w }; }
const mat = (px, size, depth = false) => new THREE.ShaderMaterial({ uniforms: { uS: { value: size }, uPx: px, uT: { value: 0 } }, vertexShader: `attribute vec4 aCol; uniform float uS, uPx, uT; varying vec3 c; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix*m; gl_PointSize = max(uS*uPx/-m.z, 1.5); c = aCol.rgb*(0.92+0.08*sin(uT*3.+position.y*4.+aCol.a*6.)); }`, fragmentShader: 'varying vec3 c; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; gl_FragColor=vec4(c*(1.-d*d*.7),1.); }', transparent: true, depthWrite: false, depthTest: depth, blending: THREE.AdditiveBlending });
const cloud = (list, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((q) => q.slice(0, 3)), 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap(([, , , k, c]) => [c.r * k, c.g * k, c.b * k, Math.random()]), 4)); const o = new THREE.Points(g, m); o.renderOrder = 20; o.frustumCulled = false; return o; };
const TAU = Math.PI * 2;
const glass = (col, top, foot) => new THREE.ShaderMaterial({ uniforms: { c: { value: col }, a: { value: top }, b: { value: foot } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; uniform float a, b; varying vec2 u; void main(){ float k=a+(b-a)*pow(1.-u.y,2.5)+0.035*smoothstep(.06,.0,abs(u.x*.6+u.y-.95)); gl_FragColor=vec4(c*k,0.28);}', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
// what a name keeps clear of, on the deck (x, z): rooms with their far walls' shadow, the corridor, the ways, the lamps, the edge
const LAMPS = Array.from({ length: 10 }, (_, k) => { const a = (k + 0.5) / 10 * TAU; return [Math.cos(a) * 26.7, Math.sin(a) * 26.7]; });
const inPoly = (L, x, z) => { let on = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) on = !on; return on; };
const inRoom = (R, x, z) => { const c = Math.cos(R.ang), q = Math.sin(R.ang), dx = x - R.x, dz = z - R.z, k = 1 + 0.45 / R.reach, a = (dx * c + dz * q) / k, b = (-dx * q + dz * c) / k; return Math.hypot(a, b) < 10 && inPoly(R.line, a, b); };
function wrong(x, z, tx, tz, tan) { const r = Math.hypot(x, z); if (r > 31 || r < 10.25) return true;
  for (const R of Object.values(ROOMS)) { for (let t = 0, far = R.high / tan; t <= far; t += 0.7) if (inRoom(R, x + tx * t, z + tz * t)) return true; }
  for (let t = 0; t <= 1.15 / tan; t += 0.6) if (Math.hypot(x + tx * t, z + tz * t) < 10.1) return true; return false; }
const SHAPES = { // dots about 0,0, radius 1
  bridge: (add) => { for (let k = 0; k < 4; k++) for (let i = 2; i < 13; i++) { const t = i / 12, a = k * TAU / 4 + t * 2.6; add(Math.cos(a) * t, Math.sin(a) * t); } add(0, 0); },
  hangar: (add) => { for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) { const y = 1 - j / 4, x = i / 4; if (Math.abs(x) <= (1 - y) / 2 && !(y < -0.35 && Math.abs(x) < (-0.35 - y) * 0.9)) add(x, y); } },
  refinery: (add) => { for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, r = 0.62; let x = Math.cos(a) * r, y = Math.sin(a) * r - 0.3; if (y > 0) { x *= 1 - y / 0.5; y *= 3.6; } add(x, y); } add(0, -0.3); add(-0.2, -0.45); add(0.2, -0.45); add(0, -0.62); },
  engine: (add) => { for (let q = 0; q < 3; q++) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.cos(a), y = Math.sin(a) * 0.36, r = q * TAU / 6; add(x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)); } add(0, 0); },
  observ: (add) => { for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, r = 0.36 / Math.max(0.36, Math.abs(Math.cos(a) * Math.sin(a)) ** 0.5 * 1.1 + 0.36 * 0.6); add(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); } add(0, 0); },
};
export function createSigns({ scene, kind, lit = null }) {
  const px = { value: 700 }, all = [], ink = new THREE.Color('#eaf4ff'), group = new THREE.Group(); scene.add(group);
  for (const [id, R] of Object.entries(ROOMS)) {
    const T = dotsOf(id === 'engine' ? 'Engine' : R.title), col = new THREE.Color(R.paint.light), white = col.clone().lerp(ink, 0.55), g = new THREE.Group(); g.userData = { R };
    if (kind === 'a') {
      const s = 0.2, w = T.w * s / 2 + 0.9, list = T.p.map(([x, y]) => [x * s, y * s, 0, 0.95, white]);
      const top = 6 * s + 0.75, low = -0.7; // the pane: a faint field of dots, brighter towards its foot, corners of light
      for (let x = -w; x <= w + 0.01; x += 0.2) { list.push([x, low, 0, 0.55, col]); }
      for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { list.push([q * (w - k * 0.2), top, 0, 0.6, col], [q * w, top - k * 0.2, 0, 0.6, col]); }
      g.add(cloud(list, mat(px, 0.21)));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, top - low), new THREE.ShaderMaterial({ uniforms: { c: { value: col } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ float k=0.015+0.09*pow(1.-u.y,2.5); gl_FragColor=vec4(c*k,0.3);}', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); pane.position.y = (top + low) / 2; pane.renderOrder = 19; g.add(pane);
      const beam = []; for (let k = 0; k < 14; k++) beam.push([0, low - 0.25 - k * 0.2, 0, 0.5 * (1 - k / 14), col]); g.add(cloud(beam, mat(px, 0.16)));
    } else if (kind === 'b' || kind === 'd' || kind === 'e' || kind === 'f' || kind === 'g') {
      const s = 0.215, r = R.line.length < 20 ? 8.95 : R.reach + 0.8, mid = r + 3 * s, list = [], sign = kind === 'd' ? 2.5 : 0, gap = sign ? 0.8 : 0, W = T.w * s + sign + gap, x0 = -W / 2 + sign + gap + T.w * s / 2;
      const put = (x, y, k, c) => { if (kind === 'g') return void list.push([x, -0.34, -y, k, c]); const a = x / mid, rr = mid - y; list.push([Math.sin(a) * rr, -0.34, Math.cos(a) * rr, k, c]); };
      for (const [x, y] of T.p) put(x0 + x * s, (y - 3) * s, 0.95, white);
      const icon = (cx, cy, q, ring) => { SHAPES[id]((x, y) => put(cx + x * q, cy + y * q, 0.95, white)); for (let k = 0; k < 34; k++) { const a = k / 34 * TAU; put(cx + Math.cos(a) * ring, cy + Math.sin(a) * ring, 0.6, col); } };
      if (kind === 'd') icon(-W / 2 + sign / 2, 0, 0.88, 1.32);
      for (const q of [-1, 1]) for (let k = 0; k < 7; k++) put(q * (W / 2 + 0.55 + k * 0.28), 0, 0.8 * (1 - k / 9), col);
      g.userData.spots = list.filter((_, k) => k % 3 === 0).map(([x, , z]) => [x, z]);
      if (kind === 'f' || kind === 'g') { // a sign on glass, upright over a small lamp in the deck
        const o = new THREE.Group(), h = [], n = 1.42, foot = []; SHAPES[id]((x, y) => h.push([x * 0.98, y * 0.98 + 0.05, 0, 1, white])); for (let x = -n; x <= n + 0.01; x += 2 * n / 14) h.push([x, -n, 0, 0.75, col]); for (const a of [-1, 1]) for (let k = 0; k < 4; k++) h.push([a * (n - k * 0.2), n, 0, 0.7, col], [a * n, n - k * 0.2, 0, 0.7, col]);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(2 * n, 2 * n), glass(col, 0.05, 0.3)); pane.renderOrder = 19; const card = new THREE.Group(); card.add(pane, cloud(h, mat(px, 0.23))); card.position.y = 2.35; o.add(card);
        for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; foot.push([Math.cos(a) * 0.55, -0.34, Math.sin(a) * 0.55, 0.55, col]); } for (const x of [-1, 0, 1]) for (let k = 0; k < 9; k++) { const t = k / 9; foot.push([x * (0.4 + 0.75 * t), -0.3 + t * 1.25, 0, 0.16 + 0.3 * (1 - t), col]); } o.add(cloud(foot, mat(px, 0.17)));
        o.position.set(Math.cos(R.ang) * 5.3, 0, Math.sin(R.ang) * 5.3); o.userData.card = card; group.add(o); (group.userData.stand ??= []).push(o); }
      if (kind === 'e') { const h = []; SHAPES[id]((x, y) => h.push([x * 1.05, 0, -y * 1.05, 0.95, white])); for (let k = 0; k < 38; k++) { const a = k / 38 * TAU; h.push([Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55, 0.6, col]); } const o = cloud(h, mat(px, 0.25)); o.position.set(Math.cos(R.ang) * 5.6, -0.34, Math.sin(R.ang) * 5.6); o.userData.flat = true; group.add(o); (group.userData.flat ??= []).push(o); }
      g.add(cloud(list, mat(px, 0.25)));
    } else {
      const s = 1.35, list = []; SHAPES[id]((x, y) => list.push([x * s, y * s, 0, 0.95, white])); for (let k = 0; k < 44; k++) { const a = k / 44 * TAU; list.push([Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0, 0.4, col]); }
      if (lit === id) { const q = 0.2; for (const [x, y] of T.p) list.push([x * q, y * q + 2.6, 0, 0.95, white]); }
      g.add(cloud(list, mat(px, 0.24))); const beam = []; for (let k = 0; k < 10; k++) beam.push([0, -2.3 - k * 0.2, 0, 0.5 * (1 - k / 10), col]); g.add(cloud(beam, mat(px, 0.16)));
    }
    group.add(g); all.push(g);
  }
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), way = new THREE.Vector3();
  let was = null; function place(yaw, pitch) { if (was !== null && Math.abs(was - yaw) < 0.02) return; was = yaw; const tx = Math.sin(yaw), tz = Math.cos(yaw), tan = Math.tan(pitch), taken = []; api.bad = {};
    for (const g of all) { const { R, spots } = g.userData; let best = null;
      if (kind === 'g') { const c = Math.cos(R.ang), q = Math.sin(R.ang), way = Math.max(...R.line.map(([a, b]) => (a * c - b * q) * tx + (a * q + b * c) * tz)) + 1.35; for (let n = 0; n <= 24; n++) { const sx = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.25, off = [tx * way + tz * sx, tz * way - tx * sx], pts = spots.map(([x, z]) => [R.x + off[0] + x * tz + z * tx, R.z + off[1] - x * tx + z * tz]); let bad = 0; for (const [x, z] of pts) if (wrong(x, z, tx, tz, tan) || taken.some(([u, w]) => Math.hypot(u - x, w - z) < 0.9)) bad++; if (!best || bad < best.bad) best = { bad, a: yaw, pts, da: sx, off }; if (!bad) break; } g.userData.at = yaw; g.userData.off = best.off; taken.push(...best.pts); api.bad[R.title] = [best.bad, best.da]; continue; }
      for (let n = 0; n <= (kind === 'f' ? 12 : 60); n++) { const da = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.05, a = yaw + da, c = Math.cos(a), q = Math.sin(a); let bad = 0; const pts = spots.map(([x, z]) => [R.x + x * c + z * q, R.z - x * q + z * c]); for (const [x, z] of pts) if (wrong(x, z, tx, tz, tan) || taken.some(([u, w]) => Math.hypot(u - x, w - z) < 0.9)) bad++; if (!best || bad < best.bad) best = { bad, a, pts, da }; if (!bad) break; } g.userData.at = best.a; taken.push(...best.pts); api.bad[R.title] = [best.bad, +best.da.toFixed(2)]; } }
  const api = { group, update(cam, t, size) { px.value = size; way.setFromMatrixColumn(cam.matrixWorld, 2); const yaw = Math.atan2(way.x, way.z), pitch = Math.asin(way.y);
    if (group.visible && all[0].userData.spots) place(yaw, pitch); for (const o of group.userData.flat ?? []) o.rotation.y = yaw; for (const o of group.userData.stand ?? []) { o.rotation.y = yaw; o.userData.card.rotation.x = -pitch * 0.75; }
    for (const g of all) { const R = g.userData.R; if (g.userData.spots) { const m = g.userData.off ?? [0, 0]; g.position.set(R.x + m[0], 0, R.z + m[1]); g.rotation.set(0, g.userData.at ?? yaw, 0); } else { g.position.set(R.x, R.high + (kind === 'a' ? 2.8 : 4.4), R.z); g.position.x -= Math.sin(yaw) * (kind === 'a' ? 3 : 1.5); g.position.z -= Math.cos(yaw) * (kind === 'a' ? 3 : 1.5); e.set(-pitch * 0.8, yaw, 0); g.rotation.copy(e); } g.children.forEach((o) => o.material.uniforms.uT && (o.material.uniforms.uT.value = t)); } } };
  return api;
}
