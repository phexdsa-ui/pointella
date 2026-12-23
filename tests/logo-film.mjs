// The Last Man Standing logo's film as pictures, frame by frame (docs/lms/logo.md), for a video.
//
//   PW_MODULES=<folder>/node_modules node tests/logo-film.mjs <out folder> [--fps 60] [--size 1920x1080] [--secs 7] [--alpha] [--layout line] [--at 5.9]
//   --alpha: no ground and no stars, PNGs with see-through glow, to lay over another film. --at: only that second.
//   Then: ffmpeg -framerate 60 -i <out>/%04d.jpg -c:v libx264 -crf 16 -pix_fmt yuv420p logo.mp4
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2), out = args[0];
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
if (!out || !process.env.PW_MODULES) { console.error('Usage: PW_MODULES=<node_modules> node tests/logo-film.mjs <out folder> [options]'); process.exit(2); }
const [w, h] = opt('size', '1920x1080').split('x').map(Number), fps = +opt('fps', 60), alpha = args.includes('--alpha'), ext = alpha ? 'png' : 'jpg';
const { chromium } = createRequire(join(process.env.PW_MODULES, 'x.js'))('playwright');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  try { const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); const d = readFileSync(join(REPO, p)); res.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }); res.end(d); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w, height: h } });
await page.goto(`http://localhost:${server.address().port}/games/logo.html?t=9&detail=2${alpha ? '&bg=0' : ''}&layout=${opt('layout', 'stack')}`);
await page.waitForFunction(() => window.__logo);
mkdirSync(out, { recursive: true });
const at = opt('at'), times = at !== undefined ? [+at] : Array.from({ length: Math.round(+opt('secs', 7) * fps) }, (_, i) => i / fps);
for (const [i, t] of times.entries()) {
  const url = await page.evaluate(([t, type]) => { window.__logo.draw(t); return document.querySelector('canvas').toDataURL(type, 0.96); }, [t, alpha ? 'image/png' : 'image/jpeg']);
  writeFileSync(join(out, `${String(i).padStart(4, '0')}.${ext}`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`${times.length} pictures in ${out}`);
await browser.close(); server.close();
