// Who plays in the concert film and who listens (docs/concert-film.md). How somebody holds an instrument is worked out from their own body once (`hold`), for the stars and for
// everybody else. The orchestra and the hall are the characters' small models in evening dress: a row a moment of each way to play stands in a picture, the graphics chip bends everybody by it.
//   hold(c, actor, style)      c, actor: buildTextured, createActor, the character still at rest at 0, 0, 0. styles: STYLES
//       -> { frame(p, up), seat }     p 0 to 1: how far the bow, the slide, the hands are; up 0 to 1: at rest or played. frame gives { pose, extra, things: [instrument, what moves] (matrices in the character's own space) }
//   const O = await createPlayers(scene, list, { around, light, step })     list: [{ who, style, part, p: [x, y, z], yaw, size, dress, seed }]     part: a section, any name; dress: 'tails' (black, white shirt) or a colour [r, g, b]
//       .show(parts, { gaze: [x, y, z, k], sway })     parts: { name: [p, up] }; gaze: they turn their heads there, k 0 to 1
//       .sort(cam)     before a drawing: who is seen, and how finely     .seats   [{ p, yaw, h }] where chairs belong
import * as THREE from 'three';
import { buildTextured } from '../../chars/cast/build-textured.js';
import { createActor, poseAt } from '../../chars/moves/play.js';
import { BONES } from '../../chars/moves/bones.js';
import { loadMore } from '../../chars/moves/load-more.js';
import { SIZES } from '../fight.js';
import { thin } from '../party/crowd.js';
import { BOW, build, LONG, SPOT, wood } from './instruments.js';

const V = (...a) => new THREE.Vector3(...a), arr = (v) => v.toArray(), mix = (a, b, k) => a + (b - a) * k;
const frameOf = (o, x, y) => { x = x.clone().normalize(); const z = x.clone().cross(y).normalize(), u = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, u, z).setPosition(o); };
export const STYLES = ['violin', 'viola', 'cello', 'bass', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'harp', 'mallets', 'sticks', 'triangle', 'baton', 'clap', 'clapUp', 'listen'];
const STANDS = ['bass', 'mallets', 'sticks', 'triangle', 'baton', 'clapUp'];
export const TOP = 4.7; // how high a drum's skin is

export function hold(c, actor, style, { stand = STANDS.includes(style), size = 1, top = TOP } = {}) {
  const sk = c.model.skeleton, head = sk.bones.find((b) => b.name === 'Head'); head.updateWorldMatrix(true, false); const snout = c.nose[2] - actor.spot('Head').z > 1.9, mouth0 = head.worldToLocal(V(c.nose[0], c.nose[1] - (snout ? 0.3 : 0.42), c.nose[2] + (snout ? 0.1 : -0.02)));
  const wide = style === 'cello' ? 0.5 : 0.16, legs = stand ? {} : { L_Thigh: [[1, 0, 0, -1.42], [0, 1, 0, wide]], R_Thigh: [[1, 0, 0, -1.42], [0, 1, 0, -wide]], L_Calf: [[1, 0, 0, 1.36]], R_Calf: [[1, 0, 0, 1.36]] };
  const pose = poseAt('breathe', 0.2); pose.hip[0] = pose.hip[2] = 0;
  if (!stand) BONES.forEach((b, i) => { if (/Thigh|Calf|Foot|Toe|Hip$|Pelvis/.test(b)) pose.q.set([0, 0, 0, 1], i * 4); }); // both legs alike on a chair
  const HEAD = { violin: [[0, 0, 1, -0.2], [0, 1, 0, 0.42], [1, 0, 0, 0.12]], cello: [[0, 1, 0, 0.12], [1, 0, 0, 0.2]], bass: [[0, 1, 0, 0.2], [1, 0, 0, 0.14]], flute: [[0, 0, 1, 0.12], [0, 1, 0, 0.28]], harp: [[0, 0, 1, -0.12], [0, 1, 0, 0.06], [1, 0, 0, 0.04]], listen: [[1, 0, 0, -0.12]], clap: [[1, 0, 0, -0.2]], clapUp: [[1, 0, 0, -0.16]], triangle: [[1, 0, 0, 0.02]] }; HEAD.viola = HEAD.violin;
  const turns = { ...legs, Head: HEAD[style] ?? [[1, 0, 0, 0.06]], ...(style === 'cello' ? { Spine01: [[1, 0, 0, 0.1]] } : {}) }; actor.apply(pose, { turns });
  const at = (n) => actor.spot(n), y0 = actor.floor, N = at('NeckTwist01'), hip = at('Hip'), sh = at('L_Upperarm').add(at('R_Upperarm')).multiplyScalar(0.5), M = head.localToWorld(mouth0.clone()), reachy = actor.long('L_Hand'), front = (x, y) => { const z = actor.front(x, y, { r: 0.7 }); return Number.isFinite(z) ? z : sh.z + 0.9; };
  let I = new THREE.Matrix4(), prop = () => new THREE.Matrix4(), hands = () => [], rest = new THREE.Matrix4(), lean = 0.05, fist = 0.55;
  const X = () => V().setFromMatrixColumn(I, 0), Y = () => V().setFromMatrixColumn(I, 1), Z = () => V().setFromMatrixColumn(I, 2), P = (x, y, z = 0) => V(x, y, z).applyMatrix4(I);
  const R = (to, point, palm, elbow) => ({ limb: 'R_Hand', to, point, palm, elbow }), L = (to, point, palm, elbow) => ({ limb: 'L_Hand', to, point, palm, elbow }), put = (v, ...w) => { v = v.clone(); for (let i = 0; i < w.length; i += 2) v.addScaledVector(w[i], w[i + 1]); return v; };
  const down = (dy, dz, tilt) => new THREE.Matrix4().makeTranslation(0, dy, dz).multiply(new THREE.Matrix4().makeTranslation(...arr(N))).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(...arr(N.clone().negate())));
  if (SPOT[style]) {
    const S = SPOT[style], up = style === 'violin' || style === 'viola';
    if (up) { const d = V(0.74, -0.06, 0.68), chin = V(N.x + 0.42, M.y - 0.62, M.z - 0.62); I = frameOf(chin, d, V(-0.36, 0.92, 0.14)); rest = down(-1.7, 0.5, 0.35); }
    else if (style === 'cello') { const o = V(0.12, y0 + 1.15, hip.z + 2.75); I = frameOf(o, V(0.62, N.y + 0.3, N.z + 0.45).sub(o), V(0, 0.2, 1)); rest = new THREE.Matrix4(); }
    else { const o = V(1.1, y0 + 1.35, hip.z + 2.1); I = frameOf(o, V(1.45, N.y + 0.5, N.z + 0.75).sub(o), V(-0.4, 0.1, 0.9)); rest = new THREE.Matrix4(); }
    const b = up ? Z().negate() : Z(), u = Y(), long = up ? [0.7, Math.min(3.3, reachy * 0.8)] : style === 'cello' ? [0.6, 3.1] : [0.6, 2.7], from = (p) => mix(long[0], long[1], p), touch = P(S.bridge[0] - S.body * 0.0 + S.body * 0.07, S.bridge[1]), frog = (p) => put(touch, b, -from(p)), nk = P(style === 'bass' ? S.neck[0] * 0.9 : S.neck[0], S.neck[1]);
    prop = (p) => frameOf(frog(p), b, u);
    if (up) hands = (p) => { const pt = put(V(), b, 0.72, u, -0.5); return [R(put(frog(p), u, 0.42, pt, -0.62), pt, u.clone().negate(), V(-1, -0.5 + 0.25 * p, 0.15)), L(put(nk, u, -0.72, Z(), 0.12, X(), 0.1), put(V(), u, 1, Z(), -0.15), X().negate(), V(0.35, -1, 0.35))]; };
    else hands = (p) => { const pt = put(V(), b, 0.75, u, -0.1).add(V(0, -0.45, 0)); return [R(put(frog(p), u, 0.4, pt, -0.6).add(V(0, 0.12, 0)), pt, V(0, -0.55, -0.7), V(-1, 0.1, -0.1)), L(put(nk, Z(), 0.62, u, 0.1), put(V(), Z(), -0.55, u, 0.7), put(V(), Z(), -0.8, u, -0.7), V(1, 0.0, 0.1))]; };
    lean = up ? 0.06 : 0.04;
  } else if (style === 'flute') { const d = V(-0.95, -0.17, 0.26); I = frameOf(M.clone().add(V(-0.02, -0.08, 0.16)), d, V(0, 1, 0)); rest = down(-1.9, 0.6, 0.3); const a = P(LONG.flute * 0.26, 0), e = P(LONG.flute * 0.6, 0);
    hands = () => [L(a.clone().add(V(0.25, -0.62, 0.42)), V(-0.35, 0.75, -0.35), V(-0.2, 0.2, -1), V(0.5, -1, 0.5)), R(e.clone().add(V(0.05, -0.78, -0.25)), V(-0.05, 0.85, 0.35), V(0.1, -0.1, 1), V(-0.7, -1, 0))]; }
  else if (style === 'oboe' || style === 'clarinet') { const d = V(0, style === 'oboe' ? -0.6 : -0.8, style === 'oboe' ? 0.8 : 0.6); I = frameOf(M.clone().add(V(0, -0.02, 0.05)), d, V(0, 0.7, 0.7)); rest = down(-1.5, 0.4, 0.3); const a = P(LONG[style] * 0.36, 0), e = P(LONG[style] * 0.66, 0);
    hands = () => [L(a.clone().add(V(0.42, -0.45, -0.52)), V(-0.3, 0.4, 0.8), V(-1, 0.1, -0.1), V(1, -0.7, 0)), R(e.clone().add(V(-0.42, -0.45, -0.52)), V(0.3, 0.4, 0.8), V(1, 0.1, -0.1), V(-1, -0.7, 0))]; }
  else if (style === 'bassoon') { const d = V(0.4, 0.9, 0.12); I = frameOf(V(), d, V(0.1, 0, -1)); const tip = P(LONG.bassoon * 0.655, 0.75, 0.5); I.setPosition(M.clone().add(V(0, -0.02, 0.08)).sub(tip)); rest = down(-0.5, 0.5, 0.05); const a = P(LONG.bassoon * 0.5, 0), e = P(LONG.bassoon * 0.24, 0);
    hands = () => [L(a.clone().add(V(0.5, -0.1, -0.35)), V(-0.5, 0.3, 0.75), V(-0.9, 0, -0.3), V(1, -0.6, 0)), R(e.clone().add(V(-0.5, 0.1, -0.4)), V(0.45, 0.1, 0.8), V(1, 0, -0.2), V(-1, -0.3, -0.2))]; }
  else if (style === 'horn') { I = new THREE.Matrix4().makeTranslation(...arr(M.clone().add(V(0, -0.02, 0.06)))); rest = down(-1.1, 0.5, 0.1); const a = P(-0.05, -1.25, 1.4), e = P(-1.6, -2.72, 0.15);
    hands = () => [L(a.clone().add(V(0.72, -0.35, -0.3)), V(-0.75, 0.35, 0.5), V(-0.5, 0.1, -0.7), V(1, -0.8, 0)), R(e.clone().add(V(-0.12, -0.42, -0.5)), V(0.35, 0.55, 0.65), V(0.8, 0, -0.5), V(-1, -0.3, -0.4))]; }
  else if (style === 'trumpet') { I = frameOf(M.clone().add(V(0, 0, 0.05)), V(0, -0.1, 1), V(0, 1, 0)); rest = down(-1.9, 0.3, 0.5); const a = P(LONG.trumpet * 0.46, -0.15);
    hands = () => [L(a.clone().add(V(0.36, -0.3, -0.62)), V(-0.1, 0.25, 0.9), V(-1, 0.1, 0), V(1, -0.6, 0)), R(a.clone().add(V(-0.34, 0.02, -0.68)), V(0.12, 0.2, 0.95), V(0.85, -0.45, 0), V(-1, -0.55, 0))]; }
  else if (style === 'trombone') { I = frameOf(M.clone().add(V(0, 0, 0.05)), V(-0.06, -0.2, 0.97), V(0, -1, 0)); rest = down(-1.7, 0.3, 0.45); const s = (p) => p * 1.5; prop = (p) => I.clone().multiply(new THREE.Matrix4().makeTranslation(s(p), 0, 0));
    hands = (p) => [L(P(0.62, 0.1, 0.2).add(V(0.35, -0.35, -0.55)), V(-0.15, 0.4, 0.85), V(-1, 0, 0), V(1, -0.6, 0)), R(P(LONG.trombone * 0.2 + s(p), 0, 0.2).add(V(-0.3, -0.35, -0.6)), V(0.2, 0.3, 0.9), V(0.9, 0.2, 0), V(-1, -0.5, 0))]; }
  else if (style === 'harp') { I = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(V(-0.95, y0, sh.z + 0.75)); hands = (p) => [L(V(0.2, sh.y - 0.6 + 0.5 * p, sh.z + 2.3 + 0.9 * (1 - p)), V(-0.35, 0.1, 0.9), V(-1, 0, 0.1), V(1, -0.2, 0)), R(V(-1.8, sh.y - 0.2 + 0.4 * (1 - p), sh.z + 2.2 + 0.9 * p), V(0.35, 0.1, 0.9), V(1, 0, 0.1), V(-1, -0.1, 0))]; lean = 0.03; fist = 0.3; }
  else if (style === 'mallets' || style === 'sticks') { const h = y0 + top / size, one = (s, k) => { const up = Math.max(0, k), w = V(s * 0.85, h + 0.75 + up * 0.7, sh.z + 1.75), d = V(-s * 0.18, -0.36 + up * 0.95, 0.9).normalize(); return { w, d }; }, K = (p) => [one(1, 1 - Math.min(1, Math.abs(p - 0) * 3)), one(-1, 1 - Math.min(1, Math.abs(p - 1) * 3))].map((x, i) => one(i ? -1 : 1, i ? Math.min(1, (1 - p) * 1.6) : Math.min(1, p * 1.6)));
    const stick = (p, i) => { const { w, d } = K(p)[i]; return frameOf(w.clone().addScaledVector(d, 0.55), d, V(0, 1, 0)); }; I = stick(0, 0); hands = (p) => K(p).map(({ w, d }, i) => (i ? R : L)(w, d, V(i ? 0.35 : -0.35, -1, 0), V(i ? -1 : 1, -0.5, -0.2))); prop = (p) => stick(p, 1); prop.first = (p) => stick(p, 0); fist = 0.95; lean = 0.03; }
  else if (style === 'triangle') { const top = V(1.05, M.y + 0.55, sh.z + 2.5); I = frameOf(top, V(0.95, 0, -0.3), V(0, 1, 0)); rest = down(-1.9, 0.2, 0.12); const w = (p) => V(mix(-1.1, -0.42, p), M.y - mix(1.1, 0.42, p), sh.z + mix(2.2, 2.35, p)), d = V(0.93, 0.05, 0.12).normalize(); prop = (p) => frameOf(w(p).addScaledVector(d, 0.75), d, V(0, 1, 0));
    hands = (p) => [L(top.clone().add(V(0.05, 0.42, -0.72)), V(-0.05, -0.1, 0.95), V(-0.2, -1, 0), V(1, -0.6, 0)), R(w(p), d.clone().add(V(0, -0.1, 0.25)), V(0.1, -1, 0.1), V(-1, -0.8, 0))]; fist = 0.85; }
  else if (style === 'clap' || style === 'clapUp') { const h = sh.y - 0.85, z = sh.z + 2.5; hands = (p) => { const x = mix(1.15, 0.2, p); return [L(V(x, h, z), V(-0.25, 0.65, 0.65), V(-1, 0, 0.05), V(1, -0.7, 0)), R(V(-x, h - 0.05, z), V(0.25, 0.65, 0.65), V(1, 0, 0.05), V(-1, -0.7, 0))]; }; rest = down(-1.6, 0.2, 0); fist = 0.05; lean = 0.02; }
  else if (style === 'listen') { hands = () => [L(V(1.0, hip.y + 0.75, hip.z + 2.0), V(-0.1, -0.1, 1), V(0, -1, 0), V(1, -0.2, -0.3)), R(V(-1.0, hip.y + 0.75, hip.z + 2.0), V(0.1, -0.1, 1), V(0, -1, 0), V(-1, -0.2, -0.3))]; fist = 0.15; }
  const NO = new THREE.Matrix4();
  // from the played place to the one at rest: the whole of it moves, hands and all
  const at_ = (up) => { if (up >= 1) return NO; const q0 = new THREE.Quaternion(), p0 = V(), s0 = V(); rest.decompose(p0, q0, s0); return new THREE.Matrix4().compose(p0.multiplyScalar(1 - up), new THREE.Quaternion().slerp(q0, 1 - up), V(1, 1, 1)); };
  return { style, seat: stand ? null : hip.y - y0 - 0.95, mouth: arr(M), stand,
    frame(p, up = 1, { more = {}, tilt = 0, k = 1 } = {}) { const D = at_(up), Q = new THREE.Quaternion().setFromRotationMatrix(D), way = (v) => (v ? arr(v.clone().applyQuaternion(Q)) : null), a = lean * (p - 0.5) * 2 * up + tilt;
      const spin = { ...turns, Waist: [...(turns.Waist ?? []), [0, 1, 0, SPOT[style] ? a * 0.6 : 0], [1, 0, 0, SPOT[style] ? 0 : a * 0.4]] }; for (const [b, l] of Object.entries(more)) spin[b] = [...(spin[b] ?? []), ...l];
      return { pose, extra: { fist, turns: spin, reach: hands(p).map((h) => ({ limb: h.limb, k, to: arr(h.to.clone().applyMatrix4(D)), point: way(h.point), palm: way(h.palm), elbow: arr(h.elbow) })) }, things: [D.clone().multiply(prop.first ? prop.first(p) : I), D.clone().multiply(prop(p))] }; } };
}

// ---- everybody else
const PH = 12, ROWS = PH + 1; // so many moments of a stroke, and one at rest
const HEAD_GLSL = `uniform highp sampler2D uMoves; uniform vec2 uPart[24]; uniform mat4 uBind, uRest; uniform vec3 uPivot; uniform vec4 uGaze; uniform float uSway, uHead; attribute vec4 skinIndex, skinWeight, aAt, aHow, aDress; attribute float aSkin; varying vec3 vRest; varying float vSkin; varying vec4 vDress;
  mat4 bone(float b, float row) { int x = int(b + 0.5) * 4, y = int(row + 0.5); return mat4(texelFetch(uMoves, ivec2(x, y), 0), texelFetch(uMoves, ivec2(x + 1, y), 0), texelFetch(uMoves, ivec2(x + 2, y), 0), texelFetch(uMoves, ivec2(x + 3, y), 0)); }
  mat4 limb(float row) { return bone(skinIndex.x, row) * skinWeight.x + bone(skinIndex.y, row) * skinWeight.y + bone(skinIndex.z, row) * skinWeight.z + bone(skinIndex.w, row) * skinWeight.w; }
  mat4 mixed(float from, vec2 s, float one) { float r = clamp(s.x, 0.0, 1.0) * ${PH - 1}.0, a = min(floor(r), ${PH - 2}.0), k = r - a; if (one < 0.0) return (limb(from + a) * (1.0 - k) + limb(from + a + 1.0) * k) * s.y + limb(from + ${PH}.0) * (1.0 - s.y); return (bone(one, from + a) * (1.0 - k) + bone(one, from + a + 1.0) * k) * s.y + bone(one, from + ${PH}.0) * (1.0 - s.y); }
  mat3 round_y(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  void act(inout vec3 p, inout vec3 n) { vec2 s = uPart[int(aHow.y + 0.5)]; s.x = clamp(s.x + 0.05 * sin(aHow.w * 40.0), 0.0, 1.0); mat4 m = mixed(aHow.x, s, -1.0); vec4 q = m * uBind * vec4(p, 1.0); vRest = (uRest * vec4(p, 1.0)).xyz; n = mat3(m) * (mat3(uBind) * n); p = q.xyz;
    float h = skinIndex.x == uHead ? skinWeight.x : 0.0; h += skinIndex.y == uHead ? skinWeight.y : 0.0; h += skinIndex.z == uHead ? skinWeight.z : 0.0; h += skinIndex.w == uHead ? skinWeight.w : 0.0;
    if (h > 0.0 && uGaze.w > 0.0) { vec3 c = (mixed(aHow.x, s, uHead) * vec4(uPivot, 1.0)).xyz; vec2 d = uGaze.xz - aAt.xz; float a = atan(d.x, d.y) - aAt.w; a = clamp(mod(a + 3.14159, 6.28318) - 3.14159, -1.35, 1.35) * uGaze.w * smoothstep(0.0, 0.5, uGaze.w * 1.5 - fract(aHow.w * 7.3) * 0.5) * h; mat3 T = round_y(a); p = c + T * (p - c); n = T * n; }
    float w = uSway * sin(aHow.w * 6.28 + uSway * 0.0 + uGaze.y * 0.0); p.x += p.y * p.y * 0.0009 * w; mat3 T = round_y(aAt.w); p = T * (p * aHow.z) + aAt.xyz; n = T * n; vSkin = aSkin; vDress = aDress; }`;
function bendBy(m, uniforms, dress, flat = false) { // flat: a shadow, it has no normals
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD_GLSL}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vec3 transformed = position; act(transformed, objectNormal);').replace('#include <begin_vertex>', !flat ? '' : 'vec3 transformed = position; vec3 unusedN = vec3(0.0, 1.0, 0.0); act(transformed, unusedN);');
    if (dress) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying float vSkin; varying vec4 vDress; uniform vec4 uChest;').replace('#include <map_fragment>', `#include <map_fragment>
      { float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), k = 1.0 - smoothstep(0.35, 0.75, vSkin), y = (vRest.y - uChest.x) / (uChest.y - uChest.x), x = abs(vRest.x - uChest.z); vec3 cloth = vDress.rgb * (0.55 + 1.5 * lum) + 0.004;
        float open = mix(0.02, 0.11, clamp(y, 0.0, 1.0)) * uChest.w, front = step(0.25, vRest.z) * step(0.0, y) * step(y, 1.06) * vDress.a, shirt = front * (1.0 - smoothstep(open - 0.03, open, x)); cloth = mix(cloth, vec3(0.78, 0.77, 0.74) * (0.8 + 0.4 * lum), shirt);
        float bow = front * step(abs(y - 0.97), 0.035 + 0.05 * smoothstep(0.0, 0.5, x)) * step(x, 0.5); cloth = mix(cloth, vec3(0.92), bow); diffuseColor.rgb = mix(diffuseColor.rgb, cloth, k); }`); };
  m.customProgramCacheKey = () => `concert${dress ? 1 : 0}`; return m;
}

export async function createPlayers(scene, list, { around, light = false, step = async () => {} } = {}) {
  await loadMore(); const root = new THREE.Group(); scene.add(root); const parts = [...new Set(list.map((l) => l.part))]; if (parts.length > 24) throw new Error('too many sections');
  const uni = { uPart: { value: parts.map(() => new THREE.Vector2(0, 1)).concat(Array.from({ length: 24 - parts.length }, () => new THREE.Vector2(0, 1))) }, uGaze: { value: new THREE.Vector4() }, uSway: { value: 0 } }, groups = [], seats = [], kinds = [...new Set(list.map((s) => s.who))], map = wood(), v = V(), built = new Map(); let done = 0;
  const makes = (style) => { if (!built.has(style)) built.set(style, ['clap', 'clapUp', 'listen'].includes(style) ? null : build(style)); return built.get(style); };
  for (const who of kinds) {
    const mine = list.filter((s) => s.who === who), home = new THREE.Group(), c = await buildTextured(home, who, { small: true }), actor = createActor(c), sk = c.model.skeleton, B = sk.bones.length, styles = [...new Set(mine.map((s) => s.style))], W = B + 2, data = new Float32Array(styles.length * ROWS * W * 16), m = new THREE.Matrix4(), size = SIZES[who] ?? 0.96, seat = {}, inv = sk.boneInverses, H = sk.bones.findIndex((b) => b.name === 'Head');
    const restAt = V().setFromMatrixPosition(m.copy(inv[H]).invert()), I0 = sk.bones.findIndex((b) => b.name === 'Hip'); actor.home(); home.updateMatrixWorld(true); const toRest = new THREE.Matrix4().multiplyMatrices(sk.bones[I0].matrixWorld, inv[I0]).multiply(c.model.bindMatrix), restHead = actor.spot('Head'), restHip = actor.spot('Hip');
    styles.forEach((st, i) => { actor.home(); const h = hold(c, actor, st, { size }); seat[st] = h.seat; for (let r = 0; r < ROWS; r++) { const f = h.frame(r < PH ? r / (PH - 1) : 0.35, r < PH ? 1 : 0); actor.apply(f.pose, f.extra); const o = (i * ROWS + r) * W; for (let b = 0; b < B; b++) { m.multiplyMatrices(sk.bones[b].matrixWorld, inv[b]); m.elements[13] -= actor.floor * m.elements[15]; m.toArray(data, (o + b) * 16); } f.things.forEach((t, k) => { m.copy(t); m.elements[13] -= actor.floor; m.toArray(data, (o + B + k) * 16); }); } });
    const tex = new THREE.DataTexture(data, W * 4, styles.length * ROWS, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    for (const s of mine) if (seat[s.style] !== null) seats.push({ p: s.p, yaw: s.yaw, h: seat[s.style] * size * (s.size ?? 1), part: s.part });
    const src = c.model.geometry, own = { ...uni, uMoves: { value: tex }, uBind: { value: c.model.bindMatrix.clone() }, uPivot: { value: restAt }, uRest: { value: toRest }, uHead: { value: H }, uChest: { value: new THREE.Vector4(restHip.y + 0.5, restHead.y - 0.55, restHead.x, 5.2) } };
    // what is skin and hair stays as it is, the rest is evening dress: by the bones
    const bare = new Set(sk.bones.map((b, i) => [b.name, i]).filter(([n]) => /Head|Eye|Jaw|Hand|Index|Mid\d|Ring|Pinky|Thumb/.test(n)).map(([, i]) => i)), skin = (g) => { const I = g.attributes.skinIndex, S = g.attributes.skinWeight, out = new Float32Array(I.count); for (let i = 0; i < I.count; i++) for (let k = 0; k < 4; k++) if (bare.has(I.getComponent(i, k))) out[i] += S.getComponent(i, k); g.setAttribute('aSkin', new THREE.BufferAttribute(out, 1)); return g; };
    const put = (geo, those, mat, part, dress, cast = true) => { const g = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = 0; const all = [], A = (k, n, f) => { const d = new Float32Array(those.flatMap(f)), b = new THREE.InstancedBufferAttribute(d.slice(), n); g.setAttribute(k, b); all.push({ data: d, b, n }); };
      A('aAt', 4, (s) => [...s.p, s.yaw]); A('aHow', 4, (s) => [styles.indexOf(s.style) * ROWS, parts.indexOf(s.part), size * (s.size ?? 1), s.seed ?? 0]); A('aDress', 4, (s) => (s.dress === 'tails' || !s.dress ? [0.016, 0.016, 0.02, 1] : [...s.dress, s.shirt ?? 0]));
      const o = new THREE.Mesh(g, bendBy(mat, own, dress)); o.customDepthMaterial = bendBy(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), own, false, true); o.customDepthMaterial.customProgramCacheKey = () => 'concert-depth'; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = true; o.userData = { who, part }; root.add(o); groups.push({ g, o, all, list: those, part }); return o; };
    const cloth = () => new THREE.MeshStandardMaterial({ map: c.model.material.map, roughness: 0.62, metalness: 0, envMap: around, envMapIntensity: 0.55 });
    skin(src); put(src, mine, cloth(), 'whole', true); put(skin(thin(src, light ? 24 : 36)), mine, cloth(), 'light', true, false);
    for (const st of styles) { const G = makes(st); if (!G) continue; const g = G.clone(), n = g.attributes.position.count, bi = new Float32Array(n * 4), bw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { bi[i * 4] = B + g.attributes.aProp.getX(i); bw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4)); g.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.deleteAttribute('aProp');
      put(g, mine.filter((s) => s.style === st), thingMaterial(map, around, true), 'thing', false); const o = groups.at(-1).o; o.material.onBeforeCompile = shine(o.material.onBeforeCompile, new THREE.Matrix4()); groups.at(-1).unbound = true; }
    await step(++done / kinds.length, 'The orchestra…');
  }

  const sort = (cam, { far = 1e9, near = light ? 24 : 46 } = {}) => { const e = cam.position; cam.getWorldDirection(v); const flat = Math.hypot(v.x, v.z), wide = Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect) * 1.2, all = flat < 0.7, wx = v.x / flat, wz = v.z / flat;
    for (const G of groups) { let k = 0; G.list.forEach((s, i) => { const x = s.p[0] - e.x, y = s.p[1] + 5 - e.y, z = s.p[2] - e.z, d = Math.hypot(x, y, z), on = x * wx + z * wz, off = Math.abs(x * wz - z * wx); if (d > far || (!all && (on < -9 || off > Math.max(0, on) * wide / flat + 13))) return; if (G.part === 'whole' ? d > near : G.part === 'light' ? d <= near : false) return; for (const { data, b, n } of G.all) for (let c = 0; c < n; c++) b.array[k * n + c] = data[i * n + c]; k++; }); G.g.instanceCount = k; G.o.visible = k > 0; for (const a of G.all) a.b.needsUpdate = true; } };
  return { root, seats, parts, groups, uni, map, sort, show(state = {}, { gaze = null } = {}) { parts.forEach((p, i) => { const s = state[p] ?? [0, 0]; uni.uPart.value[i].set(s[0], s[1]); }); if (gaze) uni.uGaze.value.set(...gaze); else uni.uGaze.value.w = 0; } };
}
// what the instruments are made of: one material, each corner says how much metal it is
export function thingMaterial(map, around, bent = false) { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: 1, roughness: 1, envMap: around, envMapIntensity: 1.1, side: THREE.DoubleSide }); if (!bent) { m.onBeforeCompile = shine(() => {}); m.customProgramCacheKey = () => 'concert-thing'; } return m; }
const shine = (was, noBind) => (s) => { was(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMR; varying vec2 vMR;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMR = aMR;'); if (noBind) { s.uniforms.uBind = { value: noBind }; } s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;'); };
export const BOW_LONG = BOW;
