// The ten small pictures of the characters, bare (docs/gear.md, "Others see your commander"): src/chars/gear/portraits/<id>.jpg.
// Made with the portrait of stage.js, so they match the picture in your own frame. Again after a character or stage.js changed.
//
//   PW_MODULES=<folder>/node_modules node src/chars/gear/portraits.mjs [character ids ...]
//
// PW_MODULES as for tests/run-all.mjs (setup at its top).
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDERS } from '../../../games/lms/commander.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url)), OUT = join(REPO, 'src/chars/gear/portraits'), NM = process.env.PW_MODULES;
if (!NM || !existsSync(join(NM, 'playwright'))) { console.error('Usage: PW_MODULES=<folder>/node_modules node src/chars/gear/portraits.mjs [ids ...]'); process.exit(2); }
const { chromium } = createRequire(join(NM, 'x.js'))('playwright'), ids = process.argv.length > 2 ? process.argv.slice(2) : COMMANDERS;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, SIZE = 128;
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script><div id="host" style="width:300px;height:400px"></div>`;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), page = await browser.newPage();
await page.route('**/*', (route) => {
  const u = new URL(route.request().url()), path = decodeURIComponent(u.pathname);
  if (path === '/portraits') return route.fulfill({ contentType: 'text/html', body: PAGE });
  const file = u.host === 'pt.test' ? join(REPO, path) : u.host === 'cdn.jsdelivr.net' ? join(NM, path.slice(5).replace(/^([^/@]+)@[^/]+/, '$1')) : '';
  return file && existsSync(file) ? route.fulfill({ headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' }, body: readFileSync(file) }) : route.fulfill({ status: 404 });
});
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto('http://pt.test/portraits');
for (const id of ids) {
  const url = await page.evaluate(async ([who, size]) => {
    const { createStage } = await import('/src/chars/gear/stage.js'), st = (window.st ??= createStage({ host: document.getElementById('host') }));
    await st.show(who, { gear: [], scheme: 'original', glow: 'scheme' });
    const big = st.portrait(size * 2), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = size;
    g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, size, size); return cv.toDataURL('image/jpeg', 0.84);
  }, [id, SIZE]);
  const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(OUT, `${id}.jpg`), data);
  console.log(`${id}: ${data.length} bytes`);
}
await browser.close();
