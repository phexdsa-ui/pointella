// Last Man Standing: the monsters' real effects on the GPU (docs/beasts.md, "Effects"). Each one is a rectangle on the
// map with its own little picture worked out per pixel, laid in its place among the dots and ships (gl-dots.js glFx).
//
//   const p = fxPainter(gl)          throws when the program does not build (then the attacks stay dots)
//   p.load(list); p.draw(from, to, W, H)    a frame's effects, then some of them, on a W x H target in device px
//
// One effect: { kind, x, y, x2, y2, cx, cy, w, f, t, a, seed, rgb }. x, y its start or middle; x2, y2 its end; cx, cy
// the bend between them; w its width or radius; f 0..1 how far through it is; t a clock in seconds; a see-through.
//   arm     a kraken's armoured arm from x, y over cx, cy to its tip x2, y2, w wide at its root; f: how hot its cracks are
//   shadow  what falls on the ground at x, y before the blow
//   shock   a shockwave over the ground with dust and cracks
//   blast   a burst of fire and sparks
//   flame   a jet of fire from x, y to x2, y2, w wide at its end
//   beam    a cutting beam from x, y to x2, y2
//   pull    a whirl of light and dust drawn into x, y from all of w, thickest towards x2, y2; f: how open it is
//   bolts   lightning gathering at x, y; f how much
//   wasp    one small wasp at x, y flying from x2, y2, its glowing trail behind it
//   smoke   a puff
//   aura    ragged fire round it: rage
//   light   a searching light from x, y towards x2, y2
//   lying flat on the map, round x, y, w wide (the monsters' places):
//   rift    a crack in space, along x2, y2; f: 0..1 a ripple of light running out from it (0: none)
//   web     a spider's web; f how tight
//   tear    a big round hole in space with a glowing lip
//   disc    dust and broken rock turning round the middle
//   nest    glowing dust round a treasure
//   growth  living flesh creeping over the ground: roots with light running through them, egg pods between
//   stones  a ring of broken stones, floating
//   rock    one lump of rock, tumbling by t; f: how much it glows from the heat below it
export const FX = Object.freeze({ arm: 0, shadow: 1, shock: 2, blast: 3, flame: 4, beam: 5, pull: 6, bolts: 7, wasp: 8, smoke: 9, aura: 10, light: 11, rift: 12, web: 13, tear: 14, disc: 15, nest: 16, growth: 17, stones: 18, rock: 19 });
const FLAT = Math.cos(0.72);   // what lies on the map's ground, seen from the ships' slant (TILT in ship-art.js)
const LINES = new Set([FX.arm, FX.flame, FX.beam, FX.light]), ON_GROUND = new Set([FX.shock, FX.shadow, FX.rift, FX.web, FX.tear, FX.disc, FX.nest, FX.growth, FX.stones]);
const FLOATS = 20;

const VS = `#version 300 es
in vec2 corner; in vec4 box; in vec4 ends; in vec4 more; in vec4 how; in vec4 tint;
uniform vec2 size;
out vec2 at; flat out vec4 vEnds; flat out vec4 vMore; flat out vec4 vHow; flat out vec4 vTint;
void main() {
  at = box.xy + corner * box.zw;
  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0);
  vEnds = ends; vMore = more; vHow = how; vTint = tint;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 at; flat in vec4 vEnds; flat in vec4 vMore; flat in vec4 vHow; flat in vec4 vTint;
out vec4 o;
const float FLAT = ${FLAT.toFixed(4)};
const vec3 L = normalize(vec3(-0.55, -0.6, 0.58));   // the light of the ships (ship-art.js)
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
vec3 fire(float h) { return clamp(vec3(h * 2.6, h * 2.2 - 0.62, h * 2.6 - 1.7), 0.0, 1.0); }   // 0 dark, then red, amber, white
// sparks thrown out from the middle: q in shares of the radius, k how far they are
float sparks(vec2 q, float k, float seed, float n) {
  float s = 0.0;
  for (float i = 0.0; i < 3.0; i++) {
    float a = atan(q.y, q.x) / 6.2832 * n + i * 0.37, id = floor(a), h = hash(vec2(id, seed + i * 7.0));
    float d = k * (0.45 + 0.75 * h), r = length(q), across = (fract(a) - 0.5) / n * 6.2832 * r;
    s += smoothstep(0.022, 0.0, abs(across)) * smoothstep(0.16 * k + 0.02, 0.0, abs(r - d)) * step(0.25, h);
  }
  return s;
}
vec4 arm() {
  vec2 A = vEnds.xy, B = vEnds.zw, C = vMore.xy; float w = vMore.z, f = vHow.y, t = vHow.z;
  float best = 1e9, u = 0.0;
  for (int i = 0; i <= 14; i++) { float q = float(i) / 14.0; vec2 p = mix(mix(A, C, q), mix(C, B, q), q); float d = dot(p - at, p - at); if (d < best) { best = d; u = q; } }
  for (int i = 0; i < 3; i++) { vec2 p = mix(mix(A, C, u), mix(C, B, u), u) - at, v = 2.0 * mix(C - A, B - C, u); u = clamp(u - dot(p, v) / max(1.0, dot(v, v) + dot(p, 2.0 * (B - 2.0 * C + A))), 0.0, 1.0); }
  vec2 p = mix(mix(A, C, u), mix(C, B, u), u), T = normalize(mix(C - A, B - C, u) + 1e-4), N = vec2(-T.y, T.x);
  if (N.y > 0.0) N = -N;                       // its back is the side that looks up
  float len = length(C - A) + length(B - C), rows = max(5.0, len / w * 0.95), v = pow(u, 0.8) * rows, row = floor(v), q = fract(v);
  float r = w * (1.0 - 0.8 * pow(u, 1.15)) * (1.0 + 0.06 * sin(u * 9.0 - t * 5.0)), s = dot(at - p, N) / r;
  r *= 1.0 + 0.16 * smoothstep(0.35, 1.0, s) * (1.0 - q) + 0.05 * (1.0 - q);   // plates that overlap, thorns along the back
  float d = length(at - p) / r, edge = clamp((1.0 - d) * r, 0.0, 1.0);
  if (edge <= 0.0) return vec4(vTint.rgb * f * 0.5 * exp(-(d - 1.0) * 5.0), 0.0);   // the heat round it
  s = clamp(dot(at - p, N) / r, -1.0, 1.0);
  vec3 n = normalize(vec3(N * s + T * (q - 0.45) * -0.75, sqrt(max(0.0, 1.0 - s * s)) + 0.05));
  float rough = fbm(vec2(v * 1.7, s * 2.4) + vMore.w);
  n = normalize(n + vec3((rough - 0.47) * 0.9, (noise(vec2(v * 6.0, s * 7.0)) - 0.5) * 0.5, 0.0));
  vec3 skin = mix(vec3(0.22, 0.18, 0.33), vec3(0.66, 0.57, 0.86), rough * 1.0 + 0.2 * hash(vec2(row, 3.0)));
  float belly = smoothstep(-0.25, -0.6, s);
  skin = mix(skin, vec3(0.55, 0.33, 0.48), belly);
  vec2 c = vec2((fract(v * 1.6) - 0.5) * 1.25, (s + 0.66) * 2.5); float cup = length(c);   // suckers under it
  float ring = smoothstep(0.52, 0.4, cup) * belly; skin = mix(skin, mix(vec3(0.16, 0.06, 0.12), vec3(0.93, 0.8, 0.82), smoothstep(0.2, 0.34, cup)), ring);
  float k = 0.24 + 1.05 * max(0.0, dot(n, L)), sp = pow(max(0.0, dot(n, normalize(L + vec3(0, 0, 1)))), 34.0) * 0.75 * (1.0 - belly);
  float seam = smoothstep(0.1, 0.0, q + (rough - 0.45) * 0.22 - 0.02) * (1.0 - belly);
  vec3 col = skin * k * (1.0 - 0.55 * seam) + sp + pow(1.0 - n.z, 3.0) * 0.4 * vec3(0.6, 0.45, 1.0);
  float crack = max(seam, smoothstep(0.035, 0.0, abs(rough - 0.5)) * 0.8 * (1.0 - belly));
  col += crack * vTint.rgb * (0.12 + 1.6 * f) * (0.75 + 0.25 * sin(t * 9.0 - v * 1.3));
  float root = smoothstep(0.0, 0.1, u);
  return vec4(min(col, 1.0), 1.0) * edge * root;
}
vec4 shadow() { vec2 q = (at - vEnds.xy) / vMore.z / vec2(1.0, FLAT); float d = length(q); return vec4(vec3(0.0), smoothstep(1.0, 0.25, d) * 0.75); }
vec4 shock() {
  vec2 q = (at - vEnds.xy) / vMore.z / vec2(1.0, FLAT); float d = length(q), f = vHow.y, a = atan(q.y, q.x), seed = vMore.w;
  if (d > 1.0) return vec4(0.0);
  float k = 1.0 - pow(1.0 - f, 2.6), wob = (fbm(vec2(a * 2.5 + 9.0, seed)) + fbm(vec2(-a * 2.5 + 9.0, seed)) - 0.9) * 0.07, R = k * 0.9 + wob * k;
  float front = exp(-pow((d - R) / 0.02, 2.0)) * (0.35 + 0.9 * smoothstep(0.35, 0.65, fbm(vec2(a * 5.0, seed + f * 2.0)))), glow = exp(-abs(d - R) * 16.0), wake = smoothstep(R, R - 0.4, d) * 0.0 + smoothstep(R - 0.42, R, d) * step(d, R);
  float dust = fbm(q * 5.0 / (0.5 + k) + vec2(seed, -f * 1.5)); dust = smoothstep(0.25, 0.6, dust) * wake;
  float fade = pow(1.0 - f, 1.3);
  float web = abs(fbm(vec2(a * 3.2, d * 2.0 + seed)) - 0.47), cr = smoothstep(0.02, 0.0, web * (0.35 + d)) * smoothstep(0.75, 0.2, d) * step(d, k);   // the ground, cracked
  vec3 light = mix(vTint.rgb, vec3(1.0), 0.65) * front * 1.1 + vTint.rgb * glow * 0.75 + vTint.rgb * cr * 1.3 * pow(1.0 - f, 0.7) + mix(vTint.rgb, vec3(1.0, 0.9, 0.8), 0.5) * sparks(q, k * 1.05, seed, 34.0);
  vec3 grey = mix(vec3(0.42, 0.38, 0.5), vTint.rgb, 0.25) * (0.5 + 0.8 * dust); float body = dust * 0.8 * fade;
  return vec4(light * fade + grey * body, body);
}
vec4 blast() {
  vec2 q = (at - vEnds.xy) / vMore.z; float d = length(q), f = vHow.y, seed = vMore.w; if (d > 1.0) return vec4(0.0);
  float k = 1.0 - pow(1.0 - f, 3.0), R = 0.12 + 0.55 * k, n = fbm(q * 4.5 + seed - vec2(0.0, vHow.z * 0.5)), n2 = fbm(q * 9.0 - seed);
  float ball = smoothstep(R, R * 0.35, d + (n - 0.45) * 0.55 * (0.4 + k)), heat = ball * (1.35 - f * 1.5) * (0.65 + n2 * 0.8);
  vec3 fl = fire(clamp(heat, 0.0, 1.0)); fl = mix(fl, fl.r * mix(vTint.rgb, vec3(1.0), clamp(heat - 0.55, 0.0, 1.0)), vTint.a);   // tint.a: how much of its own colour
  float smoke = ball * smoothstep(0.15, 0.75, f) * smoothstep(0.0, 0.5, n) * (1.0 - f);
  float flash = exp(-d * d * 22.0) * pow(1.0 - f, 9.0) * 1.3, out1 = smoothstep(1.0, 0.7, d);
  vec3 add = fl * (1.0 - f) * 1.25 + flash + mix(vTint.rgb, vec3(1.0, 0.95, 0.8), 0.6) * sparks(q, k, seed, 26.0) * (1.0 - f) * 1.4;
  return vec4(add * out1 + vec3(0.09, 0.08, 0.11) * smoke, smoke * 0.85);
}
// along a line from its start: x 0..1 to its end, y across in px
vec2 along(out float len) { vec2 d = vEnds.zw - vEnds.xy; len = max(1.0, length(d)); d /= len; vec2 p = at - vEnds.xy; return vec2(dot(p, d) / len, dot(p, vec2(-d.y, d.x))); }
vec4 flame() {
  float len; vec2 p = along(len); float u = p.x, w = vMore.z, t = vHow.z; if (u < -0.02 || u > 1.12) return vec4(0.0);
  float wide = w * (0.1 + 0.9 * pow(max(u, 0.0), 0.8)), v = p.y / wide;
  vec2 q = vec2(u * len / w * 1.1 - t * 5.5, p.y / w * 1.7); float n = fbm(q + vec2(0.0, fbm(q * 0.7 + 5.0) * 1.6)), n2 = fbm(q * 2.6 + 3.0);
  float edge = 1.0 - smoothstep(0.25, 1.0, abs(v) + (0.5 - n) * 1.2), body = edge * (1.0 - smoothstep(0.72, 1.1, u + (n - 0.5) * 0.45)) * smoothstep(-0.02, 0.03, u);
  float heat = body * (1.25 - u * 0.75) * (0.55 + n2) * (1.15 - abs(v) * 0.6);
  vec3 c = fire(clamp(heat, 0.0, 1.0)); float smoke = edge * smoothstep(0.45, 1.0, u) * (1.0 - smoothstep(0.95, 1.12, u)) * n;
  float em = pow(noise(vec2(u * len / w * 9.0 - t * 16.0, p.y / w * 9.0)), 16.0) * smoothstep(1.5, 0.4, abs(v)) * (1.1 - u);   // embers
  return vec4(c * body * 1.15 + vec3(1.0, 0.6, 0.2) * em * 1.6 + vTint.rgb * exp(-abs(v) * 2.2) * 0.12 * (1.0 - u) + vec3(0.12, 0.1, 0.11) * smoke, smoke * 0.45 + body * 0.25);
}
vec4 beam() {
  float len; vec2 p = along(len); float u = p.x, w = vMore.z, t = vHow.z, f = vHow.y; if (u < -0.05) return vec4(0.0);
  float n = fbm(vec2(u * len / w * 0.6 - t * 14.0, p.y / w * 0.9)), y = abs(p.y + (n - 0.5) * w * 0.35) / (w * (0.6 + 0.4 * f)), end = smoothstep(1.02, 0.97, u) * smoothstep(-0.05, 0.02, u);
  float core = smoothstep(0.42, 0.16, y), glow = exp(-y * 2.3), arcs = smoothstep(0.1, 0.0, abs(p.y / w - (noise(vec2(u * len / w * 0.9 - t * 9.0, 7.0)) - 0.5) * 2.6)) + smoothstep(0.1, 0.0, abs(p.y / w - (noise(vec2(u * len / w * 0.8 - t * 11.0, 2.0)) - 0.5) * 2.6));
  return vec4((vec3(1.0, 0.97, 0.94) * core + vTint.rgb * (glow * (0.9 + n * 0.8) + arcs * 0.7)) * end, 0.0);
}
vec4 pull() {
  vec2 q = (at - vEnds.xy) / vMore.z; float d = length(q), t = vHow.z; if (d > 1.0) return vec4(0.0);
  vec2 to = normalize(vEnds.zw - vEnds.xy + 1e-3); float a = atan(q.y, q.x), lane = pow(max(0.0, dot(q / max(d, 1e-3), to)), 3.0);
  float tw = a + 2.2 / (d + 0.28), arm2 = 0.0;   // wound up tighter near the middle
  vec2 s = vec2(tw / 6.2832 * 7.0, log(d + 0.03) * 2.2 + t * 1.3); s.x = mod(s.x, 7.0);
  float n = mix(noise(vec2(s.x * 2.0, s.y * 1.4)), noise(vec2((s.x - 7.0) * 2.0, s.y * 1.4)), smoothstep(6.0, 7.0, s.x)), str = pow(n, 3.0) * 2.4, grit = pow(noise(vec2(tw * 14.0, s.y * 9.0)), 12.0) * 3.0;
  float mask = smoothstep(1.0, 0.55, d) * smoothstep(0.1, 0.3, d) * (0.16 + 0.95 * lane + 0.55 * smoothstep(0.5, 0.2, d)) * vHow.y;
  vec3 c = mix(vTint.rgb, vec3(1.0, 0.85, 0.7), str * 0.35);
  return vec4((c * str * 0.85 + vec3(0.9, 0.85, 1.0) * grit) * mask, mask * 0.22);
}
float bolt(vec2 q, float a, float seed, float reach) {   // one lightning from the rim to the middle
  float c = cos(a), s = sin(a); vec2 p = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); if (p.x < 0.0 || p.x > reach) return 0.0;
  float j = (noise(vec2(p.x * 7.0, seed)) - 0.5) * 0.34 + (noise(vec2(p.x * 22.0, seed + 3.0)) - 0.5) * 0.12; return (0.006 / (abs(p.y - j * smoothstep(0.0, 0.25, p.x)) + 0.006)) * smoothstep(reach, reach * 0.6, p.x);
}
vec4 bolts() {
  vec2 q = (at - vEnds.xy) / vMore.z; float d = length(q), t = vHow.z, f = vHow.y, s = 0.0; if (d > 1.0) return vec4(0.0);
  float k = floor(t * 14.0); for (float i = 0.0; i < 6.0; i++) { float h = hash(vec2(i, k)); if (h < 0.25 + 0.7 * f) s += bolt(q, i * 1.047 + h * 2.0, i + k, 0.35 + 0.6 * hash(vec2(k, i))); }
  float orb = exp(-d * d * (60.0 - 38.0 * f)) * f * 1.5, ring = exp(-pow((d - (1.0 - fract(t * 1.6)) * 0.8) / 0.03, 2.0)) * f * 0.35;
  return vec4((mix(vTint.rgb, vec3(1.0), clamp(s * 0.45 + orb * 0.6, 0.0, 0.9)) * (s * 0.8 + orb) + vTint.rgb * (ring + exp(-d * 5.0) * f * 0.5)) * smoothstep(1.0, 0.75, d), 0.0);
}
vec4 wasp() {
  vec2 fw = normalize(vEnds.xy - vEnds.zw + 1e-3), p = at - vEnds.xy; float w = vMore.z; p = vec2(dot(p, fw), dot(p, vec2(-fw.y, fw.x))) / w;
  float t = vHow.z, beat = 0.35 + 0.65 * abs(sin(t * 55.0 + vMore.w * 9.0));
  float body = length((p - vec2(-0.12, 0.0)) / vec2(0.34, 0.15)), head = length((p - vec2(0.28, 0.0)) / vec2(0.13, 0.12)), wing = min(length((p - vec2(0.0, 0.3 * beat)) / vec2(0.15, 0.27 * beat)), length((p + vec2(0.0, 0.3 * beat)) / vec2(0.15, 0.27 * beat)));
  float trail = smoothstep(0.17, 0.0, abs(p.y + sin(p.x * 6.0 + t * 9.0) * 0.05) / (1.0 + p.x * 0.6)) * smoothstep(-1.0, -0.35, p.x) * step(p.x, -0.2);
  float e = 0.08, A = max(smoothstep(1.0 + e, 1.0 - e, body), smoothstep(1.0 + e, 1.0 - e, head));
  vec3 c = mix(vec3(0.12, 0.06, 0.03), vTint.rgb, step(0.0, sin(p.x * 34.0)) * step(p.x, 0.16)) * (0.75 - p.y * 2.0) + smoothstep(0.5, 0.0, length((p - vec2(-0.12, -0.06)) / vec2(0.2, 0.05))) * 0.5;
  vec3 eye = vec3(1.0, 0.25, 0.15) * smoothstep(0.6, 0.2, length((p - vec2(0.32, 0.0)) / 0.09));
  float wg = smoothstep(1.0, 0.7, wing) * 0.35 * (1.0 - A);
  return vec4(c * A + eye + vec3(0.8, 0.85, 1.0) * wg + vTint.rgb * (trail * 0.9 + exp(-dot(p, p) * 9.0) * 0.28), A + wg * 0.3);
}
vec4 smokeAt() {
  vec2 q = (at - vEnds.xy) / vMore.z; float d = length(q), f = vHow.y; if (d > 1.0) return vec4(0.0);
  float n = fbm(q * 3.0 + vMore.w + vec2(0.0, vHow.z * 0.3)), b = smoothstep(0.85, 0.1, d / (0.35 + 0.65 * f) + (0.5 - n) * 0.9) * (1.0 - f) * smoothstep(0.0, 0.12, f);
  return vec4(mix(vec3(0.2, 0.2, 0.24), vTint.rgb, 0.35 + 0.4 * (1.0 - f)) * b * (0.5 + n), b * 0.55);
}
vec4 aura() {
  vec2 q = (at - vEnds.xy) / vMore.z; float d = length(q), a = atan(q.y, q.x), t = vHow.z; if (d > 1.0) return vec4(0.0);
  float n = fbm(q * 4.0 + vec2(0.0, t * 1.4)), n2 = fbm(q * 8.0 + vec2(3.0, t * 2.6)), rim = smoothstep(0.42, 0.6, d + (n - 0.5) * 0.4) * smoothstep(0.95, 0.55, d + (0.5 - n) * 0.9);
  float h = rim * smoothstep(0.3, 0.75, n2) * 0.85; return vec4(mix(fire(clamp(h, 0.0, 0.6)), vTint.rgb * h, 0.4) * 0.6 + vTint.rgb * exp(-d * 2.5) * 0.12, h * 0.12);
}
vec4 light() {
  float len; vec2 p = along(len); float u = p.x, w = vMore.z; if (u < 0.0 || u > 1.0) return vec4(0.0);
  float v = abs(p.y) / (w * (0.06 + 0.94 * u)), n = fbm(at / w * 1.6 + vHow.z * 0.25), b = smoothstep(1.0, 0.1, v) * pow(1.0 - u, 0.8) * smoothstep(0.0, 0.06, u);
  float pool = exp(-pow((u - 0.8) * 5.0, 2.0) - v * v * 2.5);   // where it falls
  return vec4(mix(vTint.rgb, vec3(1.0), 0.35) * (b * (0.12 + 0.34 * n) + pool * 0.16), 0.0);
}
// ---------- places, flat on the ground: g in shares of w ----------
vec2 ground() { return (at - vEnds.xy) / vMore.z / vec2(1.0, FLAT); }
vec3 deep(vec2 q, float t) {   // what shows through a hole: far clouds and stars
  float n = fbm(q * 2.6 + vec2(t * 0.05, 0.0)), m = fbm(q * 5.0 - vec2(0.0, t * 0.07) + 7.0), st = pow(noise(q * 34.0), 26.0) * 3.0;
  return vTint.rgb * (n * n * 1.1) * (0.35 + m) * 0.75 + mix(vTint.rgb, vec3(1.0), 0.8) * st;
}
vec4 rift() {
  vec2 q = ground(), dir = normalize((vEnds.zw - vEnds.xy) / vec2(1.0, FLAT) + 1e-3); q = vec2(dot(q, dir), dot(q, vec2(-dir.y, dir.x)));
  float d = length(q), seed = vMore.w, t = vHow.z, f = vHow.y; if (d > 1.0) return vec4(0.0);
  float jag = (noise(vec2(q.x * 6.0, seed)) - 0.5) * 0.3 + (noise(vec2(q.x * 17.0, seed + 5.0)) - 0.5) * 0.1, wide = 0.15 * pow(max(0.0, 1.0 - abs(q.x) / 0.72), 0.7) * (0.9 + 0.12 * sin(t * 2.0 + seed));
  float y = abs(q.y - jag) - wide, in0 = smoothstep(0.015, -0.015, y) * step(0.001, wide), lip = exp(-abs(y) * 34.0) * smoothstep(0.78, 0.5, abs(q.x)), glow = exp(-max(y, 0.0) * 6.0) * smoothstep(1.0, 0.3, d);
  float a = atan(q.y, q.x), web2 = abs(fbm(vec2(a * 2.6, d * 2.5 + seed)) - 0.47), hair = smoothstep(0.018, 0.0, web2 * (0.25 + d)) * smoothstep(0.85, 0.3, d);
  float run = f > 0.0 ? exp(-pow((d - f) / 0.045, 2.0)) * (1.0 - f) : 0.0, pulse = 0.75 + 0.25 * sin(t * 2.0 + seed) + (f > 0.0 ? (1.0 - f) * 0.9 : 0.0);
  vec3 c = deep(q * 0.8 + seed, t) * in0 * 1.4 + mix(vTint.rgb, vec3(1.0), 0.55) * lip * pulse + vTint.rgb * (glow * 0.4 * (1.0 - in0) + hair * 0.55) * pulse + mix(vTint.rgb, vec3(1.0), 0.4) * run * 0.9;
  return vec4(c, in0 * 0.92);
}
vec4 webAt() {
  vec2 q = ground(); float d = length(q), a = atan(q.y, q.x) + vMore.w, t = vHow.z, tight = vHow.y; if (d > 1.0) return vec4(0.0);
  const float N = 11.0; float s = a / 6.2832 * N, id = floor(s), u = fract(s) - 0.5, wob = (hash(vec2(mod(id, N), 4.0)) - 0.5) * 0.3, px = 1.4 / vMore.z;
  float spoke = smoothstep(px * 1.6, 0.0, abs(u + 0.5 - step(0.0, u)) / N * 6.2832 * d);
  float sag = (0.25 - u * u) * (0.16 + 0.1 * tight), r = d * (1.0 + sag) * 7.0 + wob * 0.0, line = smoothstep(px * 9.0, 0.0, abs(fract(r) - 0.5)) * step(0.5, r);
  float dew = pow(noise(q * 26.0 + 3.0), 10.0) * 2.2, w = max(spoke, line * 0.8) * smoothstep(1.0, 0.86, d);
  return vec4(mix(vTint.rgb, vec3(1.0), 0.6) * w * (0.55 + dew + 0.25 * sin(d * 14.0 - t * 5.0)) + vTint.rgb * (1.0 - d) * 0.06, w * 0.25);
}
vec4 tear() {
  vec2 q = ground(); float d = length(q), a = atan(q.y, q.x), t = vHow.z, seed = vMore.w; if (d > 1.0) return vec4(0.0);
  float rag = (fbm(q / max(d, 0.01) * 2.2 + seed) - 0.47) * 0.42 + (noise(q / max(d, 0.01) * 7.0 + seed) - 0.5) * 0.09 + 0.012 * sin(t * 1.3 + a * 3.0), y = d - 0.7 - rag, in0 = smoothstep(0.01, -0.012, y);
  float tw = a + 0.9 / (d + 0.3) + t * 0.12; vec2 s = vec2(cos(tw), sin(tw)) * d; float depth = smoothstep(0.0, -0.45, y);
  vec3 hole = deep(s * 1.3 + seed, t) * (1.0 - 0.75 * depth) + vTint.rgb * exp(y * 9.0) * 0.4;
  float lip = exp(-abs(y) * 42.0), glow = exp(-max(y, 0.0) * 9.0) * (1.0 - in0), web2 = abs(fbm(q * 3.6 + seed) - 0.47), hair = smoothstep(0.022, 0.0, web2) * (1.0 - in0) * smoothstep(1.0, 0.72, d);
  float arcs = pow(noise(vec2(a * 7.0 + seed, t * 2.4)), 5.0) * 2.2;
  return vec4(hole * in0 + mix(vTint.rgb, vec3(1.0), 0.6) * lip * (0.6 + arcs) + vTint.rgb * (glow * 0.4 + hair * 0.5) * smoothstep(1.0, 0.8, d), in0 * 0.95);
}
// broken rock: rings of cells, each with a lump of its own, turning at its ring's speed
vec4 rocks(vec2 q, float r0, float step0, float n, float big, float t, float seed) {
  float d = length(q), ring = floor((d - r0) / step0 + 0.5); vec4 o0 = vec4(0.0);
  float R = r0 + ring * step0, a = (atan(q.y, q.x) + t / pow(R, 1.5)) / 6.2832 * n, id = floor(a), h = hash(vec2(id, ring + seed)), h2 = hash(vec2(id + 9.0, ring + seed));
  vec2 c = vec2((fract(a) - 0.5 - (h - 0.5) * 0.4) / n * 6.2832 * R, d - R - (h2 - 0.5) * step0 * 0.3); float s = min(big * (0.35 + 0.65 * h * h), step0 * 0.36), e = atan(c.y, c.x) + h * 6.0;
  float shape = s * (0.72 + 0.4 * noise(vec2(cos(e), sin(e)) * 1.6 + id * 3.1 + seed)), l = length(c) / shape; if (h2 < 0.3 || l > 1.0) return o0;
  float ca = cos(atan(q.y, q.x)), sa = sin(atan(q.y, q.x)); vec2 g = vec2(-sa * c.x + ca * c.y, ca * c.x + sa * c.y) / shape;   // back to the screen's right and down
  float bump = noise(g * 3.0 + id * 7.0) - 0.5; vec3 m = normalize(vec3(g + bump * 0.8, sqrt(max(0.05, 1.0 - l * l))));
  return vec4(vec3(0.4, 0.37, 0.42) * (0.16 + 1.15 * max(0.0, dot(m, L))) * (0.8 + bump * 0.7), smoothstep(1.0, 0.88, l));
}
vec4 disc() {
  vec2 q = ground(); float d = length(q), t = vHow.z; if (d > 1.0) return vec4(0.0);
  float a = atan(q.y, q.x) - 2.6 * log(d + 0.12) + t * 0.12; vec2 s = vec2(cos(a), sin(a)); float n = fbm(s * 2.3 + d * 4.0), fine = fbm(s * (4.0 + 9.0 * d) + d * 11.0);
  float band = smoothstep(0.98, 0.6, d) * smoothstep(0.18, 0.34, d) * (0.6 + 0.4 * noise(vec2(d * 9.0 + n * 2.0, 2.0))), dust = band * smoothstep(0.28, 0.72, n) * (0.25 + fine * 1.3);
  vec3 c = mix(vTint.rgb * 0.85, vec3(1.0, 0.8, 0.6), smoothstep(0.55, 0.2, d)) * dust * 0.8 + vTint.rgb * exp(-pow((d - 0.3) / 0.1, 2.0)) * 0.35;
  vec4 r = rocks(q, 0.52, 0.16, 15.0, 0.075, t * 0.16, vMore.w), base = vec4(c, dust * 0.35);
  return vec4(r.rgb * r.a + vTint.rgb * r.a * 0.12 * (1.0 - d) + base.rgb * (1.0 - r.a), r.a + base.a * (1.0 - r.a)) ;
}
vec4 nest() {
  vec2 q = ground(); float d = length(q), t = vHow.z; if (d > 1.0) return vec4(0.0);
  float a = atan(q.y, q.x) - 1.1 * d + t * 0.07; vec2 s = vec2(cos(a), sin(a)); float n = fbm(s * d * 3.4 + 2.0), m = fbm(s * d * 8.0 - 4.0), bowl = smoothstep(1.0, 0.72, d + (0.5 - n) * 0.35) * smoothstep(0.12, 0.62, d);
  float dust = bowl * smoothstep(0.25, 0.75, n) * (0.55 + m), st = pow(noise(s * d * 30.0), 18.0) * 2.6 * bowl * (0.7 + 0.3 * sin(t * 3.0 + n * 40.0)), warm = exp(-d * d * 7.0);
  return vec4(vTint.rgb * dust * 0.7 + mix(vTint.rgb, vec3(1.0), 0.6) * st + vec3(1.0, 0.72, 0.28) * (warm * 0.4 + dust * exp(-d * 3.2) * 1.2), dust * 0.3);
}
// roots of the growth, n of them round the middle: how high at q (0 beside them), u how far across, id which one
float roots(vec2 q, float n, float seed, float thick, float reach, out float u, out float id) {
  float d = length(q), a = atan(q.y, q.x) / 6.2832 * n + (noise(vec2(d * 5.0, seed)) - 0.5) * 1.1 * d + (noise(q * 7.0 + seed) - 0.5) * 0.5; a = mod(a, n); id = floor(a);
  float h = hash(vec2(id, seed)), end = reach * (0.62 + 0.38 * h), w = thick * max(0.0, 1.0 - d / end) + 0.004; u = (fract(a) - 0.5 - (h - 0.5) * 0.3) / n * 6.2832 * d / w;
  return d > end || abs(u) > 1.0 ? 0.0 : sqrt(1.0 - u * u) * w;
}
vec4 growth() {
  vec2 q = ground(); float d = length(q), t = vHow.z, seed = vMore.w; if (d > 1.0) return vec4(0.0);
  float a = atan(q.y, q.x), n = fbm(q * 5.0 + seed), m = fbm(q * 13.0 - seed), beat = 0.6 + 0.4 * sin(t * 1.7), u, id, u2, id2;
  float edge = 0.62 + (fbm(q / max(d, 0.01) * 2.4 + seed) - 0.47) * 0.6, skin = smoothstep(edge, edge - 0.09, d);   // the skin it spreads
  float pores = smoothstep(0.42, 0.3, n), hi = roots(q, 11.0, seed + 1.0, 0.085, 1.0, u, id), lo = roots(q, 23.0, seed + 8.0, 0.04, 0.94, u2, id2);
  bool big = hi > lo; float h = max(hi, lo), across = big ? u : u2, rid = big ? id : id2 + 40.0, root = smoothstep(0.0, 0.006, h);
  vec2 dir = q / max(d, 0.01), side = vec2(-dir.y, dir.x); vec3 N = normalize(vec3(side * across * 1.1 + (vec2(m, n) - 0.47) * 1.3 + dir * sin(d * 90.0 + m * 9.0) * 0.16, sqrt(max(0.05, 1.0 - across * across))));
  vec3 G = normalize(vec3((vec2(fbm(q * 13.0 + vec2(0.05, 0.0) - seed), fbm(q * 13.0 + vec2(0.0, 0.05) - seed)) - m) * -9.0, 1.0));
  vec3 flesh = mix(vec3(0.2, 0.05, 0.07), vec3(0.46, 0.14, 0.13), m), M = root > 0.5 ? N : G;
  float k = 0.2 + 1.0 * max(0.0, dot(M, L)), wet = pow(max(0.0, dot(M, normalize(L + vec3(0, 0, 1)))), 26.0) * 0.55;
  vec3 c = flesh * k * (root > 0.5 ? 1.25 : 0.62) + wet;
  float run = pow(0.5 + 0.5 * sin(d * 13.0 - t * 2.6 + rid * 2.1), 6.0), vein = smoothstep(0.3, 0.0, abs(across + (m - 0.47) * 1.6)) * root;   // light runs out along them
  c += vTint.rgb * vein * (0.12 + 1.1 * run) + vTint.rgb * pores * (1.0 - root) * 0.55 * beat;
  float A = max(skin * (0.92 - 0.35 * pores), root);
  // egg pods, one to a cell of the round
  float ring = floor(d / 0.17), nn = 5.0 + ring * 4.0, pa = a / 6.2832 * nn + ring * 0.37, pi = floor(pa), ph = hash(vec2(mod(pi, nn), ring + seed)), R = (ring + 0.5) * 0.17;
  if (ring > 0.5 && ring < 5.0 && ph > 0.52) {
    vec2 e = vec2((fract(pa) - 0.5) / nn * 6.2832 * R, d - R); float r = (0.028 + 0.045 * fract(ph * 17.0)) * (1.0 + 0.05 * sin(t * 2.2 + ph * 40.0)), l = length(e) / r, cup = smoothstep(1.32, 1.1, l);
    if (l < 1.32) {
      vec2 s = (side * e.x + dir * e.y) / r; vec3 B = normalize(vec3(s, sqrt(max(0.02, 1.0 - l * l)))); float yolk = exp(-dot(s, s) * 2.2), cells = smoothstep(0.1, 0.0, abs(noise(s * 2.6 + ph * 30.0) - 0.5));
      vec3 egg = vTint.rgb * (0.32 + 0.95 * yolk * (0.65 + 0.35 * sin(t * 1.7 + ph * 30.0))) + vec3(1.0, 0.85, 0.5) * yolk * yolk * 0.45 - cells * 0.14 + pow(max(0.0, dot(B, normalize(L + vec3(0, 0, 1)))), 40.0) * 0.9;
      c = mix(mix(c, flesh * 0.55, cup), egg, smoothstep(1.03, 0.95, l)); A = max(A, cup);
    } else c += vTint.rgb * exp(-(l - 1.3) * 2.2) * 0.22 * A;
  }
  return vec4(c * A + vTint.rgb * exp(-d * 3.0) * 0.1 * (1.0 - A), A);
}
vec4 stones() {
  vec2 q = ground(); float d = length(q), a = atan(q.y, q.x), t = vHow.z; if (d > 1.0) return vec4(0.0);
  vec4 r = rocks(q, 0.78, 0.4, 9.0, 0.15, t * 0.05, vMore.w); vec4 s = rocks(q, 0.55, 0.12, 22.0, 0.035, -t * 0.08, vMore.w + 5.0); r += s * (1.0 - r.a);
  float ring = exp(-pow((d - 0.78) / 0.012, 2.0)) * (0.35 + 0.65 * step(0.45, fract(a * 6.0 / 6.2832 * 6.0 + t * 0.12))), ring2 = exp(-pow((d - 0.6) / 0.008, 2.0)) * 0.5, haze = exp(-pow((d - 0.74) / 0.16, 2.0)) * (0.1 + 0.2 * fbm(q * 4.0 + t * 0.1));
  vec3 c = vTint.rgb * (ring * 0.75 + ring2 + haze); float A = r.a;
  return vec4(r.rgb * r.a + vTint.rgb * r.a * 0.1 + c * (1.0 - A), A);
}
vec4 rock() {
  vec2 q = (at - vEnds.xy) / vMore.z; float t = vHow.z, c = cos(t), s = sin(t), seed = vMore.w; vec2 g = vec2(q.x * c + q.y * s, q.y * c - q.x * s);
  float e = atan(g.y, g.x), R = 0.68 + 0.28 * noise(vec2(cos(e), sin(e)) * 1.7 + seed), l = length(q) / R; if (l > 1.0) return vec4(0.0);
  float b = fbm(g * 3.2 + seed * 3.0) - 0.47; vec3 n = normalize(vec3(q / R + (vec2(fbm(g * 3.2 + vec2(0.12, 0.0) + seed * 3.0), fbm(g * 3.2 + vec2(0.0, 0.12) + seed * 3.0)) - 0.47 - b) * -5.0, sqrt(max(0.05, 1.0 - l * l))));
  vec3 col = vec3(0.5, 0.45, 0.47) * (0.2 + 1.05 * max(0.0, dot(n, L))) * (0.85 + b) + vTint.rgb * vHow.y * (0.25 + 0.75 * smoothstep(0.5, 1.0, l));
  float A = smoothstep(1.0, 0.93, l); return vec4(col * A, A);
}
void main() {
  int kind = int(vHow.x + 0.5);
  vec4 c = kind == 0 ? arm() : kind == 1 ? shadow() : kind == 2 ? shock() : kind == 3 ? blast() : kind == 4 ? flame() : kind == 5 ? beam() : kind == 6 ? pull() : kind == 7 ? bolts() : kind == 8 ? wasp() : kind == 9 ? smokeAt()
    : kind == 10 ? aura() : kind == 11 ? light() : kind == 12 ? rift() : kind == 13 ? webAt() : kind == 14 ? tear() : kind == 15 ? disc() : kind == 16 ? nest() : kind == 17 ? growth() : kind == 18 ? stones() : rock();
  o = c * vHow.w;
}`;

export function fxPainter(gl) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const vao = gl.createVertexArray(), quad = gl.createBuffer(), inst = gl.createBuffer(), size = gl.getUniformLocation(p, 'size');
  gl.bindVertexArray(vao);
  const corner = gl.getAttribLocation(p, 'corner');
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const per = ['box', 'ends', 'more', 'how', 'tint'].map((n, i) => [gl.getAttribLocation(p, n), i * 16]);
  for (const [a] of per) { gl.enableVertexAttribArray(a); gl.vertexAttribDivisor(a, 1); }
  gl.bindVertexArray(null);
  return {
    load(list) {
      const d = new Float32Array(list.length * FLOATS);
      list.forEach((e, i) => d.set([...boxOf(e), e.x, e.y, e.x2, e.y2, e.cx, e.cy, e.w, e.seed, e.kind, e.f, e.t, e.a, e.rgb[0] / 255, e.rgb[1] / 255, e.rgb[2] / 255, e.own], i * FLOATS));
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    },
    draw(from, to, W, H) {
      if (to <= from) return;
      gl.useProgram(p); gl.uniform2f(size, W, H); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (const [a, off] of per) gl.vertexAttribPointer(a, 4, gl.FLOAT, false, FLOATS * 4, from * FLOATS * 4 + off);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
    },
  };
}
// the rectangle one can reach: middle and half its sides
export function boxOf(e) {
  if (!LINES.has(e.kind)) return [e.x, e.y, e.w, e.w * (ON_GROUND.has(e.kind) ? FLAT : 1)];
  // a bend stays inside its three points
  const x0 = Math.min(e.x, e.x2, e.cx), x1 = Math.max(e.x, e.x2, e.cx), y0 = Math.min(e.y, e.y2, e.cy), y1 = Math.max(e.y, e.y2, e.cy), m = e.w * 1.9;
  return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + m, (y1 - y0) / 2 + m];
}
