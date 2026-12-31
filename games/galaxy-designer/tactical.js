// The galaxy as a tactical map (games/galaxy-designer.html, docs/galaxy-designer.md, "Tactical"): slabs of black glass with borders of light.
// What belongs to which sector comes from games/lms/galaxy-sectors.js; this draws it, over the sky and the floor of Neon (deep.js).
//
//   const war = createTactical()
//     war.root                       lies in the plane of the galaxy
//     war.show(gal, shape, area)     the galaxy as it stands; area: the region that is looked at from near, or null
//     war.whole   war.area           their maps (galaxy-sectors.js)
//     war.grid                       false: without the fine borders between the systems
//     war.plots                      how many dots the fine borders between the systems' own grounds have, on the map that is shown
//     war.light(i)                   the sector in hand glows: a place in the list of the map that is shown, or -1
//     war.draw(t, gap, now, px)      before every picture; from one map to the other it fades by itself. px: pixels for a css pixel
//     war.dispose()
//
// A map is one small picture with a dot for each piece of it. The graphics card looks up which sector a point is in and how far its border
// is, so a border is sharp from any height, and a change of the galaxy costs one picture of a kilobyte.
import * as THREE from 'three';
import { TEAMS } from '../lms/rules.js';
import { areaMap, plotLines, sectorAt, wholeMap } from '../lms/galaxy-sectors.js';
import { UNIT } from './scene.js';

const LAYERS = 9, INKS = 20, /* sectors at most: the 17 regions */ rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const CORE_COLOUR = '#ffb36b', FAIR_COLOUR = '#a9c6ff'; // a fair is no team's
export const coloursOf = (o) => (o.kind === 'core' ? [CORE_COLOUR, CORE_COLOUR] : o.kind === 'fair' ? [FAIR_COLOUR, FAIR_COLOUR] : o.kind === 'front' ? [TEAMS[o.k].color, TEAMS[(o.k + 1) % 4].color] : [TEAMS[o.k].color, TEAMS[o.k].color]); // a battle zone has the colours of both

const VERT = `attribute float aLayer; uniform vec2 uMid; uniform float uReach, uHigh; varying vec2 vP; varying float vL; void main() { vP = position.xy * uReach; vL = aLayer; gl_Position = projectionMatrix * modelViewMatrix * vec4((uMid.x + vP.x) * ${UNIT}.0, -uHigh * (1.0 - aLayer), (uMid.y + vP.y) * ${UNIT}.0, 1.0); }`;
const FRAG = `uniform sampler2D uCells, uInk; uniform vec2 uGrid; uniform float uStep, uShow, uTime, uHot, uCalm; varying vec2 vP; varying float vL;
  float who(float r, float s) { if (r < 0.0) { r = 0.0; s += uGrid.y * 0.5; } if (r > uGrid.x - 0.5) return -1.0; return floor(texelFetch(uCells, ivec2(int(mod(s + 0.5, uGrid.y)), int(r + 0.5)), 0).r * 255.0 + 0.5) - 1.0; }
  float peg(vec2 g, float r, float f) { return (1.0 - smoothstep(r - f * 0.5, r + f, length(fract(g) - 0.5))) * (1.0 - smoothstep(0.22, 0.5, f)); }
  void main() { float r = length(vP), px = fwidth(vP.x) + fwidth(vP.y), a = atan(vP.y, vP.x) / 6.2831853; a = (a - floor(a)) * uGrid.y; float i = floor(r / uStep), s = min(floor(a), uGrid.y - 1.0); if (i > uGrid.x) discard;
    float me = who(i, s), arc = r * 6.2831853 / uGrid.y, d = 9.0, near = -1.0; // how far the next border is, and whose it is
    float to[4]; to[0] = r - i * uStep; to[1] = (i + 1.0) * uStep - r; to[2] = (a - s) * arc; to[3] = (s + 1.0 - a) * arc; float by[4]; by[0] = who(i - 1.0, s); by[1] = who(i + 1.0, s); by[2] = who(i, s - 1.0); by[3] = who(i, s + 1.0);
    for (int k = 0; k < 4; k++) if (by[k] != me && to[k] < d) { d = to[k]; near = by[k]; }
    for (int k = 0; k < 4; k++) { float u = k < 2 ? -1.0 : 1.0, v = k % 2 == 0 ? -1.0 : 1.0, w = who(i + u, s + v); if (w == me) continue; float e = length(vec2(k < 2 ? to[0] : to[1], v < 0.0 ? to[2] : to[3])); if (e < d) { d = e; near = w; } }
    bool out0 = me < -0.5; float id = out0 ? near : me; if (id < -0.5) discard; bool two; vec3 A = texelFetch(uInk, ivec2(int(id + 0.5), 0), 0).rgb, B = texelFetch(uInk, ivec2(int(id + 0.5), 1), 0).rgb; two = distance(A, B) > 0.02; float hot = abs(id - uHot) < 0.5 ? 1.0 : 0.0, wide = max(uStep * 0.055, px * 0.75), stripe = smoothstep(0.42, 0.58, abs(fract((vP.x + vP.y) / uStep * 0.42) - 0.5) * 2.0); vec3 c = two ? mix(A, B, stripe) : A, hard = mix(c, vec3(1.0), 0.35 + 0.35 * hot);
    float soft = clamp(1.0 - d / (uStep * 0.98), 0.0, 1.0), line = 1.0 - smoothstep(wide * 0.75, wide * 0.75 + px, d);
    if (out0) { if (vL < 0.99) discard; float g = soft * soft * soft * (0.30 + 0.35 * hot); gl_FragColor = vec4(c * g * uShow, 0.0); return; }
    if (vL < 0.99) { float w = (1.0 - smoothstep(wide * 1.1, wide * 1.1 + px, d)) * uShow; if (w < 0.01) discard; float k = 0.10 + 0.34 * vL * vL; gl_FragColor = vec4(c * k * w, w * 0.85); return; } // the sides of the slab, one layer over the other
    vec2 g = vP / uStep * 2.4; float f = px / uStep * 1.7, dots = peg(g, 0.13, f), run = pow(0.5 + 0.5 * sin(r / uStep * 0.55 - uTime * 0.9), 24.0); vec3 glass = vec3(0.016, 0.024, 0.05) + c * (0.085 + 0.13 * hot + (two ? 0.05 * stripe : 0.0)) + c * dots * (0.24 + 0.5 * run + 0.3 * hot) * uCalm + c * soft * soft * (0.24 + 0.2 * hot);
    float cover = 0.80; vec3 col = mix(glass, hard, line); gl_FragColor = vec4(min(col, 1.0) * uShow, mix(cover, 1.0, line) * uShow); }`;

export function createTactical() {
  const root = new THREE.Group(), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aLayer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); g.instanceCount = LAYERS;
  const board = (order) => {
    const cells = new THREE.DataTexture(new Uint8Array(4), 1, 1), ink = new THREE.DataTexture(new Uint8Array(INKS * 2 * 4).fill(255), INKS, 2); ink.needsUpdate = true;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uCells: { value: cells }, uInk: { value: ink }, uGrid: { value: new THREE.Vector2(1, 1) }, uMid: { value: new THREE.Vector2() }, uStep: { value: 1 }, uReach: { value: 1 }, uHigh: { value: 0.1 }, uShow: { value: 0 }, uTime: { value: 0 }, uHot: { value: -1 }, uCalm: { value: 1 } } }));
    m.frustumCulled = false; m.renderOrder = order; m.visible = false; root.add(m); return m;
  };
  // the fine borders between the systems: dots, as large on every screen; from high up they run together into fine lines
  const fine = (order) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uShow: { value: 0 }, uSize: { value: 2 } },
    vertexShader: 'attribute vec3 aInk; varying vec3 vI; uniform float uSize; void main() { vI = aInk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uSize; }', fragmentShader: 'varying vec3 vI; uniform float uShow; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vI, uShow * (1.0 - smoothstep(0.3, 0.5, d))); }' })); p.frustumCulled = false; p.renderOrder = order; p.visible = false; root.add(p); return p; };
  const big = board(-1.6), small = board(-1.5), bigFine = fine(-1.45), smallFine = fine(-1.4);
  function dot(p, map, gal, gap) { const at = plotLines(map, gal, gap), n = at.length / 2, pos = new Float32Array(n * 3), ink = new Float32Array(n * 3), of = map.sectors.map((o) => { const c = coloursOf(o).map(rgb); return [0, 1, 2].map((i) => (c[0][i] + c[1][i]) / 510 * 0.6 + 0.4); }); for (let i = 0; i < n; i++) { const x = at[i * 2], y = at[i * 2 + 1]; pos.set([x * UNIT, 0, y * UNIT], i * 3); ink.set(of[sectorAt(map, [x, y])], i * 3); } p.geometry.dispose(); p.geometry = new THREE.BufferGeometry(); p.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); p.geometry.setAttribute('aInk', new THREE.BufferAttribute(ink, 3)); }
  function lay(mesh, map) {
    const U = mesh.material.uniforms, n = map.rings * map.spokes; let t = U.uCells.value; if (t.image.width !== map.spokes || t.image.height !== map.rings) { t.dispose(); t = U.uCells.value = new THREE.DataTexture(new Uint8Array(n * 4), map.spokes, map.rings); }
    for (let i = 0; i < n; i++) t.image.data[i * 4] = map.cells[i] + 1; t.needsUpdate = true; map.sectors.forEach((o, i) => coloursOf(o).forEach((c, k) => U.uInk.value.image.data.set([...rgb(c), 255], (k * INKS + i) * 4))); U.uInk.value.needsUpdate = true;
    U.uGrid.value.set(map.rings, map.spokes); U.uMid.value.set(...map.mid); U.uStep.value = map.step; U.uReach.value = (map.rings + 1) * map.step; U.uHigh.value = map.step * UNIT * 1.0;
  }
  const war = {
    root, whole: null, area: null, near: null, grid: true, get shown() { return small.material.uniforms.uShow.value; }, // how far it has faded to the near map
    show(gal, shape, area = null) { war.whole = wholeMap(gal, shape); lay(big, war.whole); dot(bigFine, war.whole, gal, 0.0055); war.near = area; if (area) { war.area = areaMap(gal, shape, area); lay(small, war.area); dot(smallFine, war.area, gal, war.area.step * 0.17); } else war.area = null; },
    light(i) { big.material.uniforms.uHot.value = war.near ? -1 : i; small.material.uniforms.uHot.value = war.near ? i : -1; },
    get plots() { return (war.near ? smallFine : bigFine).geometry.getAttribute('position')?.count ?? 0; },
    draw(t, gap = 16, now = false, px = 1) {
      const k = now ? 1 : 1 - Math.exp(-Math.min(100, gap) / 1000 * 6); for (const [m, to] of [[big, war.near ? 0 : 1], [small, war.near ? 1 : 0]]) { const U = m.material.uniforms; U.uShow.value += (to - U.uShow.value) * k; if (Math.abs(to - U.uShow.value) < 0.004) U.uShow.value = to; U.uTime.value = t; m.visible = U.uShow.value > 0.004; }
      for (const [p, m, k] of [[bigFine, big, 0.55], [smallFine, small, 0.8]]) { const U = p.material.uniforms; U.uShow.value = m.material.uniforms.uShow.value * k; U.uSize.value = Math.max(2, 1.9 * px); p.visible = war.grid && U.uShow.value > 0.02; } },
    dispose() { g.dispose(); for (const p of [bigFine, smallFine]) { p.geometry.dispose(); p.material.dispose(); } for (const m of [big, small]) { m.material.uniforms.uCells.value.dispose(); m.material.uniforms.uInk.value.dispose(); m.material.dispose(); } },
  };
  return war;
}
