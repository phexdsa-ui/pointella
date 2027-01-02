// The pictures of the junk out of treasures (games/lms/junk.webp, drawn by games/lms/junk-art.js), from Relic dealer's 3D things
// (games/relic/goods.js). Again after a new thing in JUNK (games/lms/treasure.js) or a changed model:
//   PW_MODULES=<folder>/node_modules node tools/junk-sheet.mjs        playwright and three@0.170.0, as for tests/run-all.mjs
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../', import.meta.url)), MODULES = process.env.PW_MODULES;
if (!MODULES) { console.error('PW_MODULES=<folder>/node_modules is missing'); process.exit(1); }
const load = createRequire(join(MODULES, 'x.js')); let pw; try { pw = load('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); }
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf' };
const PAGE = `<!doctype html><style>@font-face{font-family:Fredoka;src:url(/media/fonts/Fredoka.ttf);font-weight:300 700}</style><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'; import { makeGood } from '/games/relic/goods.js'; import { JUNK } from '/games/lms/treasure.js'; import { JUNK_COLS as C, JUNK_TILE as S } from '/games/lms/junk-art.js';
await document.fonts.load('700 60px Fredoka');
const keys = Object.values(JUNK).map((j) => j.key), out = document.createElement('canvas'); out.width = C * S; out.height = Math.ceil(keys.length / C) * S;
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50), g = out.getContext('2d'); r.setSize(S * 3, S * 3); g.imageSmoothingQuality = 'high';
const room = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;   // something for the steel to mirror
keys.forEach((k, i) => {
  const s = new THREE.Scene(), d = new THREE.DirectionalLight(0xfff0dd, 2.6), o = makeGood(k); d.position.set(3, 5, 6); s.environment = room; s.environmentIntensity = 0.7; s.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a60, 1.3), d, o); o.rotation.y = -0.45;
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), q = b.getSize(new THREE.Vector3()).length();
  cam.position.set(c.x, c.y + q * 0.34, c.z + q * 2.25); cam.lookAt(c); r.render(s, cam); g.drawImage(r.domElement, (i % C) * S, Math.floor(i / C) * S, S, S);
});
window.sheet = out.toDataURL('image/webp', 0.86);
</script>`;
const server = createServer(async (q, a) => {
  const u = decodeURI(q.url.split('?')[0]);
  if (u === '/') { a.writeHead(200, { 'content-type': 'text/html' }); a.end(PAGE); return; }
  try { const b = await readFile(u.startsWith('/three/') ? join(MODULES, u.slice(1)) : join(REPO, u)); a.writeHead(200, { 'content-type': TYPE[extname(u)] ?? 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); }
}).listen(0);
const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
try {
  await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction('window.sheet', null, { timeout: 90000 });
  const data = Buffer.from((await page.evaluate('window.sheet')).split(',')[1], 'base64'); await writeFile(join(REPO, 'games/lms/junk.webp'), data); console.log(`games/lms/junk.webp, ${Math.round(data.length / 1024)} KB`);
} finally { await browser.close(); server.close(); }
