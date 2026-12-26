// Makes the gear pieces (gear.js) in the size of one body and puts them where they sit on it at rest
// (docs/gear.md). wear.js hangs them on the bones, dots.js turns them into dots.
//   measure(c)                          c: what buildTextured or buildRigged returns, still at rest and unmoved
//   makePiece(id, who, body, glow, o)   -> { parts, shine(), tick(t), scale(k) }
//        parts   [{ object, bone, soft, hang, float }], each object placed in the world at rest
//                soft: [joint, arm bone] a shoulder pad, which goes half the way with the arm
//                hang: it swings free and stays upright; float: it flies beside the body (no bone)
//        fit(n)  puts it off its own place by n (fit.js); made with what fits.js has for this character
//        shine() after glow.value (a THREE.Color) changed; o.crest: the Wing's crest for the banner
// Every model file is upright with its front to +z; a pad's outer side is +x, a thing for the hand stands on
// its end with the grip at `grip` and is 1 long (bake-piece.mjs).
import * as THREE from 'three';
import { loadGlb } from '../sample.js';
import { highlightMaterial } from '../cast/build-textured.js';
import { GEAR, FIT } from './gear.js';
import { FITS } from './fits.js';
import { baseOf, placePart } from './fit.js';
import { christmas } from './christmas.js';

const V = (...a) => new THREE.Vector3(...a);

export function measure(c) {
  const skin = c.model ?? c.mesh, bones = Object.fromEntries(c.mesh.skeleton.bones.map((b) => [b.name, b]));
  c.mesh.updateWorldMatrix(true, false); skin.updateWorldMatrix(true, false);
  const at = (n) => bones[n].getWorldPosition(V());
  const P = skin.geometry.attributes.position, M = skin.matrixWorld, v = V(), pts = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(pts, i * 3);
  const range = (keep, axis) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < pts.length; i += 3) if (keep(pts[i], pts[i + 1], pts[i + 2])) { lo = Math.min(lo, pts[i + axis]); hi = Math.max(hi, pts[i + axis]); } return [lo, hi]; };
  const [nx, ny, nz] = c.nose, eye = ny + (c.R.texFace?.eye ?? 0.27);
  const deep = Math.max(0.75, c.R.texFace?.depth ?? 0); // the eyes of a long muzzle lie far behind its nose
  const [left, right] = range((x, y, z) => Math.abs(y - eye) < 0.05 && Math.abs(x - nx) < 0.9 && z > nz - deep, 0);
  const width = Math.min(right - left, 1), mid = right - left > 1 ? nx : (left + right) / 2; // loose hair beside the face is not face
  const shoulders = at('L_Upperarm').distanceTo(at('R_Upperarm'));
  // the top of each shoulder, straight above the arm's joint (a collar or loose hair higher up does not count)
  const joint = { L: at('L_Upperarm'), R: at('R_Upperarm') };
  const top = Object.fromEntries(['L', 'R'].map((S) => { const j = joint[S], hi = range((x, y, z) => Math.hypot(x - j.x, z - j.z) < 0.22, 1)[1]; return [S, Math.min(hi, j.y + shoulders * 0.3)]; }));
  // the right hand's grip: the middle of the closed fist, the line across the knuckles (to the thumb), the fingers' way
  const f1 = at('R_Index1'), f4 = at('R_Pinky1'), wrist = at('R_Hand'), knuckles = f1.clone().add(f4).multiplyScalar(0.5);
  const along = knuckles.clone().sub(wrist).normalize(), across = f1.clone().sub(f4), broad = across.length(); across.addScaledVector(along, -across.dot(along)).normalize();
  const palm = across.clone().cross(along).normalize(); if (palm.dot(at('R_Thumb3').sub(f1)) < 0) palm.negate();
  const lift = Math.max(broad, 0.3) * 0.42;
  return {
    bones, range, joint, top, shoulders, spine: at('Spine02'), root: c.highlights?.parent ?? null, h: c.h,
    face: { x: mid, y: eye, width, front: range((x, y) => Math.abs(y - eye) < 0.06 && Math.abs(x - mid) < width * 0.3, 2)[1] },
    hand: { at: knuckles.clone().addScaledVector(palm, lift).addScaledVector(along, lift * 0.3), across, along, palm },
  };
}

// how far a made piece stands over the body's own top, at rest (asked before it hangs on a bone): room for the picture
export const over = (m, body) => { body.high ??= body.range(() => true, 1)[1]; return Math.max(0, ...m.parts.map((p) => new THREE.Box3().setFromObject(p.object).max.y - body.high)); };

// glowing dots at points [[x, y, z], ...]; bright: how strong; colour: its own, else the glow
function dotCloud(points, size, glow, { colour = null, bright = 1.3 } = {}) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(points.length * 3), 3));
  const mat = highlightMaterial(); mat.uniforms.uSize.value = size;
  const dots = new THREE.Points(geo, mat); dots.frustumCulled = false; const own = colour && new THREE.Color(colour);
  const shine = () => { const a = geo.attributes.aCol, k = own ?? glow.value; for (let i = 0; i < a.count; i++) a.setXYZ(i, k.r * bright, k.g * bright, k.b * bright); a.needsUpdate = true; };
  shine();
  return { dots, shine, uScale: mat.uniforms.uScale };
}
const piece = (parts, clouds = [], more = {}) => ({ parts, shine() { for (const c of clouds) c.shine(); more.shine?.(); }, tick: more.tick ?? (() => {}), scale(k) { for (const c of clouds) c.uScale.value = k; } });

// The lights of a piece shine. No `lamp`: what is clearly blue on grey steel takes the glow colour. `lamp`: [from, to] in
// degrees of hue, what has that colour glows as it is; 'white': what is white burns amber; 'none': no lights; 'glass': what is pale takes the glow colour (dots.js only). `all`: the whole piece takes the glow colour (crystals).
function lights(material, glow, { lamp = null, all = false }) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow; sh.uniforms.uLamp = { value: new THREE.Vector2(...(Array.isArray(lamp) ? lamp : [0, 0])) };
    const on = lamp === 'white' ? 'isLight = smoothstep(0.35, 0.6, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.45, 0.06), isLight);' : all ? 'isLight = 1.0; diffuseColor.rgb = uGlow * (0.25 + 1.5 * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));'
      : lamp ? `{ vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), d = mx - min(c.r, min(c.g, c.b)), h = d <= 0.0 ? -1.0 : 60.0 * (mx == c.r ? mod((c.g - c.b) / d, 6.0) : mx == c.g ? (c.b - c.r) / d + 2.0 : (c.r - c.g) / d + 4.0);
          isLight = step(uLamp.x, h) * step(h, uLamp.y) * smoothstep(0.5, 0.75, d / max(mx, 1e-4)) * smoothstep(0.12, 0.4, mx); }`
        : 'isLight = smoothstep(0.05, 0.16, diffuseColor.b - diffuseColor.r); diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, isLight);';
    sh.fragmentShader = 'uniform vec3 uGlow; uniform vec2 uLamp; float isLight = 0.0;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n ${on}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += ${lamp || all ? 'diffuseColor.rgb' : 'uGlow'} * isLight * ${all ? '0.55' : '1.2'};`);
  };
  material.customProgramCacheKey = () => `gear-lights-${all ? 'all' : lamp === 'white' ? 'white' : lamp ? 'lamp' : 'blue'}`;
}
async function model(G, glow) {
  const g = await loadGlb(new URL(`./models/${G.model}`, import.meta.url).href);
  g.traverse((o) => { if (o.isMesh) lights(o.material, glow, G.lamp === 'glass' ? {} : G.lamp === 'none' ? { lamp: [0, 0] } : G); });
  return g;
}
const sizeOf = (o) => new THREE.Box3().setFromObject(o).getSize(V());

const PLACE = {
  // the flat side to +z, on the back, also over what is there already
  back(g, G, F, body) {
    g.scale.setScalar(body.shoulders * G.size * (F.size ?? 1)); g.updateMatrixWorld(true);
    const s = sizeOf(g), y = body.spine.y + (F.up ?? 0) + (G.up ?? 0) * body.shoulders, x = body.spine.x, wide = G.plate ?? 1; // plate: how much of it lies on the back
    const [back] = body.range((px, py) => Math.abs(px - x) < s.x * 0.3 * wide && Math.abs(py - y) < s.y * 0.4 * wide, 2);
    g.position.set(x, y, back - s.z / 2 + G.sink - (F.out ?? 0));
    return [{ object: g, bone: 'Spine02' }];
  },
  // round the head (crown) or before one eye (lens): x, y, z in face widths from between the eyes
  head(g, G, F, body) {
    const w = body.face.width * (F.size ?? 1), [x, y, z] = G.at;
    g.scale.setScalar(w * G.size); g.position.set(body.face.x + x * w, body.face.y + y * w + (F.up ?? 0), body.face.front + z * w - (F.out ?? 0)); g.rotation.x = -(G.lean ?? 0);
    return [{ object: g, bone: 'Head' }];
  },
  // the left one as made, the right one its mirror
  shoulders(g, G, F, body) {
    const w = body.shoulders * G.size * (F.size ?? 1), one = (S, o) => {
      const s = S === 'L' ? 1 : -1; o.scale.set(w * s, w, w); o.rotation.z = -s * (G.lean ?? 0.3) ;
      o.position.set(body.joint[S].x + s * (G.out ?? 0) * w, body.top[S] + (G.up ?? 0) * w + (F.up ?? 0), body.joint[S].z + (F.out ?? 0));
      return { object: o, bone: `${S}_Clavicle`, soft: [body.joint[S], `${S}_Upperarm`] };
    };
    return F.only ? [one(F.only, g)] : [one('L', g), one('R', g.clone())];
  },
  // in the right fist: standing on the line across the knuckles, tilted towards where the fingers point
  hand(g, G, F, body) {
    const { hand } = body, a = (G.tilt ?? 0) * Math.PI / 180, y = hand.across.clone().multiplyScalar(Math.cos(a)).addScaledVector(hand.along, Math.sin(a)).normalize(), x = hand.palm.clone(), z = x.clone().cross(y);
    const k = body.h * G.size * (F.size ?? 1), o = new THREE.Group(); g.position.y = -(G.grip ?? 0); if (G.turn) g.rotation.y = G.turn; o.add(g); o.scale.setScalar(k); o.position.copy(hand.at);
    if (!G.hang) o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    return [{ object: o, bone: 'R_Hand', hang: !!G.hang }];
  },
  // flying beside the left ear
  beside(g, G, F, body) {
    const k = body.shoulders * G.size; g.scale.setScalar(k); g.rotation.y = G.turn ?? 0;
    g.position.set(body.joint.L.x + body.shoulders * 0.52 * (F.size ?? 1), body.face.y + 0.15 + (F.up ?? 0), body.joint.L.z + 0.35);
    return [{ object: g, bone: null, float: true }];
  },
};

// ---- the pieces drawn here, with no file ----
const glass = (o) => new THREE.MeshStandardMaterial({ metalness: 0.4, roughness: 0.15, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
const steel = (o) => new THREE.MeshStandardMaterial({ color: 0x565e70, metalness: 0.25, roughness: 0.42, ...o });
const DRAWN = {
  // a band of see-through glass round the eyes with three rows of dots
  visor(body, glow, { fit = {} } = {}) {
    const width = body.face.width * (fit.size ?? 1), g = new THREE.Group(), r = width * 0.56, tall = width * 0.17, arc = 1.25, pos = [], N = 27;
    for (let row = -1; row <= 1; row++) for (let i = 0; i < N; i++) { const a = ((i + (row ? 0.5 : 0)) / (N - 0.5) * 2 - 1) * arc * 0.98; pos.push([Math.sin(a) * r * 1.015, row * tall * 0.34, Math.cos(a) * r * 1.015]); }
    const c = dotCloud(pos, width * 0.055, glow);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 40, 1, true, -arc, arc * 2), glass({ color: 0x0a0e1f, opacity: 0.42 })), c.dots); g.position.set(body.face.x, body.face.y + (fit.up ?? 0), body.face.front - r * 0.93 + (fit.out ?? 0));
    return piece([{ object: g, bone: 'Head' }], [c]);
  },
  // Ivan's halo: rings and rays of golden dots standing behind the head
  sunburst(body, glow) {
    const w = body.face.width, g = new THREE.Group(), ring = [], rays = [], TAU = Math.PI * 2;
    for (const [r, n] of [[1.12, 58], [1.23, 64]]) for (let i = 0; i < n; i++) ring.push([Math.cos(i / n * TAU) * r * w, Math.sin(i / n * TAU) * r * w, 0]);
    for (let i = 0; i < 32; i++) for (let j = 0, n = i % 4 === 0 ? 6 : i % 2 ? 2 : 4; j < n; j++) { const a = i / 32 * TAU, r = 1.38 + j * 0.09; rays.push([Math.cos(a) * r * w, Math.sin(a) * r * w, 0]); }
    const a = dotCloud(ring, w * 0.1, glow, { colour: '#ffc84a', bright: 1.5 }), b = dotCloud(rays, w * 0.085, glow, { colour: '#ffb02e', bright: 1.2 });
    g.add(a.dots, b.dots); g.position.set(body.face.x, body.face.y + w * 0.12, body.face.front - w * 1.35);
    return piece([{ object: g, bone: 'Head' }], [a, b], { tick(t) { b.dots.rotation.z = t * 0.12; } });
  },
  // Delinda's crystals, floating in an arc over the head
  mindcrown(body, glow) {
    const w = body.face.width, g = new THREE.Group(), shape = new THREE.OctahedronGeometry(1, 0), gems = [], dust = [], N = 9;
    const mats = [0, 1].map(() => new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.12, flatShading: true, transparent: true, opacity: 0.88, emissiveIntensity: 0.55 }));
    for (let i = 0; i < N; i++) {
      const a = (i / (N - 1) * 2 - 1) * 1.45, big = 1 - Math.abs(a) * 0.28, m = new THREE.Mesh(shape, mats[i % 2]), r = w * 1.36;
      m.scale.set(w * 0.11 * big, w * 0.28 * big, w * 0.11 * big); m.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); m.rotation.z = -a; m.userData.at = m.position.clone(); gems.push(m); g.add(m);
      if (i < N - 1) for (const k of [0.36, 0.64]) { const b = a + k * 2.9 / (N - 1); dust.push([Math.sin(b) * r, Math.cos(b) * r, 0]); }
    }
    const c = dotCloud(dust, w * 0.075, glow); g.add(c.dots); g.position.set(body.face.x, body.face.y + w * 0.05, body.face.front - w * 0.75);
    const shine = () => { const one = glow.value, two = one.clone().offsetHSL(0.17, 0, 0); mats.forEach((m, i) => { m.color.copy(i ? two : one); m.emissive.copy(i ? two : one); }); }; shine();
    return piece([{ object: g, bone: 'Head' }], [c], { shine, tick(t) { gems.forEach((m, i) => { m.position.copy(m.userData.at).multiplyScalar(1 + 0.035 * Math.sin(t * 1.6 + i * 1.3)); m.rotation.y = t * 0.7 + i; }); } });
  },
  // a pole on the back, the cloth with the Wing's crest beside the head
  async banner(body, glow, { crest = null } = {}) {
    const [{ crestCanvas }, { crestFrom }] = await Promise.all([import('../../../games/lms/crest.js'), import('../../../games/lms/wings.js')]);
    const s = body.shoulders, g = new THREE.Group(), wide = s * 0.72, tall = s * 1.2, high = body.face.y + body.face.width * 1.15 + s * 0.31 - body.spine.y; // the cloth hangs beside the head
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.022, s * 0.022, high, 12), steel()), bar = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.018, s * 0.018, wide * 1.08, 10), steel()), foot = new THREE.Mesh(new THREE.BoxGeometry(s * 0.3, s * 0.42, s * 0.09), steel());
    pole.position.y = high / 2 - s * 0.25; bar.rotation.z = Math.PI / 2; bar.position.set(wide * 0.52, high - s * 0.31, 0);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 448; const x = cv.getContext('2d');
    x.fillStyle = '#24357a'; x.fillRect(0, 0, 256, 448); x.fillStyle = '#141c3c'; x.fillRect(0, 0, 14, 448); x.fillRect(242, 0, 14, 448);
    x.drawImage(crestCanvas(crest ?? crestFrom(7), 200), 28, 84, 200, 200);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(wide, tall, 8, 10), rest = Float32Array.from(geo.attributes.position.array), P = geo.attributes.position; geo.translate(0, 0, 0);
    { const U = geo.attributes.uv; for (let i = 0; i < P.count; i++) if (U.getY(i) < 0.01) { rest[i * 3 + 1] += Math.abs(U.getX(i) - 0.5) * -0.22 * s + 0.11 * s; } } // the lower edge: two tails
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.85, side: THREE.DoubleSide })); cloth.position.set(wide * 0.52, high - s * 0.31 - tall / 2, 0); cloth.frustumCulled = false;
    const edge = []; for (let i = 0; i <= 14; i++) edge.push([wide * (0.02 + i / 14), high - s * 0.31, s * 0.03]);
    const c = dotCloud(edge, s * 0.05, glow); g.add(pole, bar, foot, cloth, c.dots);
    const tick = (t) => { for (let i = 0; i < P.count; i++) { const down = 0.5 - rest[i * 3 + 1] / tall; P.setXYZ(i, rest[i * 3], rest[i * 3 + 1], Math.sin(t * 2.1 - down * 4 + rest[i * 3] * 2) * 0.09 * s * Math.max(0, down)); } P.needsUpdate = true; geo.computeVertexNormals(); }; tick(0);
    const bx = body.joint.L.x * 0.62 + body.spine.x * 0.38, [back] = body.range((px, py) => Math.abs(px - body.spine.x) < s * 0.3 && Math.abs(py - body.spine.y) < s * 0.25, 2);
    g.position.set(bx, body.spine.y, back - s * 0.06);
    return piece([{ object: g, bone: 'Spine02' }], [c], { tick });
  },
  // a steel grip and a beam of the glow colour, dots running along it
  blade(body, glow) {
    const G = GEAR.blade, L = body.h * G.size, r = L * 0.016, g = new THREE.Group(), hilt = L * 0.2, beam = L - hilt, dots = [];
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.3, hilt, 16), steel()), guard = new THREE.Mesh(new THREE.BoxGeometry(r * 7, r * 1.6, r * 2.6), steel({ color: 0x6a7388 }));
    const light = new THREE.MeshBasicMaterial(), core = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.62, beam, 6, 12), light), veil = new THREE.Mesh(new THREE.CapsuleGeometry(r * 1.5, beam, 6, 16), glass({ opacity: 0.3, metalness: 0, roughness: 1, emissiveIntensity: 0.9, side: THREE.FrontSide }));
    guard.position.y = hilt / 2; core.position.y = veil.position.y = hilt / 2 + beam / 2;
    for (let i = 0; i < 46; i++) for (const k of [0, Math.PI]) { const a = i * 0.7 + k; dots.push([Math.cos(a) * r * 1.6, hilt / 2 + (i + 0.5) / 46 * beam, Math.sin(a) * r * 1.6]); }
    const c = dotCloud(dots, L * 0.019, glow); g.add(grip, guard, core, veil, c.dots);
    const shine = () => { light.color.copy(glow.value).lerp(new THREE.Color(1, 1, 1), 0.55); veil.material.color.copy(glow.value); veil.material.emissive.copy(glow.value); }; shine();
    const h = body.hand, a = G.tilt * Math.PI / 180, y = h.across.clone().multiplyScalar(Math.cos(a)).addScaledVector(h.along, Math.sin(a)).normalize(), z = h.palm.clone().cross(y);
    g.userData.length = hilt / 2 + beam; // from the grip to its end, for the trail it leaves in a fight (games/brawl/gear-fx.js)
    g.position.copy(h.at); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(h.palm, y, z));
    return piece([{ object: g, bone: 'R_Hand' }], [c], { shine });
  },
};

// Doge's chart: a small projector on the back, candles of light climbing behind the shoulders, a line of dots over them to a golden moon
DRAWN.moon = (body, glow) => {
  const s = body.shoulders, g = new THREE.Group(), pack = new THREE.Mesh(new THREE.BoxGeometry(s * 0.42, s * 0.3, s * 0.1), steel()), eye = new THREE.Mesh(new THREE.BoxGeometry(s * 0.34, s * 0.04, s * 0.03), new THREE.MeshBasicMaterial());
  eye.position.set(0, s * 0.13, -s * 0.05); g.add(pack, eye);
  const light = (hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.7, roughness: 0.4, transparent: true, opacity: 0.86 }), up = light(0x3fd6a0), down = light(0xf0605a);
  // each candle: where its body starts and ends (in shoulders, over the pack); a falling one is red
  const base = body.face.y - body.spine.y - s * 0.3, C = [[-0.5, -0.3], [-0.3, -0.1], [-0.08, -0.24], [-0.24, 0.02], [0.02, 0.24], [0.24, 0.1], [0.1, 0.46]], wide = s * 0.17, sticks = [], line = [];
  const box = new THREE.BoxGeometry(1, 1, 1), at = (i) => (i - 3) * s * 0.34;
  C.forEach(([a, b], i) => {
    const m = new THREE.Mesh(box, b > a ? up : down), wick = new THREE.Mesh(box, m.material), mid = base + (a + b) / 2 * s, tall = Math.abs(b - a) * s;
    m.scale.set(wide, tall, wide * 0.5); m.position.set(at(i), mid, 0); wick.scale.set(s * 0.018, tall + s * 0.16, s * 0.018); wick.position.copy(m.position); sticks.push([m, wick, tall]); g.add(m, wick);
  });
  const moonAt = V(at(6) + s * 0.1, base + s * 0.8, 0), knots = [V(at(0) - s * 0.1, base - s * 0.36, 0), ...C.map(([a, b], i) => V(at(i), base + (Math.max(a, b) + 0.13) * s, 0)), moonAt];
  const way = new THREE.CatmullRomCurve3(knots); for (let i = 0; i < 52; i++) line.push(way.getPoint(i / 56).add(V(0, 0, s * 0.05)).toArray());
  const c = dotCloud(line, s * 0.05, glow), R = s * 0.17, moon = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc84a, emissive: 0xb87410, emissiveIntensity: 0.55, roughness: 0.55 }), pit = new THREE.MeshStandardMaterial({ color: 0xc98a1e, roughness: 0.8 });
  moon.add(new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), gold));
  for (const [a, b, r] of [[0.3, 0.4, 0.3], [-0.6, 0.1, 0.22], [0.1, -0.5, 0.2], [2.4, 0.3, 0.32], [3.4, -0.3, 0.24], [4.4, 0.5, 0.2]]) { const d = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), p = new THREE.Mesh(new THREE.CylinderGeometry(R * r, R * r, R * 0.06, 20), pit); p.position.copy(d).multiplyScalar(R * 0.96); p.quaternion.setFromUnitVectors(V(0, 1, 0), d); moon.add(p); }
  const halo = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; halo.push([Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35, 0]); }
  const h = dotCloud(halo, s * 0.045, glow, { colour: '#ffc84a', bright: 1.4 }); moon.position.copy(moonAt); g.add(c.dots, h.dots, moon); h.dots.position.copy(moonAt);
  const shine = () => eye.material.color.copy(glow.value); shine();
  const low = body.spine.y - s * 0.22, [back] = body.range((px, py) => Math.abs(px - body.spine.x) < s * 0.22 && Math.abs(py - low) < s * 0.16, 2); // under the hood
  pack.position.y = -s * 0.22; eye.position.y -= s * 0.22; for (const o of [pack, eye]) o.position.z += s * 0.1;
  g.position.set(body.spine.x, body.spine.y, back - s * 0.14);
  return piece([{ object: g, bone: 'Spine02' }], [c, h], { shine, tick(t) {
    sticks.forEach(([m, wick, tall], i) => { const k = 1 + 0.12 * Math.sin(t * 1.7 + i * 1.9); m.scale.y = tall * k; wick.scale.y = (tall + s * 0.16) * (2 - k); });
    moon.rotation.y = t * 0.5; moon.position.y = h.dots.position.y = moonAt.y + Math.sin(t * 1.3) * s * 0.03;
  } });
};

// a round spot of dots, rings from the middle out
const disc = (r, gap, z = () => 0) => { const out = [[0, 0, z(0)]]; for (let k = 1; k * gap <= r; k++) for (let i = 0, n = Math.round(k * 6.28); i < n; i++) { const a = i / n * Math.PI * 2 + k; out.push([Math.cos(a) * k * gap, Math.sin(a) * k * gap, z(k * gap)]); } return out; };
// a steel ball, a dark socket, a red iris of dots round the pupil
DRAWN.eye = (body, glow) => {
  const R = body.shoulders * GEAR.eye.size / 2, g = new THREE.Group(), open = 0.62, dark = new THREE.MeshStandardMaterial({ color: 0x07090f, roughness: 0.25, metalness: 0.2 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28, 0, Math.PI * 2, open, Math.PI - open), steel({ side: THREE.DoubleSide })), lid = new THREE.Mesh(new THREE.TorusGeometry(R * Math.sin(open), R * 0.07, 12, 40), steel({ color: 0x8a94a8 })), socket = new THREE.Mesh(new THREE.SphereGeometry(R * 0.93, 32, 20), dark);
  ball.rotation.x = Math.PI / 2; lid.position.z = R * Math.cos(open); g.add(ball, lid, socket);
  for (const a of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.26, R * 0.3, R * 0.16, 20), steel({ color: 0x8a94a8 })); m.rotation.z = Math.PI / 2; m.position.x = a * R * 0.98; g.add(m); }
  const z = (r) => Math.sqrt(R * R * 0.93 * 0.93 - r * r) + R * 0.05, gap = R * 0.075, all = disc(R * 0.5, gap, z), iris = all.filter(([x, y]) => Math.hypot(x, y) > R * 0.19), rim = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; rim.push([Math.cos(a) * R * 1.02, 0, Math.sin(a) * R * 1.02]); }
  const a = dotCloud(iris, gap * 1.7, glow, { colour: '#ff5a3c', bright: 2.2 }), b = dotCloud(rim.filter((p) => p[2] < R * 0.7), R * 0.06, glow); g.add(a.dots, b.dots);
  const parts = PLACE.beside(g, { size: 1 / body.shoulders }, {}, body);
  return piece(parts, [a, b], { tick(t) { const s = Math.sin(t * 0.9); a.dots.position.set(s * R * 0.08, Math.sin(t * 0.53) * R * 0.05, 0); } });
};

// Marek's epaulettes: a stiff gold board, braid along it, a round end with a fringe; one is made 1 wide, its round end to +x
DRAWN.boards = (body, glow) => {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xd8a032, metalness: 0.35, roughness: 0.36, emissive: 0x3a2200 }), deep = new THREE.MeshStandardMaterial({ color: 0xa8741c, metalness: 0.35, roughness: 0.45 });
  const add = (geo, mat, x, y, z, turn = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(...turn); g.add(m); return m; };
  const R = 0.27, cx = 0.2; add(new THREE.BoxGeometry(0.62, 0.05, 0.34), deep, -0.12, 0, 0); add(new THREE.CylinderGeometry(R, R, 0.075, 40), gold, cx, 0, 0);
  for (const z of [-0.12, -0.04, 0.04, 0.12]) add(new THREE.CapsuleGeometry(0.03, 0.54, 4, 10), gold, -0.13, 0.03, z, [0, 0, Math.PI / 2]);
  add(new THREE.TorusGeometry(R * 0.93, 0.03, 8, 40), gold, cx, 0.04, 0, [Math.PI / 2, 0, 0]); add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 24), deep, cx, 0.055, 0); add(new THREE.SphereGeometry(0.055, 16, 10), gold, -0.36, 0.05, 0);
  const strand = new THREE.CapsuleGeometry(0.02, 0.19, 3, 8); for (let i = 0; i <= 26; i++) { const a = (i / 26 - 0.5) * Math.PI * 1.25; add(strand, i % 2 ? gold : deep, cx + Math.cos(a) * R * 0.98, -0.12, Math.sin(a) * R * 0.98); }
  const ring = []; for (let i = 0; i < 12; i++) ring.push([cx + Math.cos(i / 12 * 6.283) * 0.155, 0.085, Math.sin(i / 12 * 6.283) * 0.155]);
  const c = dotCloud(ring, body.shoulders * GEAR.boards.size * 0.05, glow); g.add(c.dots);
  return piece(PLACE.shoulders(g, GEAR.boards, {}, body), [c]);
};

// the jaw pads: a maw closing over the shoulder, its teeth on the outer side (+x), the glow in its throat; 1 wide
DRAWN.jaw = (body, glow) => {
  const g = new THREE.Group(), hide = new THREE.MeshStandardMaterial({ color: 0x5c1f3a, roughness: 0.5, side: THREE.DoubleSide }), lip = new THREE.MeshStandardMaterial({ color: 0x7d2f4c, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14060f, roughness: 0.9, side: THREE.DoubleSide }), bone = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.45 });
  const maw = new THREE.Group(); maw.position.y = -0.36; maw.scale.set(1, 1.4, 1.08); g.add(maw); // measured round, then stretched to a pad
  const add = (geo, mat, x = 0, y = 0, z = 0, turn = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(...turn); maw.add(m); return m; };
  const R = 0.46, rim = 1.02, at = (a, t, r) => [Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r, Math.sin(a) * Math.sin(t) * r]; // a: round from +x, t: down from the top
  add(new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, rim), hide); add(new THREE.SphereGeometry(R * 0.88, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), dark);
  add(new THREE.TorusGeometry(Math.sin(rim) * R, 0.035, 10, 48), lip, 0, Math.cos(rim) * R, 0, [Math.PI / 2, 0, 0]); add(new THREE.TorusGeometry(R * 0.96, 0.045, 10, 48), lip, 0, 0, 0, [Math.PI / 2, 0, 0]);
  for (const a of [-1.25, -0.62, 0, 0.62, 1.25]) { const m = add(new THREE.TorusGeometry(R, 0.022, 8, 20, rim), lip); m.rotation.set(0, -a, Math.PI / 2 - rim, 'YXZ'); } // ridges from the top down to the lip
  const tooth = (a, t, r, long, down) => { const m = add(new THREE.ConeGeometry(0.034, long, 10), bone, ...at(a, t, r)); m.position.y += down ? -long / 2 : long / 2; m.rotation.set(0, -a, down ? Math.PI + 0.2 : 0.12, 'YXZ'); };
  for (let i = 0; i < 13; i++) tooth((i - 6) * 0.3, rim, R * 1.03, i % 3 ? 0.13 : 0.19, true);
  for (let i = 0; i < 12; i++) tooth((i - 5.5) * 0.3, Math.PI / 2, R, i % 2 ? 0.1 : 0.14, false);
  const throat = []; for (let i = 0; i < 24; i++) throat.push(at((i - 11.5) * 0.15, 1.28, R * 0.92));
  const c = dotCloud(throat, body.shoulders * GEAR.jaw.size * 0.07, glow); maw.add(c.dots);
  return piece(PLACE.shoulders(g, GEAR.jaw, {}, body), [c]);
};

Object.assign(DRAWN, christmas({ dotCloud, piece, PLACE }));

export async function makePiece(id, who, body, glow, o) {
  const m = await make(id, who, body, glow, o), base = m.parts.map(baseOf), scale = m.scale; let size = 1;
  m.fit = (n) => { m.nudge = n ?? null; size = n?.size ?? 1; m.parts.forEach((p, i) => placePart(p, base[i], n)); };
  m.scale = (k) => scale(k * size); // its dots grow with it
  m.fit(FITS[who]?.[id]); return m;
}
async function make(id, who, body, glow, o) {
  const G = GEAR[id], F = { ...FIT[who]?.[G.slot], ...FIT[who]?.[id] };
  if (!G.model) return DRAWN[id](body, glow, { ...o, fit: F });
  const g = new THREE.Group(), m = await model(G, glow), clouds = []; g.add(m);
  if (G.lens) { const [x, y, z, r] = G.lens, c = dotCloud(disc(r, r / 4), body.shoulders * G.size * r * 0.42, glow, { colour: '#ffb648', bright: 1.5 }); c.dots.position.set(x, y, z); g.add(c.dots); clouds.push(c); }
  if (G.handle) { const [r, y] = G.handle, b = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 28, Math.PI), steel({ color: 0x6a7388 })); b.position.y = y; g.add(b); }
  return piece(PLACE[G.slot](g, G, F, body), clouds);
}
