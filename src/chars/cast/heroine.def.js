// The heroine: how her model becomes dots. Read by bake.html only; the app
// loads the baked heroine.js. Places are in world units (the model x10),
// measured on its front view: nose is the nose tip, face2d the face's strong
// lines in face units (from the nose, x right, y up), roles what each line
// does in the rig. camera.target is relative to the nose.
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const mul = (a, k) => a.map((x) => x * k);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const hairDir = (n) => norm([n[0] * n[1], -1 + n[1] * n[1], n[2] * n[1]]);
const ell = (dx, dy, rx, ry) => (dx / rx) ** 2 + (dy / ry) ** 2;
const BLUE = [0.45, 0.72, 1];

function skin(p, n, m, h, o) {
  const u = p[0] - h.nose[0], v = p[1] - h.nose[1];
  if (p[2] < h.nose[2] - o.depth) return null;
  if (ell(u - (o.cx ?? 0), v - o.cy, o.rx, o.ry) > 1) return null;
  return { c: mul(o.skin, 1 - Math.min(0.4, m.crease * 2)), flat: true };
}

export default {
  name: 'heroine', title: 'Heroine', model: 'models/heroine.glb',
  credit: { title: 'Sci-fi female armor', by: 'razzaaqfarhan69', url: 'https://sketchfab.com/3d-models/sci-fi-female-armor-15b8a4e822624801ba4019fd00814450', licence: 'CC BY 4.0' },
  camera: { target: [0.34, -0.6, -1], pitch: 0.14, dist: 12 }, size: 0.022, yaw: -0.3, tint: ['120,60,200', '230,100,40'],
  nose: [0.57, 7.9, 1.072],
  light: { key: [-0.2, 0.5, 0.85], rim: [0.75, 0.25, -0.6], keyCol: [1, 0.95, 0.88], rimCol: [0.45, 0.6, 1.2] },
  face: { skin: [0.95, 0.74, 0.64], cx: -0.02, cy: 0.02, rx: 0.56, ry: 0.66, depth: 0.55 },
  lineCol: BLUE, irisCol: [0.35, 1, 0.9],
  lines: { armour: { c: [0.42, 0.75, 1], strong: true }, hair: [0.75, 0.5, 0.25], angle: 0.9, minLen: 2, smooth: 12 },
  face2d: [
    { pts: [[-0.42, 0.33], [-0.33, 0.37], [-0.22, 0.38], [-0.13, 0.36]], w: 1 },        // brows
    { pts: [[0.06, 0.39], [0.16, 0.42], [0.27, 0.43], [0.34, 0.41]], w: 1 },
    { pts: [[-0.39, 0.26], [-0.31, 0.31], [-0.22, 0.32], [-0.12, 0.28]], w: 1 },        // upper lids
    { pts: [[0.08, 0.28], [0.16, 0.32], [0.24, 0.32], [0.3, 0.28]], w: 1 },
    { pts: [[-0.34, 0.24], [-0.25, 0.22], [-0.15, 0.25]], w: 0.5 },                    // lower lids, light
    { pts: [[0.1, 0.26], [0.18, 0.24], [0.27, 0.26]], w: 0.5 },
    { pts: [[-0.05, 0.3], [-0.03, 0.14], [-0.02, 0.02]], w: 0.45 },                    // nose ridge
    { pts: [[-0.12, -0.05], [-0.05, -0.08], [0.0, -0.06], [0.05, -0.08], [0.12, -0.05]], w: 0.7 }, // nose base
    { pts: [[-0.19, -0.25], [-0.1, -0.24], [0.0, -0.245], [0.1, -0.24], [0.19, -0.24]], w: 1.3 }, // mouth
    { pts: [[-0.1, -0.33], [0.0, -0.345], [0.1, -0.33]], w: 0.5 },                    // lower lip
  ],
  irises: [[-0.25, 0.275], [0.19, 0.285]],
  roles: ['brow', 'brow', 'lid', 'lid', '', '', '', '', 'mouth', 'lip'], mouthV: -0.245, pivot: [0, -0.95, -0.7],
  say: ['Systems online. Ready when you are.', 'Shields at full. Stay close to me.', 'I see them. Three ships, coming in fast.'], pitch: 1.15,
  paint(p, n, m, h) {
    const [x, y, z] = p, dy = h.top - y, u = x - h.nose[0], v = y - h.nose[1];
    const f = skin(p, n, m, h, this.face);
    if (f) return f;
    if (v < -0.5 && v > -1.35 && Math.abs(u + 0.05) < 0.32 && z > h.nose[2] - 1.1 && n[2] > -0.2) return { c: [0.88, 0.66, 0.56] }; // neck
    const back = z < h.nose[2] - 1.0;
    const hairy = v > -0.2 || (v > -2.2 && (Math.abs(x) > 0.75 || back)) || (v > -3.2 && back && Math.abs(x) < 1.3);
    if (hairy) return { c: mix([0.35, 0.18, 0.08], [0.72, 0.44, 0.22], m.rand()), kind: 1, dir: hairDir(n) };
    const chest = Math.hypot(x, (v + 2.35) * 1.2);
    if (chest < 0.14 && n[2] > 0.3) return { c: mix([1, 1, 1], [0.3, 0.9, 1], chest / 0.14), kind: 2 };
    return { c: mix([0.3, 0.34, 0.42], [0.72, 0.78, 0.9], Math.max(0, n[1]) * 0.6 + 0.2), armour: true };
  },
};
