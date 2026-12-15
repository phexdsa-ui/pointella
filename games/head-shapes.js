// The dice tower's head shapes (Phex 2026-12-15: animal heads, chosen on the head's ring).
// 'pointella' is the real face baked by games/bake-dice-head.mjs (games/dice-head.js). The animals are
// built here, when first asked for: each is a few round parts (signed distance fields) blended into one
// sculpture, dotted over its surface, with a jaw that drops for the roll. Every look (Pointella, Lava,
// Frost, Milky Way) is drawn by the dice table on any of them: a shape is only dots, a mask and where the
// eyes and the mouth are.
//
//   SHAPES                [{ id, name }] in ring order
//   headShape(id) -> {
//     id, name,
//     dots: { n, rest, open, nor (Float32Array 3n), kind (0 skin, 1 line, 2 iris, 3 hot), back (1 = back of the head) },
//     mask: { rest, open (Float32Array, xyz per vertex), index (Uint32Array or null) },   the dark sculpture under the dots
//     at:   { eyeL, eyeR (dice eye centres), eyeSize (die radius), hole (radius kept clear round an eye),
//             mouth (where the dice come out, mouth open), upper, lower (lip middles, mouth open), mw (mouth half width),
//             dot (dot size, 1 = the Pointella face's) }
//   }   World units, +Y up, the face looks along +Z (as games/dice-head.js, divided by 1000). Cached.
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { HEAD_AT, HEAD_GRID, HEAD_DOTS } from './dice-head.js';

// ---------- a small kit of distance fields ----------
const V = (x, y, z) => [x, y, z];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const ell = (c, r) => (p) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / r[0] / r[0], y / r[1] / r[1], z / r[2] / r[2]);
  return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
};
// a cone with round ends (horns, ears, spikes, teeth)
const cone = (a, b, r1, r2) => {
  const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (p) => {
    const pa = sub(p, a), y = dot(pa, ba), z = y - l2, xv = sub(sc(pa, l2), sc(ba, y)), x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
  };
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const mir = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]); // both sides from the right one

// Parts: { d, kind, jaw, cut, k }. kind: 'skin' (default), 'line' (sculpted, shines), 'hot' (brightest),
// 'quiet' (no crease lines). jaw: drops with the jaw. cut: carved out (eye sockets 'eye', the mouth 'mouth',
// hollows 'ear', 'disc'); the rim of a cut shines. k: how softly it blends in.
// Per head: eyes [x, y, z, r] (right side), mouth { c: lip middle at the front, w: half width, hinge [y, z], open: radians }.
const eyes = (x, y, z, r) => ({ d: mir(ell([x, y, z], [r, r, r])), cut: 'eye', k: 0.05 });
const slit = (c, w, depth) => ({ d: ell(c, [w, 0.028, depth]), cut: 'mouth', k: 0.02 });
const teeth = (zs, x, y0, y1, r, jaw) => zs.map((z) => ({ d: mir(cone(V(x(z), y0, z), V(x(z), y1, z + 0.02), r, 0.004)), kind: 'hot', k: 0.015, jaw }));

const ANIMALS = {
  cat: { name: 'Cat', eyes: [0.34, 0.12, 0.8, 0.15], mouth: { c: [0, -0.56, 0.93], w: 0.24, hinge: [-0.5, 0.1], open: 0.55 }, parts: [
    { d: ell(V(0, 0.12, 0), V(1, 0.9, 0.9)) },
    { d: mir(ell(V(0.4, -0.22, 0.38), V(0.5, 0.38, 0.45))) },
    { d: mir(ell(V(0.16, -0.4, 0.72), V(0.2, 0.16, 0.22))), kind: 'line' }, // whisker pads
    { d: ell(V(0, -0.2, 0.97), V(0.13, 0.08, 0.07)), kind: 'hot', k: 0.04 }, // nose
    { d: ell(V(0, -0.62, 0.55), V(0.3, 0.15, 0.34)), jaw: 1, kind: 'quiet' },
    { d: mir(cone(V(0.48, 0.7, 0), V(0.78, 1.5, -0.02), 0.34, 0.05)), kind: 'line', k: 0.1 }, // ears
    { d: mir(cone(V(0.5, 0.75, 0.18), V(0.76, 1.4, 0.12), 0.24, 0.02)), cut: 'ear', k: 0.03 },
    eyes(0.34, 0.12, 0.8, 0.15),
    slit(V(0, -0.56, 0.8), 0.26, 0.3),
  ], whiskers: true },
  dog: { name: 'Dog', eyes: [0.33, 0.2, 0.74, 0.14], mouth: { c: [0, -0.52, 1.2], w: 0.3, hinge: [-0.48, 0.2], open: 0.45 }, parts: [
    { d: ell(V(0, 0.15, -0.05), V(0.95, 0.9, 0.92)) },
    { d: ell(V(0, -0.26, 0.72), V(0.4, 0.33, 0.58)) }, // snout
    { d: ell(V(0, -0.1, 1.25), V(0.17, 0.12, 0.1)), kind: 'hot' }, // nose
    { d: ell(V(0, -0.6, 0.75), V(0.32, 0.13, 0.46)), jaw: 1, kind: 'quiet' },
    { d: mir(ell(V(0.9, -0.2, -0.02), V(0.18, 0.78, 0.42))), kind: 'line', k: 0.18 }, // floppy ears
    { d: mir(ell(V(0.33, 0.4, 0.66), V(0.24, 0.07, 0.12))), kind: 'line' }, // brows
    eyes(0.33, 0.2, 0.74, 0.14),
    slit(V(0, -0.52, 0.9), 0.34, 0.5),
  ] },
  bear: { name: 'Bear', eyes: [0.37, 0.2, 0.76, 0.12], mouth: { c: [0, -0.56, 1.0], w: 0.28, hinge: [-0.52, 0.2], open: 0.45 }, parts: [
    { d: ell(V(0, 0.1, 0), V(1.08, 0.96, 0.9)) },
    { d: mir(ell(V(0.72, 0.86, -0.08), V(0.32, 0.32, 0.22))), kind: 'line' },
    { d: mir(ell(V(0.72, 0.88, 0.08), V(0.2, 0.2, 0.12))), cut: 'ear', k: 0.04 },
    { d: ell(V(0, -0.32, 0.72), V(0.44, 0.33, 0.38)) }, // muzzle
    { d: ell(V(0, -0.12, 1.07), V(0.19, 0.12, 0.1)), kind: 'hot' },
    { d: ell(V(0, -0.64, 0.6), V(0.32, 0.14, 0.3)), jaw: 1, kind: 'quiet' },
    eyes(0.37, 0.2, 0.76, 0.12),
    slit(V(0, -0.56, 0.85), 0.3, 0.32),
  ] },
  owl: { name: 'Owl', eyes: [0.4, 0.12, 0.74, 0.19], mouth: { c: [0, -0.24, 0.92], w: 0.1, hinge: [-0.16, 0.74], open: 0.6 }, parts: [
    { d: ell(V(0, 0, 0), V(1.05, 1, 0.85)) },
    { d: mir(ell(V(0.42, 0.1, 0.95), V(0.46, 0.46, 0.28))), cut: 'disc', k: 0.1 }, // facial discs, their rims shine
    { d: mir(cone(V(0.55, 0.72, 0.15), V(0.78, 1.18, 0.02), 0.15, 0.03)), kind: 'line', k: 0.1 }, // ear tufts
    { d: cone(V(0, 0.08, 0.78), V(0, -0.3, 1.0), 0.14, 0.02), kind: 'hot', k: 0.05 }, // beak
    { d: cone(V(0, -0.26, 0.8), V(0, -0.38, 0.94), 0.09, 0.02), jaw: 1, kind: 'hot', k: 0.04 }, // lower beak
    eyes(0.4, 0.12, 0.74, 0.19),
  ] },
  frog: { name: 'Frog', eyes: [0.5, 0.42, 0.66, 0.17], mouth: { c: [0, -0.1, 0.92], w: 0.9, hinge: [-0.05, -0.5], open: 0.42 }, parts: [
    { d: ell(V(0, 0, 0), V(1.15, 0.58, 0.95)) },
    { d: mir(ell(V(0.5, 0.36, 0.5), V(0.32, 0.32, 0.32))), kind: 'line', k: 0.16 }, // eye bumps
    { d: ell(V(0, -0.28, 0.12), V(1.02, 0.3, 0.85)), jaw: 1, kind: 'quiet' },
    { d: mir(ell(V(0.14, 0.12, 0.93), V(0.04, 0.03, 0.04))), cut: 'ear', k: 0.01 }, // nostrils
    eyes(0.5, 0.42, 0.66, 0.17),
    slit(V(0, -0.1, 0.25), 1.2, 0.9),
  ] },
  dragon: { name: 'Dragon', eyes: [0.38, 0.24, 0.58, 0.14], mouth: { c: [0, -0.4, 1.55], w: 0.3, hinge: [-0.42, -0.1], open: 0.4 }, parts: [
    { d: ell(V(0, 0.12, -0.12), V(0.82, 0.72, 0.92)) },
    { d: ell(V(0, -0.12, 0.85), V(0.44, 0.28, 0.78)) }, // long snout
    { d: mir(ell(V(0.15, 0.06, 1.5), V(0.09, 0.07, 0.09))), kind: 'hot' }, // nostrils
    { d: ell(V(0, -0.5, 0.78), V(0.38, 0.12, 0.74)), jaw: 1, kind: 'quiet' },
    { d: mir(cone(V(0.38, 0.5, -0.35), V(0.8, 1.05, -1.45), 0.2, 0.03)), kind: 'line', k: 0.1 }, // horns
    { d: mir(cone(V(0.6, 0.05, -0.1), V(1.2, -0.1, -0.75), 0.13, 0.02)), kind: 'line', k: 0.08 }, // cheek spikes
    { d: cone(V(0, 0.75, -0.2), V(0, 1.12, -0.55), 0.1, 0.015), kind: 'line', k: 0.08 }, // crest
    { d: cone(V(0, 0.6, -0.75), V(0, 0.95, -1.15), 0.1, 0.015), kind: 'line', k: 0.08 },
    { d: mir(ell(V(0.36, 0.42, 0.5), V(0.28, 0.09, 0.2))), kind: 'line' }, // brow ridges
    ...teeth([0.8, 1.15], () => 0.3, -0.32, -0.48, 0.035, 0), // fangs
    eyes(0.38, 0.24, 0.58, 0.14),
    slit(V(0, -0.4, 1), 0.4, 0.66),
  ] },
  wyrm: { name: 'Horned wyrm', eyes: [0.34, 0.22, 0.62, 0.12], mouth: { c: [0, -0.3, 1.55], w: 0.26, hinge: [-0.4, -0.15], open: 0.5 }, parts: [
    { d: ell(V(0, 0.1, -0.15), V(0.78, 0.68, 0.9)) },
    { d: cone(V(0, -0.08, 0.3), V(0, -0.2, 1.55), 0.42, 0.2) }, // long, narrowing snout
    { d: mir(cone(V(0.1, 0.02, 1.25), V(0.14, 0.14, 1.45), 0.07, 0.02)), kind: 'hot', k: 0.05 }, // nose horns
    { d: cone(V(0, -0.42, 0.3), V(0, -0.46, 1.5), 0.33, 0.12), jaw: 1, kind: 'quiet' },
    { d: mir(cone(V(0.16, 0.3, 0.78), V(0.58, 0.52, 0.36), 0.11, 0.06)), kind: 'line', k: 0.08 }, // angry brows
    { d: mir(cone(V(0.38, 0.5, -0.3), V(0.95, 1.0, -1.35), 0.22, 0.03)), kind: 'line', k: 0.1 }, // big swept horns
    { d: mir(cone(V(0.55, 0.2, -0.35), V(1.15, 0.35, -1.2), 0.14, 0.02)), kind: 'line', k: 0.08 },
    { d: mir(cone(V(0.6, -0.25, -0.1), V(1.15, -0.5, -0.6), 0.11, 0.02)), kind: 'line', k: 0.08 }, // cheek blades
    { d: mir(cone(V(0.18, -0.55, 0.5), V(0.3, -0.9, 0.35), 0.07, 0.01)), jaw: 1, kind: 'line', k: 0.06 }, // chin spikes
    { d: cone(V(0, 0.72, -0.25), V(0, 1.05, -0.6), 0.09, 0.01), kind: 'line', k: 0.06 },
    { d: cone(V(0, 0.6, -0.7), V(0, 0.92, -1.05), 0.09, 0.01), kind: 'line', k: 0.06 },
    ...teeth([0.55, 0.75, 0.95, 1.15, 1.35], (z) => 0.3 - (z - 0.4) * 0.13, -0.2, -0.42, 0.035, 0), // upper teeth, out even at rest
    ...teeth([0.65, 0.9, 1.15], (z) => 0.26 - (z - 0.4) * 0.12, -0.3, -0.12, 0.03, 1),
    eyes(0.34, 0.22, 0.62, 0.12),
    slit(V(0, -0.3, 0.95), 0.36, 0.65),
  ] },
  frill: { name: 'Frilled drake', eyes: [0.4, 0.16, 0.66, 0.11], mouth: { c: [0, -0.32, 1.4], w: 0.4, hinge: [-0.38, -0.2], open: 0.6 }, parts: [
    { d: ell(V(0, 0.05, -0.1), V(0.85, 0.62, 0.88)) },
    { d: ell(V(0, -0.12, 0.75), V(0.5, 0.26, 0.7)) }, // wide, flat snout
    { d: cone(V(0, 0.08, 1.15), V(0, 0.42, 1.38), 0.11, 0.015), kind: 'hot', k: 0.06 }, // nose horn
    { d: ell(V(0, -0.42, 0.7), V(0.44, 0.13, 0.7)), jaw: 1, kind: 'quiet' },
    { d: mir(cone(V(0.2, 0.24, 0.82), V(0.62, 0.4, 0.42), 0.1, 0.05)), kind: 'line', k: 0.08 }, // angry brows
    ...[[0.5, 0.55, 1.25, 1.05], [0.75, 0.3, 1.35, 0.55], [0.85, -0.05, 1.45, 0], [0.75, -0.4, 1.35, -0.55]]
      .map(([x, y, X, Y]) => ({ d: mir(cone(V(x, y, -0.25), V(X, Y, -0.7), 0.15, 0.02)), kind: 'line', k: 0.12 })), // a frill of spikes
    { d: mir(cone(V(0.35, 0.55, -0.3), V(0.5, 1.25, -0.55), 0.13, 0.02)), kind: 'line', k: 0.1 },
    ...teeth([0.35, 0.55, 0.75, 0.95, 1.15], (z) => 0.4 - (z - 0.3) * 0.2, -0.3, -0.5, 0.035, 0),
    ...teeth([0.45, 0.7, 0.95], (z) => 0.36 - (z - 0.3) * 0.2, -0.34, -0.16, 0.035, 1),
    eyes(0.4, 0.16, 0.66, 0.11),
    slit(V(0, -0.32, 0.85), 0.45, 0.6),
  ] },
};

export const SHAPES = [{ id: 'pointella', name: 'Pointella' }, ...['cat', 'dog', 'bear', 'owl', 'frog', 'dragon', 'wyrm', 'frill'].map((id) => ({ id, name: ANIMALS[id].name }))];

// The animals are built ~1.6x the Pointella face; this brings them to its size, their eyes where its eyes are.
const SCALE = 0.6, EYES_AT = [0.03, 0.444];
const N_DOTS = 14000, RES = 48, BOX = 2.2; // marching cubes: RES cells over -BOX..BOX

function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** The sculpture's field: d (negative inside), plus each part's own distance. */
function fieldOf(def) {
  const parts = def.parts;
  const ev = new Float64Array(parts.length);
  return (p) => {
    let d = 1e9;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i], x = q.d(p);
      ev[i] = x;
      if (!q.cut) d = d === 1e9 ? x : smin(d, x, q.k ?? 0.12);
    }
    for (let i = 0; i < parts.length; i++) if (parts[i].cut) d = -smin(-d, ev[i], parts[i].k ?? 0.04);
    return d;
  };
}

function buildAnimal(id) {
  const def = ANIMALS[id], parts = def.parts, field = fieldOf(def), r = rng(4242 + id.length * 97), E0 = def.eyes;
  const LIFT = [0, EYES_AT[0] - E0[1] * SCALE, EYES_AT[1] - (E0[2] - E0[3] * 0.25) * SCALE];
  // the jaw: turns round the hinge (x axis); weight 1 = all jaw, 0 = the head above
  const [hy, hz] = def.mouth.hinge, th = def.mouth.open, cs = Math.cos(th), sn = Math.sin(th);
  const drop = (p, w) => {
    const y = p[1] - hy, z = p[2] - hz, a = th * w, c = w === 1 ? cs : Math.cos(a), s = w === 1 ? sn : Math.sin(a);
    return [p[0], hy + y * c - z * s, hz + y * s + z * c];
  };
  const jawW = (p) => {
    let up = 1e9, jw = 1e9;
    for (const q of parts) {
      if (q.cut) continue;
      const x = q.d(p);
      if (q.jaw) jw = Math.min(jw, x); else up = Math.min(up, x);
    }
    if (jw === 1e9) return 0;
    const t = Math.min(1, Math.max(0, 0.5 + (up - jw) / 0.1));
    return t * t * (3 - 2 * t);
  };

  // the mask: marching cubes over the field, a little inside the dots
  const mc = new MarchingCubes(RES, undefined, false, false, 60000);
  mc.isolation = 0.025;
  const cell = (v) => (v - RES / 2) / (RES / 2) * BOX;
  const grid = new Float32Array(RES * RES * RES);
  for (let z = 0; z < RES; z++) for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++) {
    const v = field([cell(x), cell(y), cell(z)]);
    grid[x + y * RES + z * RES * RES] = v;
    mc.field[x + y * RES + z * RES * RES] = -v;
  }
  mc.update();
  const src = mc.geometry.attributes.position.array, nv = mc.count;
  const mRest = new Float32Array(nv * 3), mOpen = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const p = [src[i * 3] * BOX, src[i * 3 + 1] * BOX, src[i * 3 + 2] * BOX], o = drop(p, jawW(p));
    for (let k = 0; k < 3; k++) { mRest[i * 3 + k] = p[k] * SCALE + LIFT[k]; mOpen[i * 3 + k] = o[k] * SCALE + LIFT[k]; }
  }
  mc.geometry.dispose();

  // the dots: random points in the cells the surface passes through, pulled onto it
  const near = [], step = (2 * BOX) / RES;
  for (let i = 0; i < grid.length; i++) if (Math.abs(grid[i]) < step * 0.9) near.push(i);
  const eps = 0.002;
  const grad = (p, d0) => [(field([p[0] + eps, p[1], p[2]]) - d0) / eps, (field([p[0], p[1] + eps, p[2]]) - d0) / eps, (field([p[0], p[1], p[2] + eps]) - d0) / eps];
  const E = def.eyes, rest = [], open = [], nor = [], kind = [], back = [];
  const put = (p, n, k, b) => {
    const o = drop(p, jawW(p));
    for (let j = 0; j < 3; j++) { rest.push(p[j] * SCALE + LIFT[j]); open.push(o[j] * SCALE + LIFT[j]); nor.push(n[j]); }
    kind.push(k); back.push(b);
  };
  for (let tries = 0; kind.length < N_DOTS && tries < N_DOTS * 20; tries++) {
    const g = near[Math.floor(r() * near.length)], gx = g % RES, gy = Math.floor(g / RES) % RES, gz = Math.floor(g / RES / RES);
    let p = [cell(gx) + (r() - 0.5) * step, cell(gy) + (r() - 0.5) * step, cell(gz) + (r() - 0.5) * step], d = field(p);
    for (let i = 0; i < 4 && Math.abs(d) > 0.002; i++) { const gr = grad(p, d), l2 = dot(gr, gr) || 1; p = sub(p, sc(gr, d / l2)); d = field(p); }
    if (Math.abs(d) > 0.004) continue;
    const gr = grad(p, d), gl = Math.hypot(...gr) || 1, n = sc(gr, 1 / gl);
    // which part this dot lies on: the nearest added part, or a cut when that is nearer
    let ai = -1, ad = 1e9, a2 = 1e9, ci = -1, cd = 1e9, nearCut = false;
    for (let i = 0; i < parts.length; i++) {
      const x = parts[i].d(p), ax = Math.abs(x);
      if (parts[i].cut) { if (ax < cd) { cd = ax; ci = i; } if (ax < 0.05) nearCut = true; } else if (ax < ad) { a2 = ad; ad = ax; ai = i; } else if (ax < a2) a2 = ax;
    }
    const isBack = n[2] < -0.35 ? 1 : 0;
    if (isBack && r() < 0.7) continue; // the back is hidden on the table: fewer dots there, more on the face
    if (ci >= 0 && cd < ad) {
      const c = parts[ci].cut, rim = ad < 0.035;
      if (c === 'eye') { if (rim) put(p, n, 1, 0); continue; } // the sockets stay open for the dice
      if (c === 'mouth') { if (rim) put(p, n, 3, 0); else if (r() < 0.45) put(p, n, 0, 1); continue; }
      put(p, n, rim ? 1 : 0, 0);
      continue;
    }
    const k = parts[ai].kind || 'skin';
    if (k === 'hot') put(p, n, 3, 0);
    else if (k === 'line') put(p, n, 1, isBack);
    else if (k !== 'quiet' && a2 - ad < 0.03 && !nearCut) put(p, n, 1, isBack); // where two parts meet: a sculpted line
    else if (isBack || r() < 0.55) put(p, n, 0, isBack); // plain skin thinner, so the sculpted lines read as on the face
  }
  if (def.whiskers) {
    for (const sx of [-1, 1]) for (let w = 0; w < 3; w++) for (let t = 0; t < 1; t += 0.02) {
      const p = [sx * (0.3 + t * 0.75), -0.38 + (w - 1) * 0.09 + (w - 1) * t * 0.18 - t * t * 0.05, 0.82 - t * 0.45];
      put(p, [0, 0, 1], 1, 0);
    }
  }
  const S = (a) => a.map((v, k) => v * SCALE + LIFT[k]);
  const m = def.mouth, upper = [0, m.c[1], m.c[2]], lower = drop(upper, 1);
  return {
    id, name: def.name,
    dots: { n: kind.length, rest: new Float32Array(rest), open: new Float32Array(open), nor: new Float32Array(nor), kind: Uint8Array.from(kind), back: Uint8Array.from(back) },
    mask: { rest: mRest, open: mOpen, index: null },
    at: {
      eyeL: S([-E[0], E[1], E[2] - E[3] * 0.25]), eyeR: S([E[0], E[1], E[2] - E[3] * 0.25]), eyeSize: E[3] * SCALE * 1.2, hole: 0, dot: 1.25,
      upper: S(upper), lower: S(lower), mw: m.w * SCALE,
      // the throat: inside the open mouth, behind the lips (the dice come out of it)
      mouth: S([0, (upper[1] + lower[1]) / 2, (upper[2] + lower[2]) / 2 - 0.18]),
    },
  };
}

function buildPointella() {
  const n = HEAD_DOTS.length / 12, rest = new Float32Array(n * 3), open = new Float32Array(n * 3), nor = new Float32Array(n * 3), kind = new Uint8Array(n), back = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const D = HEAD_DOTS, i = k * 12;
    for (let j = 0; j < 3; j++) { rest[k * 3 + j] = D[i + j] / 1000; open[k * 3 + j] = D[i + 3 + j] / 1000; nor[k * 3 + j] = D[i + 6 + j] / 1000; }
    kind[k] = D[i + 9];
    back[k] = Math.abs(D[i + 10] / 1000) > 1.05 ? 1 : 0; // sides and back of the head
  }
  // the grid round the head, the lips torn open where the jaw dropped
  const [GU, GV] = HEAD_AT.grid, nn = GU + 1, G = HEAD_GRID, vm = HEAD_AT.vm / 1000, mw = HEAD_AT.mw / 1000, q = (i, j) => j * nn + i;
  const mRest = new Float32Array(G.length / 2), mOpen = new Float32Array(G.length / 2), idx = [];
  for (let k = 0, o = 0; k < G.length; k += 6, o += 3) for (let j = 0; j < 3; j++) { mRest[o + j] = G[k + j] / 1000; mOpen[o + j] = G[k + 3 + j] / 1000; }
  const U = (i) => -2 + 4 * i / GU, Vv = (j) => -1 + 2 * j / GV;
  for (let j = 0; j < GV; j++) for (let i = 0; i < GU; i++) {
    if (Vv(j) < vm && Vv(j + 1) >= vm - 0.001 && Math.abs(U(i)) < mw * 0.9 && Math.abs(U(i + 1)) < mw * 0.9) continue; // the mouth
    idx.push(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i, j + 1));
  }
  const A = (v) => v.map((x) => x / 1000);
  return {
    id: 'pointella', name: 'Pointella',
    dots: { n, rest, open, nor, kind, back },
    mask: { rest: mRest, open: mOpen, index: Uint32Array.from(idx) },
    at: { eyeL: A(HEAD_AT.eyeL), eyeR: A(HEAD_AT.eyeR), eyeSize: 0.11, hole: 0.085, mouth: A(HEAD_AT.mouth), upper: A(HEAD_AT.upper), lower: A(HEAD_AT.lower), mw: mw },
  };
}

const cache = {};
/** A head shape by id (unknown ids: the Pointella face). Built once, then kept. */
export function headShape(id) {
  if (!ANIMALS[id]) id = 'pointella';
  return cache[id] || (cache[id] = id === 'pointella' ? buildPointella() : buildAnimal(id));
}
