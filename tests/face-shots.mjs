// Pictures of a character's face from the Face tool (games/face.html), for a look by eye: its points on the face and what
// they do (lids shut, mouth open, "oo", brows), and every mood. Used when a face is measured or tuned (docs/characters.md).
//
//   PW_MODULES=<folder>/node_modules node tests/face-shots.mjs <out folder> [character ids ...] [--face=<file>] [--look=coat]
//
// PW_MODULES as for tests/run-all.mjs. --face: another settings file in place of the character's face.js (one character). --look: another look of it (rigged.js looks).
// Writes <id>-measure.jpg (both eyes and the mouth on a grid of the marks' own units, 0.02 a square: read the points off it),
// <id>-points.jpg and <id>-moods.jpg into the out folder (keep it outside the repo).
import { createRequire } from 'node:module';
import { readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = fileURLToPath(new URL('../', import.meta.url)), NM = process.env.PW_MODULES, [OUT, ...more] = process.argv.slice(2);
if (!NM || !existsSync(join(NM, 'playwright')) || !OUT) { console.error('Usage: PW_MODULES=<folder>/node_modules node tests/face-shots.mjs <out folder> [ids ...] [--face=<file>]'); process.exit(2); }
const { chromium } = createRequire(join(NM, 'x.js'))('playwright'), { RIGGED } = await import(pathToFileURL(join(REPO, 'src/chars/cast/rigged.js')));
const FACE = more.find((x) => x.startsWith('--face='))?.slice(7), LOOK = more.find((x) => x.startsWith('--look='))?.slice(7), ids = more.filter((x) => !x.startsWith('--')), LIST = ids.length ? ids : Object.keys(RIGGED).filter((id) => RIGGED[id].tune);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const serve = (route, file) => (existsSync(file) && !statSync(file).isDirectory() ? route.fulfill({ headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' }, body: readFileSync(file) }) : route.fulfill({ status: 404, body: '' }));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
for (const id of LIST) {
  const page = await browser.newPage({ viewport: { width: 560, height: 900 } });
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url()), path = decodeURIComponent(u.pathname);
    if (u.host === 'pt.test') return serve(route, FACE && path.endsWith(`/models/${id}/${LOOK ? `${LOOK}/` : ''}face.js`) ? FACE : join(REPO, path));
    if (u.host === 'cdn.jsdelivr.net') return serve(route, join(NM, path.slice(5).replace(/^([^/@]+)@[^/]+/, '$1')));
    return route.abort();
  });
  page.on('pageerror', (e) => { console.error(`${id}: ${e.message}`); process.exit(1); });
  await page.goto(`http://pt.test/games/face.html?who=${id}&voice=0${LOOK ? `&look=${LOOK}` : ''}`);
  await page.waitForFunction(() => window.__face?.ready || window.__face?.error, null, { timeout: 120000 });
  const [measure, points, moods] = await page.evaluate(async () => {
    const S = window.__face; S.paused = true; const tab = (t) => document.querySelector(`[data-tab="${t}"]`).click(), next = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const sheet = (tiles, cols, w) => { const tall = (im) => Math.round(w * im.height / im.width), h = Math.max(...tiles.map((t) => tall(t[1]))), cv = document.createElement('canvas'); cv.width = cols * w; cv.height = Math.ceil(tiles.length / cols) * h; const g = cv.getContext('2d'); g.font = '16px sans-serif';
      tiles.forEach(([name, im], i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(im, x, y, w, tall(im)); g.fillStyle = '#fff'; g.fillText(name, x + 8, y + 20); }); return cv.toDataURL('image/jpeg', 0.88); };
    const P = [], G = [], E = S.points(), own = (id) => E.find((p) => p.id === id);
    const grid = ([name, f]) => { // a part of the face, straight on, with the marks' units
      S.frame = f; S.marksInShot = true; const im = S.shot({}), g = im.getContext('2d'), k = im.height / 2 / f.half, X = (x) => im.width / 2 + (x - f.x) * k, Y = (y) => im.height / 2 - (y - f.y) * k; S.frame = null;
      g.font = `${Math.round(im.height / 50)}px sans-serif`; g.lineWidth = 1;
      for (let i = -60; i < 60; i++) { const v = i * 0.02; g.strokeStyle = i % 5 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.5)'; for (const [a, b, c, d] of [[X(v), 0, X(v), im.height], [0, Y(v), im.width, Y(v)]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.fillStyle = '#fff'; if (i % 5 === 0 || k * 0.02 > 45) { g.fillText(v.toFixed(2), X(v) + 2, im.height - 6); g.fillText(v.toFixed(2), 2, Y(v) - 2); } }
      G.push([name, im]);
    };
    for (const n of [1, 0]) { const a = own(`inner${n}`), b = own(`outer${n}`); grid([`eye ${n + 1}`, { x: (a.mx + b.mx) / 2, y: (a.my + b.my) / 2, half: Math.abs(b.mx - a.mx) * 0.75 }]); }
    tab('mouth'); await next(); { const L = S.points(), a = L[0], b = L.at(-1); grid(['mouth', { x: (a.mx + b.mx) / 2, y: (a.my + b.my) / 2, half: (b.mx - a.mx) * 0.72 }]); }
    for (const [t, shapes] of [['eyes', { points: {}, shut: { eyeClose: 1 }, 'half shut': { eyeClose: 0.5 }, aside: { gazeX: 1 } }], ['mouth', { points: {}, open: { jawOpen: 0.6 }, oo: { mouthRound: 0.8, jawOpen: 0.2 }, smile: { smile: 0.9 } }], ['face', { points: {}, jaw: { jawOpen: 1 }, brows: { browRaise: 1 }, frown: { browFurrow: 1 } }]]) {
      tab(t); await next(); for (const [name, p] of Object.entries(shapes)) { S.marksInShot = name === 'points'; P.push([`${t}: ${name}`, S.shot(p)]); }
    }
    tab('moods'); await next(); S.marksInShot = false; S.setYaw(-0.25); const M = [];
    for (const m of ['neutral', 'joy', 'sadness', 'anger', 'surprise', 'fear']) M.push([m, S.shot(Object.fromEntries(Object.entries(S.moodNow(m)).map(([k, v]) => [k, v * (k === 'jawOpen' ? 0.34 : 0.85)])))]); // as they show in talk (talk.js moodTalk)
    return [sheet(G, 3, 960), sheet(P, 4, 480), sheet(M, 3, 480)];
  });
  for (const [name, url] of [['measure', measure], ['points', points], ['moods', moods]]) writeFileSync(join(OUT, `${id}-${name}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${id}: ${join(OUT, id)}-measure.jpg, -points.jpg, -moods.jpg`);
  await page.close();
}
await browser.close();
