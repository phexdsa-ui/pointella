// Last Man Standing: suns, planets, moons, the belts' rocks and the comet's core on the map's GPU canvas (gl-dots.js), as the real
// things built out of dots (src/engine/worlds.js; docs/lms/star-system.md, "How it looks"). stars.js and view.js say what is where.
//
//   const p = worldPainter(gl, { dots })    dots: false: the Galaxy designer's two looks instead (the galaxy map, docs/lms/galaxy.md "Neon and Realistic"): p.neon = 1
//                                 black glass with lines of light, 0 the real thing; it has ways and no rocks. Its shaders are made in the background: p.ready() says when they are there (till then: the plain dots)
//   p.load(worlds, rocks, W, H, now, ways, aside)      this frame's: { x, y, r (device px), kind, seed, ring, col, lx, ly } and { x, y, r, seed, a, b, n, lx, ly }, n: what it is (BELT_LOOK's n: 0 stone, 1 ice, 2 iron, 3 crystal, 4 ember, 5 a wreck);
//                                 lx, ly: the way to their light on the screen; now: ms, to see how fast the frames come
//                                 ways: { x, y, r, ky, kind, k, seed, col }: what lies round a star, flattened by ky: 0 a planet's way, 1 a belt's haze, 2 the star's
//                                 light on the dust; k: how strong. aside: a small picture of its own, it doesn't count for the budget
//   p.drawWorlds(from, to), p.drawRocks(from, to), p.drawWays(from, to)
//   p.budget, p.scale, p.pixels   how many pixels the worlds may cost, how finely they are drawn now (1: all of them), what they asked for
//
// A world is worked out for every pixel it covers, which costs a phone's graphics chip the more, the closer you are. So all of them
// together get a budget: over it they are drawn once on a smaller sheet and that is laid over the map. Slow frames lower the budget, and
// if that doesn't help, the worlds were not the reason and it goes up again.
import { DOTS, LIGHTS, NOISE, reachOf, worldLight } from '../../src/engine/worlds.js';

export const BUDGET = Object.freeze({ most: 900000, least: 120000, slow: 1000 / 40 });
const HEAD = `#version 300 es
precision highp float; precision highp int;
`, FRAG = `${HEAD}#define varying in
#define gl_FragColor colourOut
out vec4 colourOut;
`;
// seen from above, a little from the front: so a planet's bands and rings show, and its pole is not in the middle
const LEAN = 0.4, EYE = `const vec3 RIGHT = vec3(1.0, 0.0, 0.0), UP = vec3(0.0, ${Math.cos(LEAN).toFixed(5)}, ${(-Math.sin(LEAN)).toFixed(5)}), EYE = vec3(0.0, ${Math.sin(LEAN).toFixed(5)}, ${Math.cos(LEAN).toFixed(5)});
vec3 light(vec2 l) { return normalize(RIGHT * l.x * 0.85 - UP * l.y * 0.85 + EYE * 0.45); }`;
const WORLD_VS = `${HEAD}${EYE}
in vec2 corner; in vec4 place, body, tint; uniform vec2 size;   // place: x, y, radius, how far its square reaches; body: kind, seed, ring, -; tint: colour, how lit
in vec2 to; out vec2 vQ; out vec3 vR, vU, vF, vL, vC; out vec4 vB, vA;
void main() { vQ = corner * place.w; vec2 p = place.xy + vec2(vQ.x, -vQ.y) * place.z; gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  vR = RIGHT; vU = UP; vF = EYE; vL = light(to); vC = tint.rgb; vB = vec4(place.z, body.xyz); vA = vec4(tint.a, place.w, 0.35, 0.0); }`;
// A rock: a ball with a lumpy edge, broken faces and dots all over it; of crystal a bunch of splinters, a wreck a piece of hull. A belt shows hundreds, many over each other, so what is costly in them,
// the broken faces, is worked out once for LOOKS rocks into the cells of one picture (`faces`): their slopes and how light they are
export const LOOKS = 24; const COLS = 6, ROWS = LOOKS / COLS, CELL = 256;
const FACE_VS = `${HEAD}in vec2 corner; out vec2 uv; void main() { uv = corner * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }`;
const FACE_FS = `${FRAG}${NOISE} in vec2 uv;
void main() { vec2 g = uv * vec2(${COLS}.0, ${ROWS}.0), q = (fract(g) - 0.5) * 2.16; float s = floor(g.x) + floor(g.y) * ${COLS}.0 + 1.0; q /= max(1.0, length(q)); vec3 o = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))) * 2.3 + s * 5.17;
  // the nearest of the points strewn in it gives each spot its slope; between two of them is a crack
  vec3 cell = floor(o), f = o - cell, face = vec3(0.0); float near = 9.0, next = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) { vec3 b = vec3(x, y, k), h = vec3(hash(cell + b), hash(cell + b + 17.0), hash(cell + b + 31.0)), v = b + h - f; float m = dot(v, v); if (m < near) { next = near; near = m; face = h - 0.5; } else next = min(next, m); }
  float rough = noise(o * 4.0); colourOut = vec4(clamp((face * 1.15 + (rough - 0.5) * 0.35) / 3.0 + 0.5, 0.0, 1.0), (0.72 + 0.28 * smoothstep(0.0, 0.10, sqrt(next) - sqrt(near))) * (0.8 + 0.4 * rough) / 1.2); }`;
const ROCK_VS = `${HEAD}
in vec2 corner; in vec4 place, tint, spot; uniform vec2 size; uniform float uTime;   // place: x, y, radius, which look; tint: colour, what it is; spot: its second colour, how it is turned
in vec2 to; out vec2 vQ; out vec3 vL, vC, vS; flat out vec2 vK;
void main() { vec2 q = corner * 1.25; vec2 p = place.xy + vec2(q.x, -q.y) * place.z; gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  float a = spot.a * 6.2832 + uTime * 0.04 * (fract(spot.a * 7.0) - 0.5), c = cos(a), s = sin(a); vQ = vec2(q.x * c + q.y * s, q.y * c - q.x * s); vec2 l = vec2(to.x, -to.y) * 0.85; vL = normalize(vec3(l.x * c + l.y * s, l.y * c - l.x * s, 0.45)); vC = tint.rgb; vS = spot.rgb; vK = vec2(place.w, tint.a); }`;
const ROCK_FS = `${FRAG}
${NOISE}${DOTS} uniform float uTime; uniform sampler2D faces; in vec2 vQ; in vec3 vL, vC, vS; flat in vec2 vK;
float some(float n) { return fract(sin(vK.x * 91.7 + n * 47.3) * 4373.5); }
void main() { float s = vK.x * 2.39996, a = atan(vQ.y, vQ.x), l = length(vQ), e, w = fwidth(l) * 0.8, wing = 0.0, tone = 0.5, far = 0.5; vec2 lie = vec2(1.0, 0.0); bool crystal = vK.y > 2.5 && vK.y < 3.5, hull = vK.y > 4.5; vec2 box = vec2(1.12, 0.5 + 0.38 * some(1.0));
  if (crystal) {   // splinters out of one middle, the last ones on top: straight, then to a point
    float D = -1.0; e = 1.2; for (float k = 0.0; k < 9.0; k++) { float t = (k * 0.382 + some(k + 5.0) * 0.12) * 6.2832, L = mix(1.18, 0.62, k / 8.0) * (0.85 + 0.15 * some(k + 20.0)), h = 0.17 + 0.13 * some(k + 40.0); vec2 r = vec2(cos(t), sin(t)); float u = dot(vQ, r), v = dot(vQ, vec2(-r.y, r.x)), d = min(u + h * 0.6, min(h - abs(v), (L - u) * 0.55 - abs(v))); if (d > 0.0) { wing = v / h; lie = r; tone = some(k + 60.0); far = u / L; } D = max(D, d); }
    e = l + D; w = max(fwidth(D), 0.002); }
  else if (hull) { vec2 b = box; if (vQ.x * vQ.y > 0.0) b.y *= 0.62 + 0.38 * step(0.5, some(3.0)); b.x -= 0.16 * floor(noise(vec3(floor(vQ.y * 6.0), s, 1.0)) * 3.0) * 0.5; e = min(b.x / max(0.001, abs(cos(a))), b.y / max(0.001, abs(sin(a)))); w = max(w, 0.01); }   // broken off at its ends
  else e = 0.86 + 0.15 * sin(a * 2.0 + s) + 0.07 * sin(a * 3.0 - s * 2.3) + 0.045 * sin(a * 5.0 + s * 4.1) + 0.03 * sin(a * 9.0 - s * 7.0);
  vec2 q = vQ / e, at = (vec2(mod(vK.x, ${COLS}.0), floor(vK.x / ${COLS}.0)) + 0.5 + clamp(q, -1.0, 1.0) / 2.16) / vec2(${COLS}.0, ${ROWS}.0); vec4 made = texture(faces, at); if (l > e + w) discard;
  float z = sqrt(max(0.0, 1.0 - dot(q, q))); vec3 N = vec3(q, z), n = normalize(N + (made.xyz - 0.5) * 3.0);
  if (crystal) n = normalize(vec3(vec2(-lie.y, lie.x) * (abs(wing) < 0.3 ? 0.15 : sign(wing)) * 1.1 + lie * 0.25, 0.75));   // three faces along each
  if (hull) n = normalize(vec3(vQ * 0.25 + (made.xy - 0.5) * 0.5, 0.8));
  float day = smoothstep(-0.1, 0.95, dot(n, vL)), edge = pow(1.0 - z, 2.5), shine = pow(max(0.0, dot(n, normalize(vL + vec3(0.0, 0.0, 1.0)))), 24.0); vec3 c = mix(vC, vS, smoothstep(0.45, 0.7, noise(N * 2.0 + s + 3.0))) * made.a * 1.2;
  float d = grid(N, 26.0, 0.34, w, z).x; vec3 k = c * (0.55 + 0.75 * d) * (0.16 + 1.05 * day) + c * edge * 0.18;
  if (vK.y > 0.5 && vK.y < 1.5) k = k * 0.8 + vC * edge * 0.5 + shine * 0.35;
  else if (vK.y > 1.5 && vK.y < 2.5) k = k * 0.95 + vec3(0.85, 0.92, 1.0) * shine * 0.6;                                   // iron
  else if (crystal) k = mix(vC, vS, clamp(tone * 0.7 + far * 0.45 - 0.1, 0.0, 1.0)) * (0.12 + 0.75 * day + 0.12 * d) * (0.45 + 0.65 * smoothstep(-0.1, 0.7, far)) + vS * smoothstep(0.07, 0.0, abs(abs(wing) - 0.3)) * 0.18 + shine * 0.4;   // light goes through it, its ridges shine
  else if (vK.y > 3.5 && !hull) { float crack = abs(sin(N.x * 5.0 + s) + sin(N.y * 6.0 - s) + sin(N.z * 5.5 + s * 2.0)); k = k * 0.75 + mix(vec3(1.0, 0.75, 0.3), vS, smoothstep(0.0, 0.3, crack)) * (1.0 - smoothstep(0.08, 0.5, crack)) * (0.95 + 0.25 * sin(uTime * 1.3 + s)); }   // embers glow in its cracks, also at night
  else if (hull) { vec2 g = vQ * vec2(3.0, 4.0) + s, u = abs(fract(g) - 0.5); float seam = smoothstep(0.5, 0.42, max(u.x, u.y)), lamp = step(0.94, fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 437.5)) * smoothstep(0.3, 0.1, length(fract(g) - 0.5));
    k = mix(vC, vS * 0.6, step(0.9, hash(vec3(floor(g), s)))) * (0.45 + 0.6 * some(9.0)) * (0.75 + 0.4 * hash(vec3(floor(g), s + 4.0))) * (0.45 + 0.55 * seam) * (0.55 + 0.45 * d) * (0.2 + 0.95 * day) + shine * 0.25 + vS * lamp * (0.6 + 0.4 * sin(uTime * 2.0 + s)); }   // plates, some lamps still burn
  float cover = 1.0 - smoothstep(e - w, e + w, l); colourOut = vec4(min(k, 1.0) * cover, cover); }`;
// what lies round a star: bands round it, not squares, so that a wide way costs only its line
const BAND = 72, WAY_VS = `${HEAD}
in vec2 corner; in vec4 place, how; in vec3 tint; uniform vec2 size;   // corner: how far round, inside or outside; place: x, y, radius, how flat; how: kind, strength, seed, -
out vec2 vQ; flat out vec3 vF, vC;
void main() { float wide = how.x > 0.5 ? 0.24 : max(0.10, 3.0 / (place.z * place.w)), d = how.x > 1.5 ? corner.y * 0.5 + 0.5 : max(0.0, 1.0 + corner.y * wide), a = corner.x * 6.2831853; if (corner.y > 0.0) d *= 1.002;
  vQ = vec2(cos(a), sin(a)) * d; vec2 p = place.xy + vQ * vec2(place.z, place.z * place.w); gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0); vF = how.xyz; vC = tint; }`;
const WAY_FS = `${FRAG}${NOISE}${LIGHTS} uniform float uTime, uNeon; in vec2 vQ; flat in vec3 vF, vC;
void main() { float d = length(vQ), w = max(fwidth(d), 1e-5), v; vec3 c = vC; float a = atan(vQ.y, vQ.x) / 6.2832, run = fract(a - uTime * 0.05 + vF.z);
  if (vF.x < 0.5) { v = 1.0 - smoothstep(0.4, 1.4, abs(d - 1.0) / w); if (uNeon > 0.5) { v = v * (1.9 + 5.0 * pow(run, 14.0)) + exp(-abs(d - 1.0) * 46.0) * (0.45 + 1.6 * pow(run, 10.0)) * smoothstep(0.10, 0.06, abs(d - 1.0)); c = lamp(vC); } }
  else if (vF.x < 1.5) { v = exp(-pow((d - 1.0) * 14.0, 2.0)) * (0.4 + noise(vec3(vQ * 5.0, vF.z))); if (uNeon > 0.5) { v = v * 0.5 + (1.0 - smoothstep(0.6, 1.7, abs(abs(d - 1.0) - 0.105) / w)) * 1.6; c = lamp(vC); } }
  else v = exp(-d * 4.5) * (1.0 - smoothstep(0.75, 1.0, d));
  colourOut = vec4(min(c * v * vF.y, 1.0), 0.0); }`;
const LAY_VS = `${HEAD}in vec2 corner; out vec2 uv; void main() { uv = corner * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }`;
const LAY_FS = `${HEAD}in vec2 uv; uniform sampler2D sheet; out vec4 o; void main() { o = texture(sheet, uv); }`;

// how many pixels of the screen its square covers, a star's wide light at less than a surface
export function costOf(o, W, H) {
  const h = o.r * reachOf(o.kind, o.ring), w = Math.min(W, o.x + h) - Math.max(0, o.x - h), v = Math.min(H, o.y + h) - Math.max(0, o.y - h);
  return w > 0 && v > 0 ? w * v * (o.kind >= 10 ? 0.35 : o.ring ? 0.5 : 0.8) : 0;
}
// the budget by how the frames come: `step(ms, asked)` after every frame
export function createBudget() {
  let got = [], sum = 0, rest = 0, before = 0;
  const b = { now: BUDGET.most, step(ms, asked) {
    if (!(ms > 0) || ms > 500) { got = []; sum = 0; return; }   // the page was away
    if (rest > 0) { rest -= ms; return; }
    if (asked < BUDGET.least) { got = []; sum = 0; before = 0; return; }   // hardly a world in sight: they are not it
    got.push(ms); sum += ms; if (sum < 1200) return;
    const mid = got.sort((x, y) => x - y)[got.length >> 1]; got = []; sum = 0;
    if (mid <= BUDGET.slow) { before = 0; return; }
    if (before && mid > before * 0.94) { b.now = Math.min(BUDGET.most, b.now / 0.6); before = 0; rest = 60000; return; }   // it did not help
    if (b.now <= BUDGET.least) return; before = mid; b.now = Math.max(BUDGET.least, Math.min(b.now, asked) * 0.6); rest = 300;
  } };
  return b;
}

export function worldPainter(gl, { dots = true } = {}) {
  const later = gl.getExtension('KHR_parallel_shader_compile'), made = [];
  const program = (vs, fs) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); made.push({ p, parts }); return p; };
  const W1 = program(WORLD_VS, FRAG + worldLight({ dots })), L1 = program(LAY_VS, LAY_FS), R1 = dots && program(ROCK_VS, ROCK_FS), F1 = dots && program(FACE_VS, FACE_FS), Y1 = !dots && program(WAY_VS, WAY_FS);
  let state = 0, sets = null, faces = null, sheet = null, size = [0, 0], clock = 0, last = 0;   // state: 0 being made, 1 there, -1 this phone can't
  const quad = gl.createBuffer(), band = gl.createBuffer(), budget = createBudget();
  function set(p, parts, form = quad) {
    const vao = gl.createVertexArray(), inst = gl.createBuffer(), floats = parts.reduce((s, [, n]) => s + n, 0); gl.bindVertexArray(vao);
    const c = gl.getAttribLocation(p, 'corner'); gl.bindBuffer(gl.ARRAY_BUFFER, form); gl.enableVertexAttribArray(c); gl.vertexAttribPointer(c, 2, gl.FLOAT, false, 0, 0);
    let off = 0; const per = parts.map(([name, n]) => { const a = gl.getAttribLocation(p, name), o = off; off += n * 4; gl.enableVertexAttribArray(a); gl.vertexAttribDivisor(a, 1); return [a, n, o]; }); gl.bindVertexArray(null);
    return { p, vao, inst, per, floats, size: gl.getUniformLocation(p, 'size'), clock: gl.getUniformLocation(p, 'uTime'), neon: gl.getUniformLocation(p, 'uNeon'), sheet: gl.getUniformLocation(p, 'sheet'), faces: gl.getUniformLocation(p, 'faces') };
  }
  function ready() {
    if (state || gl.isContextLost()) return state > 0;
    if (later && made.some(({ p }) => !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))) return false;
    for (const { p, parts } of made) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('worlds:', gl.getProgramInfoLog(p), ...parts.map((s) => gl.getShaderInfoLog(s))); state = -1; return false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    if (Y1) { gl.bindBuffer(gl.ARRAY_BUFFER, band); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: (BAND + 1) * 4 }, (_, i) => (i % 2 ? (i % 4 > 2 ? 1 : -1) : (i >> 2) / BAND)), gl.STATIC_DRAW); }
    sets = { world: set(W1, [['place', 4], ['body', 4], ['tint', 4], ['to', 2]]), lay: set(L1, []), rock: R1 && set(R1, [['place', 4], ['tint', 4], ['spot', 4], ['to', 2]]), face: F1 && set(F1, []), way: Y1 && set(Y1, [['place', 4], ['how', 4], ['tint', 3]], band) }; state = 1; return true;
  }
  const fill = (s, list, row) => { if (!list.length) return; const d = new Float32Array(list.length * s.floats); list.forEach((o, i) => d.set(row(o), i * s.floats)); gl.bindBuffer(gl.ARRAY_BUFFER, s.inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };
  const draw = (s, from, to, corners = 4) => {
    gl.useProgram(s.p); gl.uniform2f(s.size, ...size); gl.uniform1f(s.clock, clock); if (s.neon) gl.uniform1f(s.neon, painter.neon); gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.inst);
    for (const [a, n, off] of s.per) gl.vertexAttribPointer(a, n, gl.FLOAT, false, s.floats * 4, from * s.floats * 4 + off); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, corners, to - from);
  };
  function smaller(w, h) {   // the sheet the worlds are drawn on when they are too many pixels
    gl.activeTexture(gl.TEXTURE1);   // the ships' sheet stays on the first one (gl-dots.js)
    if (!sheet) { sheet = { tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 }; }
    if (sheet.w !== w || sheet.h !== h) { sheet.w = w; sheet.h = h; gl.bindTexture(gl.TEXTURE_2D, sheet.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet.tex, 0); }
    return sheet;
  }
  function bake() {   // the rocks' faces, once
    const w = COLS * CELL, h = ROWS * CELL, fb = gl.createFramebuffer(), view = gl.getParameter(gl.VIEWPORT); faces = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, faces); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, faces, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(sets.face.p); gl.bindVertexArray(sets.face.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.generateMipmap(gl.TEXTURE_2D); gl.viewport(...view); gl.activeTexture(gl.TEXTURE0);
  }
  const painter = {
    ready, neon: 0, scale: 1, pixels: 0, get budget() { return budget.now; }, set budget(v) { budget.now = v; },
    load(worlds, rocks, W, H, now, ways = [], aside = false) {
      size = [W, H]; clock = now / 1000 % 3600; if (aside) painter.scale = 1; else { painter.pixels = worlds.reduce((s, o) => s + costOf(o, W, H), 0); if (last) budget.step(now - last, painter.pixels); last = now;
      const k = Math.sqrt(budget.now / Math.max(1, painter.pixels)); painter.scale = k >= 1 ? 1 : Math.max(0.3, Math.round(k * 20) / 20);   // in steps, so that the sheet keeps its size for a while
      }
      fill(sets.world, worlds, (o) => [o.x, o.y, o.r, reachOf(o.kind, o.ring), o.kind, o.seed * 3.7, o.ring ? 1 : 0, 0, ...o.col, o.lit ?? 1, o.lx, o.ly]);
      if (sets.way) fill(sets.way, ways, (o) => [o.x, o.y, o.r, o.ky, o.kind, o.k, o.seed ?? 0, 0, ...o.col]); if (sets.rock) fill(sets.rock, rocks, (o) => [o.x, o.y, o.r, Math.floor(o.seed * LOOKS) % LOOKS, ...o.a, o.n ?? 0, ...o.b, o.seed * 13.7 % 1, o.lx, o.ly]); if (rocks.length && !faces) bake();
    },
    drawWorlds(from, to) {
      if (to <= from) return; if (painter.scale >= 1) return draw(sets.world, from, to);
      const [W, H] = size, s = smaller(Math.max(1, Math.round(W * painter.scale)), Math.max(1, Math.round(H * painter.scale)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.viewport(0, 0, s.w, s.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); draw(sets.world, from, to);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.useProgram(sets.lay.p); gl.uniform1i(sets.lay.sheet, 1); gl.bindVertexArray(sets.lay.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0);
    },
    drawWays(from, to) { if (to > from && sets.way) draw(sets.way, from, to, (BAND + 1) * 2); },
    drawRocks(from, to) { if (to <= from || !sets.rock) return; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, faces); gl.activeTexture(gl.TEXTURE0); gl.useProgram(sets.rock.p); gl.uniform1i(sets.rock.faces, 2); draw(sets.rock, from, to); },
  };
  return painter;
}
