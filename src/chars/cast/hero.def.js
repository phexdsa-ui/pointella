// The hero: how his model becomes dots (arms lowered from the T-pose). Read by bake.html only; the app
// loads the baked heroine.js. Places are in world units (the model x10),
// measured on its front view: nose is the nose tip, face2d the face's strong
// lines in face units (from the nose, x right, y up), roles what each line
// does in the rig. camera.target is relative to the nose.
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const mul = (a, k) => a.map((x) => x * k);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const upDir = (n) => norm([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1] - 0.3]);
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const ell = (dx, dy, rx, ry) => (dx / rx) ** 2 + (dy / ry) ** 2;
const BLUE = [0.45, 0.72, 1];

function skin(p, n, m, h, o) {
  const u = p[0] - h.nose[0], v = p[1] - h.nose[1];
  if (p[2] < h.nose[2] - o.depth) return null;
  if (ell(u - (o.cx ?? 0), v - o.cy, o.rx, o.ry) > 1) return null;
  return { c: mul(o.skin, 1 - Math.min(0.4, m.crease * 2)), flat: true };
}

export default {
  name: 'hero', title: 'Hero', model: 'models/hero.glb',
  credit: { title: 'Male Sitting Pose', by: 'Imagigoo', url: 'https://sketchfab.com/3d-models/male-sitting-pose-ca26a65ccbef41b2acf15258099ca859', licence: 'CC BY 4.0' },
  camera: { target: [0, -1.6, -1], pitch: 0.06, dist: 14.5 }, size: 0.024, yaw: 0.3, arms: 1.15, tint: ['40,80,200', '220,90,30'],
  nose: [0.02, 16.37, 1.05],
  light: { key: [0.5, 0.55, 0.75], rim: [-0.8, 0.3, -0.55], keyCol: [1, 0.93, 0.85], rimCol: [1.1, 0.55, 0.25] },
  face: { skin: [0.84, 0.62, 0.5], cy: -0.05, rx: 0.62, ry: 0.78, depth: 0.7 },
  lineCol: BLUE, irisCol: [0.45, 0.75, 1],
  lines: { armour: { c: [0.42, 0.72, 1], strong: true }, angle: 0.6, minLen: 1.2, smooth: 0 },
  face2d: [
    { pts: [[-0.5, 0.39], [-0.38, 0.43], [-0.25, 0.43], [-0.12, 0.4]], w: 1.2 },       // brows, heavy
    { pts: [[0.12, 0.4], [0.25, 0.43], [0.38, 0.43], [0.5, 0.39]], w: 1.2 },
    { pts: [[-0.44, 0.34], [-0.36, 0.375], [-0.25, 0.38], [-0.16, 0.345]], w: 1 },     // upper lids
    { pts: [[0.16, 0.345], [0.25, 0.38], [0.36, 0.375], [0.44, 0.34]], w: 1 },
    { pts: [[-0.42, 0.33], [-0.3, 0.305], [-0.18, 0.33]], w: 0.5 },                    // lower lids
    { pts: [[0.18, 0.33], [0.3, 0.305], [0.42, 0.33]], w: 0.5 },
    { pts: [[-0.03, 0.33], [-0.04, 0.18], [-0.02, 0.04]], w: 0.45 },                   // nose ridge
    { pts: [[-0.14, -0.04], [-0.06, -0.08], [0.0, -0.07], [0.06, -0.08], [0.14, -0.04]], w: 0.7 },
    { pts: [[-0.27, -0.35], [-0.14, -0.315], [0.0, -0.305], [0.14, -0.315], [0.27, -0.35]], w: 1.3 }, // mouth
    { pts: [[-0.12, -0.42], [0.0, -0.435], [0.12, -0.42]], w: 0.5 },
    { pts: [[-0.6, -0.1], [-0.55, -0.45], [-0.35, -0.72], [0.0, -0.8], [0.35, -0.72], [0.55, -0.45], [0.6, -0.1]], w: 0.6 }, // jaw
  ],
  irises: [[-0.3, 0.345], [0.3, 0.345]],
  roles: ['brow', 'brow', 'lid', 'lid', '', '', '', '', 'mouth', 'lip', 'jaw'], mouthV: -0.31, pivot: [0, -1.1, -0.8],
  say: ['Fleet is ready. Give the word.', 'Hold the line. Nobody gets past us.', 'Good work out there, captain.'], pitch: 0.8,
  paint(p, n, m, h) {
    const [x, y, z] = p, u = x - h.nose[0], v = y - h.nose[1];
    if (m.glow && lum(m.glow) > 0.25) return { c: mix([1, 0.5, 0.15], [1, 0.85, 0.6], lum(m.glow) * 0.5), kind: 2 };
    const f = skin(p, n, m, h, this.face);
    if (f) return f;
    const scalp = v > 0.55 || (v > -0.2 && z < h.nose[2] - 0.9 && Math.abs(u) < 0.95);
    if (scalp && v > -0.3) return { c: mix([0.08, 0.07, 0.06], [0.3, 0.25, 0.2], m.rand()), kind: 1, dir: upDir(n) };
    if (v > -1.6 || (v > -2.0 && Math.abs(u) < 0.6)) return { c: v < -0.45 && v > -0.9 && n[2] > -0.2 && Math.abs(u) < 0.62 ? mix([0.84, 0.62, 0.5], [0.4, 0.32, 0.28], 0.4) : [0.84, 0.62, 0.5] };
    return { c: mix([0.2, 0.22, 0.26], [0.55, 0.6, 0.66], Math.max(0, n[1]) * 0.7 + 0.15), armour: true };
  },
};
