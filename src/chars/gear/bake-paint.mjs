// Bakes the colour maps of the characters that can change colour (docs/gear.md):
//   node src/chars/gear/bake-paint.mjs --three <node_modules/three> [character ...]
// For every spot of a textured model's picture it finds the part of the body it lies on (the bone that
// moves it) and asks the character's rule (RULES) whether it is suit, trim or neither, then writes
// src/chars/cast/models/<id>/paint.png (red: suit, green: trim, 1024 x 1024) and the brightness of the
// two parts (`paint.js`), which wear.js needs to keep folds and scratches. Needs playwright.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// rule({ h, s, v, part }) -> 'suit' | 'trim' | null. h 0..360, s and v 0..1 of the picture's colour;
// part: head, torso, arm, forearm, hand, hip, leg (the thigh), calf, foot;
// y: how high on the body, 0 the soles, 1 the top. Skin, hair and faces are never either.
const RULES = {
  // his vest; the gloves and the boots
  'punk-man': ({ h, s, v, part }) => {
    const skin = (h < 32 || h > 335) && s > 0.24 && v > 0.33, badge = h > 165 && h < 215 && s > 0.35;
    if (skin || badge) return null;
    if ((part === 'torso' || part === 'arm') && v < 0.45 && s < 0.4) return 'suit';
    return (part === 'foot' || part === 'hand') && v < 0.5 ? 'trim' : null;
  },
  // the blue panels; the steel of her guards and pads
  mechanic: ({ h, s, v, part }) => {
    if (part === 'head') return null;
    if (h > 200 && h < 250 && s > 0.27 && v > 0.09) return 'suit';
    return (part === 'forearm' || part === 'hand' || part === 'leg' || part === 'calf') && s < 0.16 && v > 0.36 ? 'trim' : null;
  },
  // the vest; its teal piping
  'polar-bear': ({ h, s, v, part }) => {
    if (part !== 'torso' && part !== 'arm' && part !== 'hip') return null;
    if (h > 165 && h < 215 && s > 0.3 && v > 0.2) return 'trim';
    return part !== 'hip' && v < 0.42 && s < 0.4 ? 'suit' : null;
  },
  // the jacket; gloves and boots
  captain: ({ h, s, v, part, y }) => {
    if (part === 'torso' || part === 'arm' || part === 'forearm') return h > 160 && h < 260 && s > 0.12 && v < 0.5 ? 'suit' : null;
    return (part === 'hand' || y < 0.245) && v < 0.45 ? 'trim' : null;
  },
  // the pale armour plates; the teal ones between them (the lines on her skin are brighter)
  raider: ({ h, s, v, part }) => {
    if (part === 'head' || part === 'arm') return null; // on the arms only the edges of those lines would match
    if (h > 160 && h < 220 && s > 0.22 && v > 0.12 && v < 0.5) return 'trim';
    return s < 0.17 && v > 0.36 ? 'suit' : null;
  },
  // the jacket; the boots
  'punk-woman': ({ h, s, v, part }) => {
    if (part === 'torso' || part === 'arm' || part === 'forearm') return v < 0.34 && s < 0.3 ? 'suit' : null;
    return (part === 'calf' || part === 'foot') && v < 0.3 && s < 0.24 ? 'trim' : null;
  },
  // the red of jacket and trousers; the gold edges
  'femme-fatale': ({ h, s, v, part }) => {
    if (part === 'head') return null;
    if (h > 330 && s > 0.45 && v < 0.75) return 'suit';
    return h > 24 && h < 50 && s > 0.25 && v > 0.3 ? 'trim' : null;
  },
  // the navy cloth and its teal panels; the gold edges
  delinda: ({ h, s, v, part }) => {
    if (part === 'head' || part === 'hand') return null;
    if (h > 165 && h < 265 && s > 0.2 && v > 0.08) return 'suit';
    return h > 22 && h < 60 && s > 0.14 && v > 0.4 ? 'trim' : null;
  },
  // the navy of blazer and trousers; the yellow hoodie and the green of his shoes (his fur is as yellow as the hoodie: never on head and hands)
  doge: ({ h, s, v, part, y }) => {
    if (part === 'hand') return null;
    if (part === 'head') return y < 0.795 && h > 31 && h < 52 && s > 0.5 && v > 0.2 ? 'trim' : null; // the hood
    if (part === 'foot' || part === 'calf' || part === 'leg') { if (h > 145 && h < 195 && s > 0.3 && v > 0.15) return 'trim'; }
    if (h > 205 && h < 275 && s > 0.12 && v > 0.04 && v < 0.6) return 'suit';
    return part !== 'calf' && part !== 'foot' && h > 22 && h < 52 && s > 0.5 && v > 0.3 ? 'trim' : null;
  },
  // the dark leather of his trousers and gloves; the gold of his guards and boots (not on the chest: his hair lies there)
  warrior: ({ h, s, v, part }) => {
    if (part === 'head' || part === 'torso' || part === 'arm') return null;
    if ((part === 'leg' || part === 'calf' || part === 'hand') && v < 0.36 && s < 0.34) return 'suit';
    return (part === 'forearm' || part === 'calf' || part === 'foot') && h > 24 && h < 56 && s > 0.24 && v > 0.3 ? 'trim' : null;
  },
};

const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import { buildTextured } from '/src/chars/cast/build-textured.js';
const N = 1024, PARTS = ['head', 'torso', 'arm', 'forearm', 'hand', 'hip', 'leg', 'foot', 'calf'];
const partOf = (b) => /Head|Neck|Eye|Facial/.test(b) ? 0 : /Spine|Waist|Clavicle/.test(b) ? 1 : /Upperarm/.test(b) ? 2 : /Forearm|Elbow/.test(b) ? 3 : /Hand|Thumb|Index|Mid|Ring|Pinky/.test(b) ? 4 : /Hip|Pelvis|Root/.test(b) ? 5 : /Foot|Toe/.test(b) ? 7 : /Calf/.test(b) ? 8 : 6;
window.bake = async (who, ruleText) => {
  const rule = eval(ruleText), c = await buildTextured(new THREE.Scene(), who, { plain: true }), g = c.model.geometry, uv = g.attributes.uv, ix = g.index.array;
  const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bones = c.mesh.skeleton.bones, part = new Uint8Array(uv.count);
  for (let i = 0; i < uv.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > SW.getComponent(i, k)) k = j; part[i] = partOf(bones[SI.getComponent(i, k)].name); }
  // which part every texel lies on (0: none, else part + 1)
  const on = new Uint8Array(N * N), high = new Float32Array(N * N), P3 = g.attributes.position, v3 = new THREE.Vector3(), w = (x) => x - Math.floor(x);
  c.model.updateMatrixWorld(true); const ys = Float32Array.from({ length: uv.count }, (_, i) => v3.fromBufferAttribute(P3, i).applyMatrix4(c.model.matrixWorld).y), lowest = ys.reduce((a, b) => Math.min(a, b)), tall = ys.reduce((a, b) => Math.max(a, b)) - lowest;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, d] = [ix[t], ix[t + 1], ix[t + 2]], ax = w(uv.getX(a)) * N, ay = w(uv.getY(a)) * N, bx = w(uv.getX(b)) * N, by = w(uv.getY(b)) * N, dx = w(uv.getX(d)) * N, dy = w(uv.getY(d)) * N;
    const area = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay); if (!area) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, dy))); y <= Math.min(N - 1, Math.ceil(Math.max(ay, by, dy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, dx))); x <= Math.min(N - 1, Math.ceil(Math.max(ax, bx, dx))); x++) {
      const px = x + 0.5, py = y + 0.5, u = ((px - ax) * (dy - ay) - (dx - ax) * (py - ay)) / area, v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area;
      if (u > -0.6 && v > -0.6 && u + v < 1.6 && (!on[y * N + x] || (u >= 0 && v >= 0 && u + v <= 1))) { on[y * N + x] = part[a] + 1; high[y * N + x] = ((1 - u - v) * ys[a] + u * ys[b] + v * ys[d] - lowest) / tall; }
    }
  }
  const cv = new OffscreenCanvas(N, N), x2 = cv.getContext('2d', { willReadFrequently: true }); x2.imageSmoothingQuality = 'high'; x2.drawImage(c.model.material.map.image, 0, 0, N, N);
  const P = x2.getImageData(0, 0, N, N), cls = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (!on[i]) continue;
    const r = P.data[i * 4] / 255, gg = P.data[i * 4 + 1] / 255, b = P.data[i * 4 + 2] / 255, mx = Math.max(r, gg, b), d = mx - Math.min(r, gg, b);
    const h = d ? 60 * (mx === r ? ((gg - b) / d + 6) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4) : 0, k = rule({ h, s: mx ? d / mx : 0, v: mx, part: PARTS[on[i] - 1], y: high[i] });
    cls[i] = k === 'suit' ? 1 : k === 'trim' ? 2 : 0;
  }
  // single specks go: every texel takes what most of its neighbours on the model are, twice
  let now = cls;
  for (let pass = 0; pass < 2; pass++) { const next = now.slice(); for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const i = y * N + x; if (!on[i]) continue; const n = [0, 0, 0]; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) if (on[i + q * N + p]) n[now[i + q * N + p]]++; next[i] = n[1] > n[0] && n[1] >= n[2] ? 1 : n[2] > n[0] ? 2 : 0; } now = next; }
  // past an island's edge its colour goes on, so no seam shows
  for (let pass = 0; pass < 4; pass++) { const nOn = on.slice(), next = now.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (on[i]) continue; for (const j of [i - 1, i + 1, i - N, i + N]) if (on[j]) { nOn[i] = 1; next[i] = now[j]; break; } } on.set(nOn); now = next; }
  const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4), sum = [0, 0, 0], count = [0, 0, 0], out = new ImageData(N, N);
  for (let i = 0; i < N * N; i++) { const k = now[i]; sum[k] += 0.2126 * lin(P.data[i * 4] / 255) + 0.7152 * lin(P.data[i * 4 + 1] / 255) + 0.0722 * lin(P.data[i * 4 + 2] / 255); count[k]++; out.data.set([k === 1 ? 255 : 0, k === 2 ? 255 : 0, 0, 255], i * 4); }
  x2.putImageData(out, 0, 0);
  const png = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (const b of png) s += String.fromCharCode(b);
  return { png: btoa(s), suit: sum[1] / count[1], trim: sum[2] / count[2], share: [count[1] / N / N, count[2] / N / N] };
};
window.ready = true;
</script>`;

const { chromium } = createRequire(import.meta.url)('playwright');
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), args = process.argv.slice(2), at = args.indexOf('--three'), three = args[at + 1];
if (at < 0 || !fs.existsSync(path.join(three, 'build/three.module.js'))) { console.error('usage: node src/chars/gear/bake-paint.mjs --three <path to node_modules/three> [character ...]'); process.exit(1); }
const ids = args.filter((a, i) => i !== at && i !== at + 1), TYPES = { '.js': 'text/javascript', '.jpg': 'image/jpeg', '.json': 'application/json' };
const browser = await chromium.launch(), page = await browser.newPage();
await page.route('**/*', (r) => {
  const u = new URL(r.request().url()); if (u.pathname === '/bake-paint') return r.fulfill({ body: PAGE, contentType: 'text/html' });
  const f = u.host === 'repo.test' ? path.join(repo, decodeURIComponent(u.pathname)) : u.pathname.startsWith('/npm/three@0.170.0/') ? path.join(three, u.pathname.slice('/npm/three@0.170.0/'.length)) : null;
  if (!f || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] ?? 'application/octet-stream' });
});
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto('http://repo.test/bake-paint'); await page.waitForFunction(() => window.ready);
const file = path.join(repo, 'src/chars/gear/paint.js');
const had = fs.existsSync(file) ? (await import(file)).PAINT : {};
const PAINT = { ...had };
for (const id of ids.length ? ids : Object.keys(RULES)) {
  const m = await page.evaluate(([who, rule]) => window.bake(who, rule), [id, `(${RULES[id]})`]);
  fs.writeFileSync(path.join(repo, `src/chars/cast/models/${id}/paint.png`), Buffer.from(m.png, 'base64'));
  PAINT[id] = { suit: +m.suit.toFixed(4), trim: +m.trim.toFixed(4) };
  console.log(id, `suit ${(m.share[0] * 100).toFixed(1)}%, trim ${(m.share[1] * 100).toFixed(1)}%, ${(m.png.length * 0.75 / 1024).toFixed(0)} KB`);
}
await browser.close();
fs.writeFileSync(file, `// Written by bake-paint.mjs, do not edit: how bright the suit and the trim are on each character's own
// texture (linear light), so a new colour keeps the folds and the wear. The maps: models/<id>/paint.png.
export const PAINT = Object.freeze(${JSON.stringify(PAINT, null, 1).replace(/\n\s*/g, ' ')});
`);
