// Record a promo cut to an mp4, frame by frame (docs/promo.md, "Recording").
//
//   PW_MODULES=<folder>/node_modules node games/promo/record.mjs [cut] [out.mp4] [--fps 30] [--size 1280x720] [--mb 20] [--only a,b]
//
// PW_MODULES: playwright, three@0.170.0 and cannon-es@0.20.0, as for tests/run-all.mjs.
// Needs ffmpeg on the PATH. games/promo.html?record plays nothing by itself: here every step moves
// the film on exactly 1/fps s (the page on screen by its held clock, src/promo/clock.js), then
// one picture is taken. So the clip is smooth however slow the machine (headless draws WebGL on
// the CPU: minutes for a minute). The frames go to a folder beside the mp4, then ffmpeg makes an
// H.264 mp4 in two passes at the bitrate that keeps it under --mb (default 20) megabytes.
import { createRequire } from 'node:module';
import { readFileSync, statSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const NM = process.env.PW_MODULES;
if (!NM || !existsSync(join(NM, 'playwright'))) { console.error('Set PW_MODULES (see the top of this file).'); process.exit(2); }
const { chromium } = createRequire(join(NM, 'x.js'))('playwright');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const FPS = +opt('fps', 30), [W, H] = opt('size', '1280x720').split('x').map(Number), MB = +opt('mb', 20), ONLY = opt('only', '');
const CUT = args[0] || 'full', OUT = resolve(args[1] || `promo-${CUT}.mp4`), FRAMES = OUT.replace(/\.mp4$/, '') + '-frames';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
function serve(route, file) {
  if (!existsSync(file) || statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
  return route.fulfill({ status: 200, headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' }, body: readFileSync(file) });
}

const { CUTS } = await import(pathToFileURL(join(REPO, 'games/promo/shots.js')));
const list = (CUTS[CUT] ?? []).filter((s) => !ONLY || ONLY.split(',').includes(s.id));
if (!list.length) { console.error(`No cut "${CUT}" (cuts: ${Object.keys(CUTS).join(', ')})`); process.exit(2); }
const seconds = list.reduce((a, s) => a + s.len, 0);

rmSync(FRAMES, { recursive: true, force: true }); mkdirSync(FRAMES, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('recording')); });
await ctx.route('**/*', (route) => {
  const u = new URL(route.request().url());
  if (u.host === 'pt.test') return serve(route, join(REPO, decodeURIComponent(u.pathname)));
  if (u.host === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/')) return serve(route, join(NM, u.pathname.slice(5).replace(/^(@[^/]+\/)?([^/@]+)@[^/]+/, '$1$2')));
  return route.abort();
});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`http://pt.test/games/promo.html?cut=${CUT}&record&fs=0${ONLY ? `&only=${ONLY}` : ''}`);
await page.waitForFunction(() => window.__promo, null, { timeout: 30000 });

console.log(`${CUT}: ${list.length} shots, ${seconds.toFixed(1)} s, ${W}x${H} at ${FPS} fps`);
const t0 = Date.now();
let n = 0, lastId = null;
for (;;) {
  const ok = await page.evaluate((dt) => window.__promo.step(dt), 1 / FPS);
  if (!ok) break;
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // the pages draw the new time
  writeFileSync(join(FRAMES, `f${String(++n).padStart(5, '0')}.jpg`), await page.screenshot({ type: 'jpeg', quality: 92, timeout: 600000 })); // a fleet's first frame can take over 30 s on the CPU
  const id = await page.evaluate(() => window.__promo.state.id);
  if (id !== lastId) { console.log(`  ${((Date.now() - t0) / 1000).toFixed(0)} s: ${id}`); lastId = id; }
}
const skipped = await page.evaluate(() => window.__promo.state.skipped);
await browser.close();
if (skipped.length) console.log('skipped:', JSON.stringify(skipped));
console.log(`${n} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min`);

// Two passes at the rate that fills --mb (less 8 % for the container), capped at 6 Mbit/s.
const dur = n / FPS, kbps = Math.floor(Math.min(6000, (MB * 8e6 * 0.92) / dur / 1000));
const enc = ['-framerate', String(FPS), '-i', join(FRAMES, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pix_fmt', 'yuv420p'];
const log = join(dirname(OUT), 'promo-x264');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...enc, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null']);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...enc, '-pass', '2', '-passlogfile', log, '-movflags', '+faststart', OUT]);
for (const f of [`${log}-0.log`, `${log}-0.log.mbtree`]) rmSync(f, { force: true });
console.log(`${OUT}: ${(statSync(OUT).size / 1e6).toFixed(1)} MB, ${dur.toFixed(1)} s at ${kbps} kbit/s (frames kept in ${FRAMES})`);
