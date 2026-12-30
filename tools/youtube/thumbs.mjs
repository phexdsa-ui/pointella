// Our videos' thumbnails from thumbs.html, one block with an id each (skill youtube-upload):
//   PW_MODULES=<folder>/node_modules node tools/youtube/thumbs.mjs <folder with the stills and logo-one-line.png> <out folder> [id ...]
// The stills lie in the project files (youtube/src/), the logo too (lms/logo/). A still that is missing is named.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), [stills, out, ...ids] = process.argv.slice(2);
if (!out || !process.env.PW_MODULES) { console.error('See the top of this file.'); process.exit(1); }
const { chromium } = createRequire(join(resolve(process.env.PW_MODULES), 'x.js'))('playwright'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); mkdirSync(out, { recursive: true });
await p.route('**/*', (r) => { const n = basename(decodeURIComponent(new URL(r.request().url()).pathname)), f = [join(HERE, n), join(stills, n), join(HERE, '../../media/fonts', n)].find(existsSync); if (!f) { console.log('missing:', n); return r.fulfill({ status: 404 }); } return r.fulfill({ body: readFileSync(f), contentType: n.endsWith('.html') ? 'text/html' : undefined }); });
await p.goto('http://pt.test/thumbs.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
for (const id of ids.length ? ids : await p.$$eval('.t', (l) => l.map((e) => e.id))) await p.locator('#' + id).screenshot({ path: join(out, id + '.jpg'), type: 'jpeg', quality: 90 });
await b.close();
