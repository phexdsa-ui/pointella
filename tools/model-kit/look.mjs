// Pictures of finished models from every side, one row each (docs/model-kit.md), to judge them by eye:
//
//   PW_MODULES=<folder>/node_modules node tools/model-kit/look.mjs <out.jpg> <a.glb> [<b.glb> ...] [--turn 0]
//
// Each row: three-quarter from above, front, side, back, top. Drawn as the pages draw them (src/ships/load-ship.js),
// with the highlights when <a>-low.glb lies beside it. The back view has a grid in the model's own units: read the
// engines' middles for finish.mjs --engines off it. PW_MODULES: as for tests/run-all.mjs.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), k = args.indexOf('--turn'), TURN = k >= 0 ? +args.splice(k, 2)[1] : 0;
const NM = process.env.PW_MODULES, [OUT, ...MODELS] = args, REPO = fileURLToPath(new URL('../../', import.meta.url));
if (!NM || !OUT || !MODELS.length) { console.error('usage: PW_MODULES=<folder>/node_modules node tools/model-kit/look.mjs <out.jpg> <a.glb> ... [--turn 0]'); process.exit(1); }
const { chromium } = createRequire(join(NM, 'x.js'))('playwright');
const PAGE = `<body style="margin:0;background:#070a12"><canvas id="c"></canvas><script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three'; import { dotsMaterial, loadModel, teamShip } from '/repo/src/ships/load-ship.js';
const W = 340, H = 300, COLS = 5;
window.look = async (names, lows, turn) => {
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(); r.setClearColor(0x070a12); r.setSize(W * COLS, H * names.length, false);
  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1020, 1.1)); for (const [col, p, x, y, z] of [[0xfff2e0, 2.2, -4, 6, 8], [0x6f9bff, 1.6, 6, 2, -8]]) { const l = new THREE.DirectionalLight(col, p); l.position.set(x, y, z); scene.add(l); }
  const team = { value: new THREE.Color('#5ef0a0').convertSRGBToLinear() }, dots = dotsMaterial(3.4, { team }), out = document.createElement('canvas'); out.width = W * COLS; out.height = H * names.length; const g = out.getContext('2d'), notes = [];
  dots.uniforms.uScale.value = H; r.setScissorTest(true);
  for (let i = 0; i < names.length; i++) {
    const m = await loadModel({ title: names[i], turn, angle: 0.7, minLen: 1.2 }, { model: '/model/' + i, lines: '/low/' + i }, dots), t = teamShip(m, team, dots); scene.add(t.root);
    const raw = new THREE.Box3(); m.model.traverse((o) => { if (o.isMesh) raw.expandByObject(o); }); const cut = m.model.scale.x, mid = m.model.position; // back to the file's own units: (view - mid) / cut
    [[-0.6, 0.35], [0, 0], [Math.PI / 2, 0], [Math.PI, 0], [0, 1.55]].forEach(([yaw, pitch], j) => {
      const cam = j === 3 ? new THREE.OrthographicCamera(-5.6 * W / H, 5.6 * W / H, 5.6, -5.6, 0.1, 100) : new THREE.PerspectiveCamera(32, W / H, 0.1, 100), far = 21;
      cam.position.set(Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far); cam.lookAt(0, 0, 0);
      t.dots.visible = lows[i] && j !== 3; // the back stays bare: its engines are read off it
      r.setViewport(j * W, H * (names.length - 1 - i), W, H); r.setScissor(j * W, H * (names.length - 1 - i), W, H); r.render(scene, cam);
    });
    scene.remove(t.root); notes.push({ cut, mid: mid.toArray() });
  }
  g.drawImage(c, 0, 0); g.font = '11px monospace';
  notes.forEach(({ cut, mid }, i) => {
    g.fillStyle = '#9fd0ff'; ['three-quarter', 'front', 'side', 'back (x, y)', 'top'].forEach((w, j) => g.fillText((j ? '' : names[i] + ' · ') + w, j * W + 8, i * H + 16));
    g.save(); g.beginPath(); g.rect(3 * W, i * H, W, H); g.clip(); g.lineWidth = 1; // seen from behind, +x lies to the left
    const px = H / 11.2, X = (x) => 3 * W + W / 2 - (x * cut + mid[0]) * px, Y = (y) => i * H + H / 2 - (y * cut + mid[1]) * px;
    for (let v = -10; v <= 10; v++) { const at = v / 20; g.strokeStyle = v % 2 ? 'rgba(120,170,255,.12)' : 'rgba(120,170,255,.3)';
      g.beginPath(); g.moveTo(X(at), i * H); g.lineTo(X(at), i * H + H); g.moveTo(3 * W, Y(at)); g.lineTo(4 * W, Y(at)); g.stroke();
      if (v % 2 === 0) { g.fillStyle = 'rgba(200,220,255,.8)'; g.fillText(at.toFixed(1), X(at) + 2, i * H + H - 4); g.fillText(at.toFixed(1), 3 * W + 2, Y(at) - 2); } }
    g.restore();
  });
  return out.toDataURL('image/jpeg', 0.9);
};
window.ready = 1;
</script>`;
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html' }, lowOf = (f) => f.replace(/\.glb$/, '-low.glb');
const server = createServer((q, a) => {
  const path = normalize(decodeURIComponent(q.url.split('?')[0])), [, where, ...rest] = path.split('/'), i = +rest[0];
  const file = where === 'repo' ? join(REPO, ...rest) : where === 'nm' ? join(NM, ...rest) : where === 'model' ? resolve(MODELS[i]) : where === 'low' ? resolve(existsSync(lowOf(MODELS[i])) ? lowOf(MODELS[i]) : MODELS[i]) : null;
  if (where === 'look') { a.setHeader('content-type', 'text/html; charset=utf-8'); return a.end(PAGE); }
  try { a.setHeader('content-type', TYPE[extname(file)] || 'application/octet-stream'); a.end(readFileSync(file)); } catch { a.statusCode = 404; a.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', (e) => console.error('page:', e.message));
await page.goto(`http://localhost:${server.address().port}/look`); await page.waitForFunction('window.ready');
const url = await page.evaluate(([n, l, t]) => window.look(n, l, t), [MODELS.map((m) => basename(m, '.glb')), MODELS.map((m) => existsSync(lowOf(m))), TURN]);
writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await browser.close(); server.close(); console.log(OUT);
