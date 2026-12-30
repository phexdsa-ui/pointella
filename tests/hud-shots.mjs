// Pictures of the Last Man Standing HUD in every state at every size, for a look by eye
// (tests/test-lms-hud.html checks the same states by numbers: overlaps, on screen, tap sizes).
//
//   PW_MODULES=<folder>/node_modules node tests/hud-shots.mjs <out folder> [only sizes like 412x915]
//
// PW_MODULES as for tests/run-all.mjs (playwright; three and cannon-es are not needed here).
// Writes <state>-<W>x<H>.jpg into the out folder (keep it outside the repo) and prints what
// hudAudit found in each. Exit code 1 when any picture has a problem.
import { createRequire } from 'node:module';
import { readFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../', import.meta.url));
const NM = process.env.PW_MODULES, OUT = process.argv[2];
if (!NM || !existsSync(join(NM, 'playwright')) || !OUT) {
  console.error('Usage: PW_MODULES=<folder>/node_modules node tests/hud-shots.mjs <out folder> [412x915 ...]');
  process.exit(2);
}
const { chromium } = createRequire(join(NM, 'x.js'))('playwright');
const SIZES = [[360, 640], [390, 844], [412, 915], [412, 780], [640, 360], [844, 390], [752, 302], [915, 412], [768, 1024], [1024, 768], [1280, 720], [1920, 1080]]
  .filter(([w, h]) => process.argv.length < 4 || process.argv.slice(3).includes(`${w}x${h}`));
const inSystem = (L) => { if (L.galView?.isOpen) document.getElementById('cam-galaxy').click(); };
const everyPlace = (L) => { if (L.galView?.isOpen) document.getElementById('cam-galaxy').click(); for (const id of ['cam-inside', 'cam-built', 'meWing', 'meMerc', 'cam-mail', 'cam-aerie']) Object.defineProperty(document.getElementById(id), 'hidden', { get: () => false, set() {} }), document.getElementById(id).removeAttribute('hidden'); };
const STATES = [
  ['battle', '', null],
  ['chill', '&chill&seed=4', inSystem],
  ['places', '&chill&seed=4', everyPlace],   // as online: all six places
  ['folded', '&chill&seed=4', (L) => { if (L.galView?.isOpen) document.getElementById('cam-galaxy').click(); document.getElementById('camsFold').click(); }],
  ['rift', '&mode=rift&seed=4', null],
  ['chat', '&chill&seed=4', (L) => { if (L.galView?.isOpen) document.getElementById('cam-galaxy').click(); L.chat.toggle(true); }],
  ['long', '&chill&seed=4', (L) => { const p = L.g.P(L.ME); Object.assign(p, { name: 'Phex aka Demonstrator of Dots', ore: 123456, ice: 98765, gas: 45678, energy: 9999, reserve: 1234 }); }],
  ['galaxy', '&galaxy', null],
];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg' };
const serve = (route, file) => (!existsSync(file) || statSync(file).isDirectory()
  ? route.fulfill({ status: 404, body: 'not found' })
  : route.fulfill({ status: 200, headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' }, body: readFileSync(file) }));

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let bad = 0;
for (const [name, query, before] of STATES.filter(([n]) => !process.env.STATE || process.env.STATE.split(',').includes(n))) for (const [W, H] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'pt.test' ? serve(route, join(REPO, decodeURIComponent(u.pathname))) : route.abort(); });
  const page = await ctx.newPage();
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('no fullscreen')); });
  await page.goto(`http://pt.test/games/lms.html?test${query}`);
  await page.waitForFunction(() => window.__lms?.g?.T > 0.5 || window.__lms?.galView?.isOpen, null, { timeout: 15000 });
  if (before) await page.evaluate(`(${before})(window.__lms)`);
  await page.waitForTimeout(1500);
  const audit = () => page.evaluate(() => { const r = window.__lms.hudAudit(document); return { overlap: r.overlap, off: r.off, small: r.small }; });
  let a = await audit(); for (let i = 0; i < 8 && [...a.overlap, ...a.off, ...a.small].length; i++) { await page.waitForTimeout(400); a = await audit(); }   // parts may still slide on a busy computer
  const file = join(OUT, `${name}-${W}x${H}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
  const issues = [...a.overlap, ...a.off.map((x) => `off ${x}`), ...a.small.map((x) => `small ${x}`)];
  if (issues.length) bad++;
  console.log(`${issues.length ? 'FAIL' : 'ok  '} ${name} ${W}x${H}${issues.length ? ': ' + issues.join('; ') : ''}`);
  await ctx.close();
}
await browser.close();
console.log(`${STATES.length * SIZES.length} pictures in ${OUT}, ${bad} with problems`);
process.exit(bad ? 1 : 0);
